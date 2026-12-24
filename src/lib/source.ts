import type { Item, Release, Story } from "./item.ts";

/**
 * Hands out the next page, or null at the end. A rejected call has not advanced,
 * so calling again retries the same page.
 */
export type Source<T> = () => Promise<T[] | null>;

/** How long stories wait for the release that belongs between them. */
const PATIENCE = 1500;
/** How long failing releases are left alone. */
const REST = 30_000;

/** Collects pages, so a consumer can ask for a number of items instead. */
function buffer<T>(source: Source<T>) {
  const items: T[] = [];
  let ended = false;
  let filling: Promise<void> | null = null;

  async function pull(count: number): Promise<void> {
    while (items.length < count && !ended) {
      const page = await source();
      if (page) items.push(...page);
      else ended = true;
    }
  }

  return {
    items,
    isDrained: () => ended && items.length === 0,
    fill: (count: number) => (filling ??= pull(count).finally(() => (filling = null))),
  };
}

/** Two stories, then a release. Slow or failing releases never hold up the stories. */
export function mix(stories: Source<Story>, releases: Source<Release>): Source<Item> {
  const news = buffer(stories);
  const ships = buffer(releases);
  let restUntil = 0;

  async function ship(): Promise<void> {
    if (Date.now() < restUntil) return;
    try {
      await ships.fill(1);
    } catch {
      restUntil = Date.now() + REST;
    }
  }

  return async () => {
    const shipping = ship();
    const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE));
    try {
      await Promise.all([news.fill(2), Promise.race([shipping, patience])]);
    } catch (error) {
      await shipping;
      if (ships.items.length === 0) throw error;
    }
    if (news.isDrained() && ships.isDrained()) return null;
    return [...news.items.splice(0, 2), ...ships.items.splice(0, 1)];
  };
}
