import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { load, prune } from "./load.ts";
import { HOUR, serve } from "./testing.ts";

const URL_A = "https://api.example.com/a";
const value = (payload: unknown) => (payload as { value: number }).value;

/** The Cache API, as far as this app uses it. */
function stubCaches() {
  const answers = new Map<string, Response>();
  const store = {
    match: async (key: string | Request) => answers.get(String(key))?.clone(),
    put: async (key: string, answer: Response) => void answers.set(key, answer),
    delete: async (key: string) => answers.delete(key),
    keys: async () => [...answers.keys()],
  };
  vi.stubGlobal("caches", { open: async () => store });
  return answers;
}

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"], now: 1_000_000 }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a fresh answer saves the request, an old one does not", async () => {
  stubCaches();
  const asked = serve({ "/a": { value: 1 } });
  await load(URL_A, value, HOUR);
  expect(await load(URL_A, value, HOUR)).toBe(1);
  expect(asked).toHaveLength(1);
  vi.setSystemTime(1_000_000 + 2 * HOUR);
  await load(URL_A, value, HOUR);
  expect(asked).toHaveLength(2);
});

test("the last good answer stands in for an outage or a spent quota", async () => {
  stubCaches();
  serve({ "/a": { value: 1 } });
  await load(URL_A, value);
  serve({ "/a": 403 });
  expect(await load(URL_A, value)).toBe(1);
  serve({ "/a": new TypeError("Failed to fetch") });
  expect(await load(URL_A, value)).toBe(1);
});

test("without an answer to fall back on the error says what happened", async () => {
  serve({ "/a": 404 });
  await expect(load(URL_A, value)).rejects.toMatchObject({ status: 404 });
});

test("answers are dropped after two days", async () => {
  const answers = stubCaches();
  serve({ "/a": { value: 1 } });
  await load(URL_A, value);
  await prune();
  expect(answers.size).toBe(1);
  vi.setSystemTime(1_000_000 + 49 * HOUR);
  await prune();
  expect(answers.size).toBe(0);
});
