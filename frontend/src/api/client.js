export async function api(path, { body, token } = {}) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = res.status === 429 && !data.error ? 'Too many tries. Wait a minute.' : data.error;
    throw Object.assign(new Error(message || 'Request failed'), { status: res.status });
  }
  return data;
}