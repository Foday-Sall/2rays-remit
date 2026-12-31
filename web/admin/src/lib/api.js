export class ApiError extends Error {
  constructor(message, status, access) {
    super(message);
    Object.assign(this, { status, access });
  }
}

export async function api(path, method = 'GET', body) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong.', res.status, data.access);
  return data;
}
