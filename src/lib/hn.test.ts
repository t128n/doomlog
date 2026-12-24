import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parseThread, stories } from "./hn.ts";
import { HOUR, NOW, serve } from "./testing.ts";

function hit(id: number, hours: number, points: number, extra = {}) {
  return {
    objectID: String(id),
    title: `Story ${id}`,
    url: `https://example.com/${id}`,
    author: "pg",
    points,
    num_comments: 3,
    created_at_i: (NOW - hours * HOUR) / 1000,
    ...extra,
  };
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("starts with the front page, hottest first", async () => {
  serve({ front_page: { hits: [hit(1, 40, 900), hit(2, 1, 80), hit(3, 10, 300)] } });
  const page = await stories()();
  expect(page?.map((story) => story.number)).toEqual([2, 3, 1]);
});

test("goes on with one UTC day at a time", async () => {
  const asked = serve({ search: { hits: [hit(1, 1, 10)] } });
  const next = stories();
  await next();
  await next();
  await next();
  const windows = asked.map((url) => new URL(url).searchParams.get("numericFilters"));
  const midnight = Date.parse("2026-12-24T00:00:00Z") / 1000;
  expect(windows).toEqual([
    null,
    `created_at_i>=${midnight},created_at_i<${midnight + 86400}`,
    `created_at_i>=${midnight - 86400},created_at_i<${midnight}`,
  ]);
});

test("new asks for what is older than the last story seen", async () => {
  const asked = serve({ search_by_date: { hits: [hit(9, 1, 1), hit(8, 2, 1)] } });
  const next = stories("new");
  await next();
  await next();
  const filters = asked.map((url) => new URL(url).searchParams.get("numericFilters"));
  expect(filters).toEqual([null, `created_at_i<${(NOW - 2 * HOUR) / 1000}`]);
});

test("ask, show and best ask for their own tag and span", async () => {
  const asked = serve({ search: { hits: [] } });
  await stories("ask")();
  await stories("show")();
  await stories("best")();
  const [ask, show, best] = asked.map((url) => new URL(url).searchParams);
  expect([ask?.get("tags"), show?.get("tags"), best?.get("tags")]).toEqual(["ask_hn", "show_hn", "story"]);
  const [from, to] = best!.get("numericFilters")!.match(/\d+/g)!.map(Number);
  expect(to! - from!).toBe(7 * 86400);
});

test("a failed page is asked for again", async () => {
  const next = stories();
  serve({ search: 500 });
  await expect(next()).rejects.toThrow();
  serve({ front_page: { hits: [hit(7, 1, 10)] } });
  expect((await next())?.[0]?.number).toBe(7);
});

test("a text post has no link, and a broken entry costs only itself", async () => {
  serve({
    front_page: {
      hits: [
        hit(1, 1, 10, { url: undefined, story_text: "Hello<p>World" }),
        hit(2, 1, 9, { url: "javascript:alert(1)" }),
        { objectID: "3" },
      ],
    },
  });
  const page = await stories()();
  expect(page).toMatchObject([
    { number: 1, url: null, text: "<p>Hello<p>World" },
    { number: 2, url: null, text: null },
  ]);
});

test("the most answered comment leads, and replies outlive a deleted parent", () => {
  const node = (id: number, text: string | null, children: unknown[] = []) => ({
    id,
    author: text && "pg",
    text,
    created_at_i: id,
    children,
  });
  const thread = parseThread(
    node(1, null, [node(2, "quiet"), node(3, null, [node(4, "orphan")]), node(5, "loud", [node(6, "a", [node(7, "b")])])]),
  );
  expect(thread.map((comment) => [comment.id, comment.size])).toEqual([
    [5, 2],
    [2, 0],
    [4, 0],
  ]);
});
