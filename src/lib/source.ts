import type { Item, Story } from "./item.ts";

/**
 * Hands out the next page, or null at the end. A rejected call has not advanced,
 * so calling again retries the same page.
 */
export type Source<T> = () => Promise<T[] | null>;

/** How long stories wait for the items that belong between them. */
const PATIENCE = 1500;
/** How long a failing source is left alone. */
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

/** Holds one source next to the stories. It never fails: after an error it rests. */
function aside(source: Source<Item>) {
  const { items, isDrained, fill } = buffer(source);
  let restUntil = 0;

  async function ready(): Promise<void> {
    if (Date.now() < restUntil) return;
    try {
      await fill(1);
    } catch {
      restUntil = Date.now() + REST;
    }
  }

  return { items, isDrained, ready };
}

/** Two stories, then one item of each other source. Slow or failing ones never hold up the stories. */
export function mix(stories: Source<Story>, ...others: Source<Item>[]): Source<Item> {
  const news = buffer(stories);
  const asides = others.map(aside);

  return async () => {
    const filling = Promise.all(asides.map((other) => other.ready()));
    const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE));
    try {
      await Promise.all([news.fill(2), Promise.race([filling, patience])]);
    } catch (error) {
      await filling;
      if (asides.every((other) => other.items.length === 0)) throw error;
    }
    if (news.isDrained() && asides.every((other) => other.isDrained())) return null;
    return [...news.items.splice(0, 2), ...asides.flatMap((other) => other.items.splice(0, 1))];
  };
}
