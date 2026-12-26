create or replace function public.place_prediction(
  p_match text, p_user uuid, p_innings int, p_over int, p_bucket text
) returns void language plpgsql security definer set search_path = '' as $$
declare m public.matches; v_next int;
begin
  -- Same lock as save_delivery, so a ball and a prediction cannot overlap
  select * into m from public.matches where id = p_match for update;
  if not found then raise exception 'not_found'; end if;
  if m.status not in ('live','paused') then raise exception 'not_live'; end if;
  select ceil(count(*) / 6.0) into v_next from public.balls
    where match_id = p_match and innings = m.current_innings and is_legal;
  if not ((p_innings = m.current_innings and p_over = v_next and p_over < 20)
       or (m.current_innings = 1 and p_innings = 2 and p_over = 0)) then
    raise exception 'locked';
  end if;
  insert into public.predictions (user_id, match_id, innings, over_number, bucket)
  values (p_user, p_match, p_innings, p_over, p_bucket);
exception when unique_violation then raise exception 'already_predicted';
end $$;

create or replace function public.score_over(p_match text, p_innings int, p_over int)
returns void language sql security definer set search_path = '' as $$
  update public.predictions p
  set points = case abs(array_position(array['0-5','6-10','11+'], p.bucket) - t.band)
                 when 0 then 10 when 1 then 3 else 0 end
  from (select case when sum(runs) <= 5 then 1 when sum(runs) <= 10 then 2 else 3 end as band
        from public.balls
        where match_id = p_match and innings = p_innings and over_number = p_over
        having count(*) > 0) t
  where p.match_id = p_match and p.innings = p_innings and p.over_number = p_over and p.points is null;
$$;

create or replace function public.on_ball_saved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_legal and (select count(*) from public.balls where match_id = new.match_id
      and innings = new.innings and over_number = new.over_number and is_legal) = 6 then
    perform public.score_over(new.match_id, new.innings, new.over_number);
  end if;
  return new;
end $$;

create or replace function public.on_innings_closed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.current_innings <> old.current_innings
     or (new.status = 'completed' and old.status <> 'completed') then
    perform public.score_over(new.id, old.current_innings,
      (select max(over_number) from public.balls where match_id = new.id and innings = old.current_innings));
    delete from public.predictions
      where match_id = new.id and innings = old.current_innings and points is null;
  end if;
  return new;
end $$;

create trigger score_completed_over after insert on public.balls
for each row execute function public.on_ball_saved();
create trigger score_closed_innings after update on public.matches
for each row execute function public.on_innings_closed();

create or replace function public.leaderboard(p_match text)
returns table (user_id uuid, name text, points bigint, correct bigint)
language sql stable security definer set search_path = '' as $$
  select p.user_id, pr.name, coalesce(sum(p.points), 0), count(*) filter (where p.points = 10)
  from public.predictions p join public.profiles pr on pr.id = p.user_id
  where p.match_id = p_match
  group by p.user_id, pr.name
  order by 3 desc, 4 desc, 2;
$$;

revoke execute on function public.place_prediction, public.score_over, public.on_ball_saved,
  public.on_innings_closed, public.leaderboard from public, anon, authenticated;
grant execute on function public.place_prediction, public.leaderboard to service_role;