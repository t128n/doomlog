import * as v from "valibot";
import { SORTS, type Sort } from "./hn.ts";
import type { Paper, Release, Story } from "./item.ts";
import { read } from "./storage.ts";

export const TABS = [
  { id: "all", label: "All", short: "All" },
  { id: "news", label: "Hacker News", short: "HN" },
  { id: "releases", label: "Releases", short: "Releases" },
  { id: "papers", label: "Papers", short: "Papers" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export type Panel =
  | { kind: "thread"; story: Story }
  | { kind: "notes"; release: Release }
  | { kind: "abstract"; paper: Paper }
  | { kind: "library" };

interface Ui {
  tab: Tab;
  panel: Panel | null;
  /** Which Hacker News stories come first. */
  sort: Sort;
  /** False until the first flick ever, so a newcomer is told how to move on. */
  hasFlicked: boolean;
}

/** The tab an address asks for. The icon's long-press menu uses these. */
export function tabInAddress(): Tab {
  return TABS.find((tab) => `#${tab.id}` === location.hash)?.id ?? "all";
}

/** What is in front of the reader right now. */
export const ui = $state<Ui>({
  tab: tabInAddress(),
  panel: null,
  sort: read("sort", v.picklist(SORTS.map((sort) => sort.id))) ?? "top",
  hasFlicked: read("flicked", v.boolean()) ?? false,
});
