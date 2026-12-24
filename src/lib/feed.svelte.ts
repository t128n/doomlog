import type { Item } from "./item.ts";
import type { Source } from "./source.ts";

/** Cards kept ready below the current one. */
const AHEAD = 6;

export type FeedState = "idle" | "loading" | "failed" | "ended";

export interface FeedOptions {
  source: Source<Item>;
  /** Tells which items to leave out. */
  wasShown: (id: string) => boolean;
  markShown: (id: string) => void;
}

/** One endless column: its items, where the reader is, and how loading goes. */
export class Feed {
  items = $state.raw<Item[]>([]);
  /** The card in view. */
  index = $state(0);
  /** The card under the tab bar. In mid-flick that is still the last one. */
  top = $state(0);
  state = $state<FeedState>("idle");
  readonly #options: FeedOptions;
  readonly #ids = new Set<string>();

  constructor(options: FeedOptions) {
    this.#options = options;
  }

  /** Loads until enough cards are ready. Safe to call on every scroll. */
  async fill(): Promise<void> {
    if (this.state !== "idle") return;
    this.state = "loading";
    try {
      while (this.items.length - this.index <= AHEAD) {
        const page = await this.#options.source();
        if (!page) {
          this.state = "ended";
          return;
        }
        this.#append(page);
      }
      this.state = "idle";
    } catch {
      this.state = "failed";
    }
  }

  retry(): Promise<void> {
    this.state = "idle";
    return this.fill();
  }

  #append(page: Item[]): void {
    const news = page.filter((item) => !this.#ids.has(item.id) && !this.#options.wasShown(item.id));
    if (news.length === 0) return;
    for (const item of news) this.#ids.add(item.id);
    this.items = [...this.items, ...news];
  }

  /** Cards count as shown once left behind, so a reload comes back to the one on screen. */
  moveTo(index: number): void {
    for (const item of this.items.slice(this.index, index)) this.#options.markShown(item.id);
    this.index = index;
    void this.fill();
  }

  /** The reader turns to another tab, or asks for something new. */
  leave(): void {
    const item = this.items[this.index];
    if (item) this.#options.markShown(item.id);
  }

  /** The reader is back. Another tab may have shown some of what waits below. */
  wake(): void {
    const { items, index } = this;
    const kept = items.filter((item, at) => at <= index || !this.#options.wasShown(item.id));
    if (kept.length < items.length) this.items = kept;
    void this.fill();
  }
}
