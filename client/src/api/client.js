export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// In dev, /api is proxied by Vite. On the live single-project deploy the API
// is same-origin (/api/*), so nothing needs setting. Only if you split the UI
// and API onto separate hosts set VITE_API_URL (e.g. https://mmmutnss-api.vercel.app/api).
const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, { method = 'GET', body, cache } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    // Visitor-facing reads must never be answered from the HTTP cache: an admin
    // save has to be visible on the very next load, on every device.
    cache: cache || (method === 'GET' ? 'no-store' : undefined),
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty body
  }
  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export default request;
