import type { Release, Story } from "./item.ts";

export const TABS = [
  { id: "all", label: "All" },
  { id: "news", label: "Hacker News" },
  { id: "releases", label: "Releases" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export type Panel =
  | { kind: "thread"; story: Story }
  | { kind: "notes"; release: Release }
  | { kind: "library" };

interface Ui {
  tab: Tab;
  panel: Panel | null;
  /** The current card holds still. The next one plays again. */
  paused: boolean;
}

/** The tab an address asks for. The icon's long-press menu uses these. */
export function tabInAddress(): Tab {
  return TABS.find((tab) => `#${tab.id}` === location.hash)?.id ?? "all";
}

/** What is in front of the reader right now. */
export const ui = $state<Ui>({
  tab: tabInAddress(),
  panel: null,
  paused: false,
});
