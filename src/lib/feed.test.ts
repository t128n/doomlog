import { expect, test } from "vitest";
import { Feed } from "./feed.svelte.ts";
import type { Item } from "./item.ts";

const item = (id: number) => ({ id: String(id) }) as Item;

/** Ten items a page, numbered on, with a memory of what was shown. */
function setup({ shown = [] as string[], pages = Infinity, failAt = -1 } = {}) {
  const memory = new Set(shown);
  let page = 0;
  const feed = new Feed({
    source: async () => {
      if (page === failAt) {
        failAt = -1;
        throw new Error("down");
      }
      if (page >= pages) return null;
      const start = page++ * 10;
      return Array.from({ length: 10 }, (_, index) => item(start + index));
    },
    wasShown: (id) => memory.has(id),
    markShown: (id) => memory.add(id),
  });
  return { feed, memory };
}
const ids = (feed: Feed) => feed.items.map(({ id }) => Number(id));

test("keeps cards ready ahead of the reader", async () => {
  const { feed } = setup();
  await feed.fill();
  expect(feed.items).toHaveLength(10);
  feed.moveTo(5);
  await expect.poll(() => feed.items.length).toBe(20);
});

test("skips what was shown before, over as many pages as it takes", async () => {
  const { feed } = setup({ shown: Array.from({ length: 25 }, (_, index) => String(index)) });
  await feed.fill();
  expect(ids(feed)[0]).toBe(25);
});

test("a card counts as shown once left, so a reload returns to the one on screen", async () => {
  const { feed, memory } = setup();
  await feed.fill();
  feed.moveTo(2);
  expect([...memory]).toEqual(["0", "1"]);
  feed.moveTo(1);
  expect([...memory]).toEqual(["0", "1"]);
  feed.leave();
  expect(memory.has("1")).toBe(true);
});

test("cards shown on another tab are gone on return, the current one stays", async () => {
  const { feed, memory } = setup();
  await feed.fill();
  for (const id of ["0", "3", "4"]) memory.add(id);
  feed.wake();
  expect(ids(feed).slice(0, 4)).toEqual([0, 1, 2, 5]);
});

test("a failure keeps its place and a retry goes on from there", async () => {
  const { feed } = setup({ failAt: 1 });
  await feed.fill();
  feed.moveTo(8);
  await expect.poll(() => feed.state).toBe("failed");
  await feed.retry();
  expect(feed.state).toBe("idle");
  expect(ids(feed)).toHaveLength(20);
});

test("says when there is no more", async () => {
  const { feed } = setup({ pages: 1 });
  await feed.fill();
  feed.moveTo(9);
  await expect.poll(() => feed.state).toBe("ended");
});
