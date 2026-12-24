/**
 * Every API answer goes through here. The last good answer is kept, so an offline
 * start or a spent GitHub quota still has something to show.
 */

const STORE = `${__APP__.name}:answers`;
const STAMP = "x-fetched-at";
const TIMEOUT = 12_000;
const KEEP = 2 * 24 * 60 * 60 * 1000;

export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

/** Null where storage is blocked or missing. The app then runs on the network alone. */
async function openStore(): Promise<Cache | null> {
  try {
    return await caches.open(STORE);
  } catch {
    return null;
  }
}

function ageOf(answer: Response): number {
  return Date.now() - Number(answer.headers.get(STAMP));
}

/**
 * Loads an answer and parses it. Answers are JSON unless `decode` says otherwise. An answer younger than `fresh` milliseconds is served
 * without a request. An older one is served only when the request fails.
 */
export async function load<T>(
  url: string,
  parse: (payload: unknown) => T,
  fresh = 0,
  decode: (body: string) => unknown = JSON.parse,
): Promise<T> {
  const store = await openStore();
  const kept = await store?.match(url);
  if (kept && ageOf(kept) < fresh) return parse(decode(await kept.text()));

  try {
    const response = await fetch(url, {
            signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) throw new HttpError(response.status);
    const body = await response.text();
    const parsed = parse(decode(body));
    store?.put(url, new Response(body, { headers: { [STAMP]: String(Date.now()) } })).catch(() => {});
    return parsed;
  } catch (error) {
    if (kept) return parse(decode(await kept.text()));
    throw error;
  }
}

/** Drops answers from more than two days ago, or threads would pile up. */
export async function prune(): Promise<void> {
  const store = await openStore();
  if (!store) return;
  for (const request of await store.keys()) {
    const answer = await store.match(request);
    if (answer && ageOf(answer) > KEEP) await store.delete(request);
  }
}
