import * as v from "valibot";
import { SORTS, type Sort } from "./hn.ts";
import { shapeOf, type Release, type Story } from "./item.ts";
import { read } from "./storage.ts";

export const TABS = [
  { id: "all", label: "All" },
  { id: "news", label: "Hacker News" },
  { id: "releases", label: "Releases" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

export type Panel =
  | { kind: "thread"; story: Story }
  | { kind: "reader"; story: Story & { url: string } }
  | { kind: "notes"; release: Release }
  | { kind: "library" };

interface Ui {
  tab: Tab;
  panel: Panel | null;
  /** Which Hacker News stories come first. */
  sort: Sort;
}

/**
 * What a tap on a card opens: the reader for an article, the comments for a text post,
 * the notes of a release. Nothing for a paper or a video, which have no text to extract.
 */
export function panelOf(item: Story | Release): Panel | null {
  if (item.kind === "release") return item.notes ? { kind: "notes", release: item } : null;
  const { url } = item;
  if (!url) return { kind: "thread", story: item };
  const { kind } = shapeOf(item);
  return kind === "paper" || kind === "video" ? null : { kind: "reader", story: { ...item, url } };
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
});
