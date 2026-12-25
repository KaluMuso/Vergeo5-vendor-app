/**
 * fetch with a time limit, for the sign-in client. Android sets none, and a stalled token refresh would otherwise
 * block every queued action, the order and stock screens, and sign-out.
 */
export const AUTH_TIMEOUT_MS = 15_000;

export async function timedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), AUTH_TIMEOUT_MS);
  try {
    const res = await fetch(input, { ...init, signal: abort.signal });
    // Read the body inside the time limit too, and hand back a complete response.
    const body = await res.text();
    return new Response(res.status === 204 ? null : body, { status: res.status, statusText: res.statusText, headers: res.headers });
  } finally {
    clearTimeout(timer);
  }
}
