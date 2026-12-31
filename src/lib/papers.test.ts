import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { linksOf } from "./item.ts";
import { papers } from "./papers.ts";
import { hoursAgo, NOW, serve } from "./testing.ts";

function entry(id: string, upvotes: number, extra = {}) {
  return {
    paper: {
      id,
      title: `Paper ${id}`,
      summary: "We show things.",
      authors: [{ name: "Ada Lovelace" }, { name: "Alan Turing" }],
      upvotes,
      publishedAt: hoursAgo(30),
      ...extra,
    },
  };
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the most upvoted paper of a day leads", async () => {
  serve({ daily_papers: [entry("2612.00001", 3), entry("2612.00002", 90)] });
  const page = await papers()();
  expect(page?.map((paper) => paper.number)).toEqual(["2612.00002", "2612.00001"]);
});

test("goes back one UTC day at a time, over empty weekends", async () => {
  const asked = serve({ daily_papers: [] });
  const next = papers();
  expect(await next()).toEqual([]);
  expect(await next()).toEqual([]);
  expect(asked.map((url) => new URL(url).searchParams.get("date"))).toEqual(["2026-12-24", "2026-12-23"]);
});

test("ends at the first day of Daily Papers", async () => {
  vi.setSystemTime(Date.parse("2023-05-04T12:00:00Z"));
  serve({ daily_papers: [entry("2305.03048", 8)] });
  const next = papers();
  expect(await next()).toHaveLength(1);
  expect(await next()).toBeNull();
});

test("a failed day is asked for again", async () => {
  const next = papers();
  serve({ daily_papers: 500 });
  await expect(next()).rejects.toThrow();
  const asked = serve({ daily_papers: [entry("2612.00001", 1)] });
  expect(await next()).toHaveLength(1);
  expect(asked[0]).toContain("date=2026-12-24");
});

test("line breaks go, and a broken entry costs only itself", async () => {
  serve({
    daily_papers: [
      entry("2612.00001", 1, { title: "Efficient\n  Parsing", summary: "One\ntwo." }),
      entry("../evil", 5),
      { paper: null },
    ],
  });
  const page = await papers()();
  expect(page).toMatchObject([{ title: "Efficient Parsing", abstract: "One two." }]);
  expect(linksOf(page![0]!)).toEqual({
    open: "https://arxiv.org/abs/2612.00001",
    source: "https://huggingface.co/papers/2612.00001",
  });
});
