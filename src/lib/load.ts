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
 * Loads JSON and parses it. An answer younger than `fresh` milliseconds is served
 * without a request. An older one is served only when the request fails.
 */
export async function load<T>(
  url: string,
  parse: (payload: unknown) => T,
  fresh = 0,
): Promise<T> {
  const store = await openStore();
  const kept = await store?.match(url);
  if (kept && ageOf(kept) < fresh) return parse(await kept.json());

  try {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!response.ok) throw new HttpError(response.status);
    const body = await response.text();
    const parsed = parse(JSON.parse(body));
    const headers = { "content-type": "application/json", [STAMP]: String(Date.now()) };
    store?.put(url, new Response(body, { headers })).catch(() => {});
    return parsed;
  } catch (error) {
    if (kept) return parse(await kept.json());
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
