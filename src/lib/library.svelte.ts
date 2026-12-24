import * as v from "valibot";
import { linksOf, titleOf, type Item } from "./item.ts";
import { read, readRaw, write } from "./storage.ts";

/** What the reader keeps: saved items, followed accounts, and what was already shown. */

const Saved = v.object({
  id: v.string(),
  title: v.string(),
  url: v.string(),
  at: v.number(),
});
export type Saved = v.InferOutput<typeof Saved>;

const FOLLOW = /^[a-z0-9](?:[a-z0-9-]{0,38})(?:\/[\w.-]{1,100})?$/i;
const Follow = v.pipe(v.string(), v.regex(FOLLOW));

/** The list tiles ships with. Used when neither app has one of its own yet. */
const DEFAULTS = [
  "vercel-labs",
  "anomalyco",
  "coollabsio",
  "anthropics",
  "openai",
  "pithings",
  "prime-radiant-inc",
  "R44VC0RP",
  "kitlangton",
];

/** How many shown ids to remember. */
const MEMORY = 4000;

/** tiles is served from the same origin, so a first run starts with its owners. */
function followedInTiles(): string[] | undefined {
  return readRaw("tiles:settings:v1", v.object({ githubOwners: v.array(Follow) }))?.githubOwners;
}

/** Reads `owner`, `owner/name` or a GitHub address. Null when it is none of these. */
export function parseFollow(input: string): string | null {
  const name = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .split("/")
    .slice(0, 2)
    .filter(Boolean)
    .join("/");
  return FOLLOW.test(name) ? name : null;
}

function same(a: string): (b: string) => boolean {
  return (b) => a.toLowerCase() === b.toLowerCase();
}

class Library {
  saved = $state.raw<Saved[]>(read("saved", v.array(Saved)) ?? []);
  following = $state.raw<string[]>(
    read("following", v.array(Follow)) ?? followedInTiles() ?? DEFAULTS,
  );
  readonly #shown = new Set(read("shown", v.array(v.string())));
  /** How many cards are remembered as shown. */
  shownCount = $state(this.#shown.size);

  isSaved(id: string): boolean {
    return this.saved.some((saved) => saved.id === id);
  }

  save(item: Item): void {
    if (this.isSaved(item.id)) return;
    const saved = { id: item.id, title: titleOf(item), url: linksOf(item).open, at: item.at };
    this.#keep([saved, ...this.saved]);
  }

  unsave(id: string): void {
    this.#keep(this.saved.filter((saved) => saved.id !== id));
  }

  #keep(saved: Saved[]): void {
    this.saved = saved;
    write("saved", saved);
  }

  isFollowing(name: string): boolean {
    return this.following.some(same(name));
  }

  follow(name: string): void {
    if (!this.isFollowing(name)) this.#followOnly([name, ...this.following]);
  }

  unfollow(name: string): void {
    this.#followOnly(this.following.filter((followed) => !same(name)(followed)));
  }

  #followOnly(names: string[]): void {
    this.following = names;
    write("following", names);
  }

  wasShown(id: string): boolean {
    return this.#shown.has(id);
  }

  markShown(id: string): void {
    if (this.#shown.has(id)) return;
    this.#shown.add(id);
    this.shownCount = this.#shown.size;
    write("shown", [...this.#shown].slice(-MEMORY));
  }

  /** Every card may come up again. */
  forgetShown(): void {
    this.#shown.clear();
    this.shownCount = 0;
    write("shown", []);
  }
}

export const library = new Library();
