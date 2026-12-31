import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Paper, Release, Story } from "./item.ts";
import { mix, type Source } from "./source.ts";

/** Only the id matters here. */
const items = <T>(...ids: string[]) => ids.map((id) => ({ id }) as T);
const pages = <T>(...list: (T[] | Error)[]): Source<T> => {
  return async () => {
    const page = list.shift() ?? null;
    if (page instanceof Error) throw page;
    return page;
  };
};
const ids = (page: { id: string }[] | null) => page?.map((item) => item.id);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("two stories, then a release, until both run dry", async () => {
  const next = mix(
    pages(items<Story>("s1", "s2", "s3"), items<Story>("s4", "s5")),
    pages(items<Release>("r1", "r2")),
  );
  expect(ids(await next())).toEqual(["s1", "s2", "r1"]);
  expect(ids(await next())).toEqual(["s3", "s4", "r2"]);
  expect(ids(await next())).toEqual(["s5"]);
  expect(await next()).toBeNull();
});

test("a paper follows the release, and a failing source costs only its own cards", async () => {
  const next = mix(
    pages(items<Story>("s1", "s2", "s3", "s4")),
    pages(items<Release>("r1", "r2")),
    pages<Paper>(items("p1"), new Error("down")),
  );
  expect(ids(await next())).toEqual(["s1", "s2", "r1", "p1"]);
  expect(ids(await next())).toEqual(["s3", "s4", "r2"]);
});

test("slow releases do not hold up stories, and turn up later", async () => {
  let arrive = (_: Release[]) => {};
  const slow = new Promise<Release[]>((resolve) => (arrive = resolve));
  const next = mix(pages(items<Story>("s1", "s2", "s3", "s4")), () => slow);
  const first = next();
  await vi.advanceTimersByTimeAsync(1500);
  expect(ids(await first)).toEqual(["s1", "s2"]);
  arrive(items<Release>("r1"));
  expect(ids(await next())).toEqual(["s3", "s4", "r1"]);
});

test("releases fill in while stories fail, and stories are tried again", async () => {
  const next = mix(
    pages<Story>(new Error("down"), items<Story>("s1", "s2")),
    pages(items<Release>("r1", "r2")),
  );
  expect(ids(await next())).toEqual(["r1"]);
  expect(ids(await next())).toEqual(["s1", "s2", "r2"]);
});

test("failing releases are left alone for a while", async () => {
  const releases = vi.fn<Source<Release>>().mockRejectedValueOnce(new Error("down"));
  releases.mockResolvedValue(items("r1"));
  const next = mix(pages(items<Story>("s1", "s2", "s3", "s4", "s5", "s6")), releases);
  await next();
  expect(ids(await next())).toEqual(["s3", "s4"]);
  expect(releases).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(ids(await next())).toEqual(["s5", "s6", "r1"]);
});

test("fails when neither has anything", async () => {
  const next = mix(pages<Story>(new Error("down")), pages<Release>(new Error("down")));
  await expect(next()).rejects.toThrow("down");
});
