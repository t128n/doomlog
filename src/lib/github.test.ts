import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parseReleases, releases, reposOf } from "./github.ts";
import type { Release } from "./item.ts";
import { hoursAgo, NOW, serve } from "./testing.ts";

const repo = (name: string, hours: number, extra = {}) => ({
  full_name: name,
  pushed_at: hoursAgo(hours),
  stargazers_count: 5,
  fork: false,
  ...extra,
});
const release = (tag: string, hours: number, extra = {}) => ({
  tag,
  name: tag,
  draft: false,
  prerelease: false,
  publishedAt: hoursAgo(hours),
  html: "<p>Notes</p>",
  ...extra,
});
const parse = (entries: unknown[]) =>
  parseReleases({ repo: "a/b", pushedAt: NOW, stars: 5 }, { releases: entries });

async function drain(following: string[]): Promise<Release[]> {
  const next = releases(following);
  const all: Release[] = [];
  for (let page = await next(); page; page = await next()) all.push(...page);
  return all;
}

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("drafts and prereleases stay out", () => {
  const kept = parse([
    release("v2.0.0", 1, { draft: true }),
    release("v2.0.0-rc.1", 30, { prerelease: true }),
    release("v1.0.0", 60),
  ]);
  expect(kept.map((entry) => entry.tag)).toEqual(["v1.0.0"]);
});

test("the previous tag comes from the same package", () => {
  const kept = parse([release("kit@2.1.0", 1), release("node@5.0.0", 30), release("kit@2.0.9", 60)]);
  expect(kept[0]).toMatchObject({ tag: "kit@2.1.0", previous: "kit@2.0.9" });
});

test("one release a day: the last patch, and the package with the most to say", () => {
  const kept = parse([
    release("kit@2.1.1", 1, { html: "x".repeat(20) }),
    release("kit@2.1.0", 2, { html: "x".repeat(99) }),
    release("node@5.0.0", 3, { html: "x" }),
  ]);
  expect(kept.map((entry) => entry.tag)).toEqual(["kit@2.1.1"]);
});

test("releases of all owners come newest first, never twice in a row from one repository", async () => {
  serve({
    "users/a/repos": [repo("a/busy", 1), repo("a/fork", 1, { fork: true })],
    "users/c/repos": [repo("c/calm", 20)],
    "a/busy/releases": { releases: [release("v3", 1), release("v2", 26), release("v1", 50)] },
    "c/calm/releases": { releases: [release("v9", 60)] },
  });
  const all = await drain(["a", "c"]);
  expect(all.map((entry) => `${entry.repo} ${entry.tag}`)).toEqual([
    "a/busy v3",
    "c/calm v9",
    "a/busy v2",
    "a/busy v1",
  ]);
});

test("a busy repository does not drag in ancient releases of others", async () => {
  serve({
    "users/a/repos": [repo("a/busy", 1), repo("a/old", 2)],
    "a/busy/releases": { releases: [release("v3", 1), release("v2", 26), release("v1", 50)] },
    "a/old/releases": { releases: [release("v0", 5000)] },
  });
  expect((await drain(["a"])).map((entry) => entry.tag)).toEqual(["v3", "v2", "v1", "v0"]);
});

test("repositories are asked in push order, a batch at a time", async () => {
  const quiet = Array.from({ length: 30 }, (_, index) => repo(`a/r${index}`, index * 24));
  const asked = serve({
    "users/a/repos": quiet,
    "a/r0/releases": { releases: [release("v1", 1)] },
    releases: { releases: [] },
  });
  const page = await releases(["a"])();
  expect(page?.map((entry) => entry.repo)).toEqual(["a/r0"]);
  expect(asked.filter((url) => url.includes("ungh.cc"))).toHaveLength(12);
});

test("a newer release from the next batch does not wait behind older ones", async () => {
  const first = Array.from({ length: 12 }, (_, index) => repo(`a/r${index}`, 1));
  serve({
    "users/a/repos": [...first, repo("a/late", 20)],
    "a/late/releases": { releases: [release("v1", 20)] },
    releases: { releases: [release("v1", 40)] },
  });
  const next = releases(["a"]);
  const shown = [...(await next())!, ...(await next())!];
  expect(shown.findIndex((entry) => entry.repo === "a/late")).toBe(3);
});

test("a spent GitHub quota falls back to ungh, a typo does not", async () => {
  serve({
    "api.github.com": 403,
    "orgs/a/repos": 404,
    "users/a/repos": { repos: [{ repo: "a/b", pushedAt: hoursAgo(1), stars: 7 }] },
  });
  await expect(reposOf("a")).resolves.toMatchObject([{ repo: "a/b", stars: 7 }]);
  serve({ "api.github.com": 404, "ungh.cc": { repos: [] } });
  await expect(reposOf("typo")).rejects.toMatchObject({ status: 404 });
});

test("an outage is an error to retry, not the end", async () => {
  const next = releases(["a"]);
  serve({ "": new TypeError("Failed to fetch") });
  await expect(next()).rejects.toThrow();
  serve({
    "users/a/repos": [repo("a/b", 1)],
    "a/b/releases": { releases: [release("v1", 1)] },
  });
  expect(await next()).toHaveLength(1);
  expect(await next()).toBeNull();
});
