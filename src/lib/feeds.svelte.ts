import { Feed } from "./feed.svelte.ts";
import { releases } from "./github.ts";
import { stories } from "./hn.ts";
import type { Item } from "./item.ts";
import { library } from "./library.svelte.ts";
import { mix, type Source } from "./source.ts";
import type { Tab } from "./ui.svelte.ts";

const sources: Record<Tab, () => Source<Item>> = {
  all: () => mix(stories(), releases(library.following)),
  news: stories,
  releases: () => releases(library.following),
};

function open(tab: Tab): Feed {
  return new Feed({
    source: sources[tab](),
    wasShown: (id) => library.wasShown(id),
    markShown: (id) => library.markShown(id),
  });
}

/** One feed per tab. Nothing loads until a tab is looked at. */
export const feeds = $state<Record<Tab, Feed>>({
  all: open("all"),
  news: open("news"),
  releases: open("releases"),
});

/** Starts over from the top with whatever is new. */
export function refresh(...tabs: Tab[]): void {
  for (const tab of tabs) feeds[tab] = open(tab);
}
