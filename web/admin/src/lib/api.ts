export class ApiError extends Error {
  status: number;
  access?: boolean;

  constructor(message: string, status: number, access?: boolean) {
    super(message);
    this.status = status;
    this.access = access;
  }
}

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Something went wrong.', res.status, data.access);
  return data as T;
}
