// Small helpers for the API routes (Web Request/Response style, as Vercel Functions use).

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

/** The request's JSON body. Changes must be JSON: a cross-site form can't send that, which blocks CSRF. */
export async function readJson(request, max = 20000) {
  if (!(request.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, 'send JSON');
  const text = await request.text();
  if (text.length > max) throw new HttpError(413, 'too big');
  try {
    const v = JSON.parse(text || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
    return v;
  } catch {
    throw new HttpError(400, 'bad JSON');
  }
}

/** Wraps a handler: HttpErrors become their status, anything else a logged 500. */
export function route(handler) {
  return async (request) => {
    try {
      return await handler(request);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      console.error(err);
      return json({ error: 'something went wrong on the server' }, 500);
    }
  };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
