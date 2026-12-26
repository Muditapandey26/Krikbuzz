export function startClock(onTick) {
  const worker = new Worker(new URL('./tick.worker.js', import.meta.url), { type: 'module' });
  let busy = false;
  let due = false;
  let stopped = false;

  async function run() {
    if (busy) { due = true; return; }
    busy = true;
    do {
      due = false;
      await onTick();
    } while (due && !stopped);
    busy = false;
  }

  worker.onmessage = run;
  run();
  return () => { stopped = true; worker.terminate(); };
}