/** What the feed shows. Everything downstream switches on `kind`. */

export interface Story {
  kind: "story";
  id: string;
  /** Hacker News item number. It names the comment thread too. */
  number: number;
  title: string;
  /** The linked page, or null for Ask HN and other text posts. */
  url: string | null;
  /** Unsanitised HTML body of a text post. */
  text: string | null;
  author: string;
  points: number;
  comments: number;
  at: number;
}

export interface Release {
  kind: "release";
  id: string;
  /** `owner/name` */
  repo: string;
  tag: string;
  title: string;
  /** Tag of the release of the same package before this one. */
  previous: string | null;
  /** Unsanitised HTML, as GitHub rendered it. */
  notes: string;
  stars: number | null;
  at: number;
}

export interface Paper {
  kind: "paper";
  id: string;
  /** arXiv number, such as `2612.41457`. */
  number: string;
  title: string;
  /** Plain text. */
  abstract: string;
  authors: string[];
  points: number;
  at: number;
}

export type Item = Story | Release | Paper;

export interface Links {
  /** The article, the release page, or the paper on arXiv. */
  open: string;
  /** Where to vote or star: the Hacker News thread, the repository, or the paper on Hugging Face. */
  source: string;
}

export function linksOf(item: Item): Links {
  if (item.kind === "story") {
    const thread = `https://news.ycombinator.com/item?id=${item.number}`;
    return { open: item.url ?? thread, source: thread };
  }
  if (item.kind === "paper") {
    return {
      open: `https://arxiv.org/abs/${item.number}`,
      source: `https://huggingface.co/papers/${item.number}`,
    };
  }
  const source = `https://github.com/${item.repo}`;
  return { open: `${source}/releases/tag/${encodeURIComponent(item.tag)}`, source };
}

export function titleOf(item: Item): string {
  if (item.kind !== "release") return item.title;
  const [, name = ""] = item.repo.split("/");
  // `svelte@5.63.0` needs no "sveltejs/svelte" in front of it.
  return item.tag.includes(name) ? item.tag : `${item.repo} ${item.tag}`;
}

/** `Ada Lovelace`, or `Ada Lovelace et al.` */
export function bylineOf({ authors }: Paper): string {
  return authors.length > 1 ? `${authors[0]} et al.` : (authors[0] ?? "arXiv");
}

export function hostOf(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

/** The address if it is a web page, so a `javascript:` link never reaches an href. */
export function webUrl(value: string | null | undefined): string | null {
  if (!value || !URL.canParse(value)) return null;
  const { protocol, href } = new URL(value);
  return protocol === "https:" || protocol === "http:" ? href : null;
}

/** The screens a story can get. Each has its own picture and label. */
export type StoryKind = "article" | "ask" | "show" | "repo" | "paper" | "video";

export interface Shape {
  kind: StoryKind;
  /** Shown before the source. Empty for a plain article. */
  label: string;
  /** The title without the prefix or suffix that the label replaces. */
  title: string;
  /** The site, or `owner/name` for a repository. Empty for a text post. */
  source: string;
}

const PREFIX = /^(Ask|Show|Tell|Launch) HN:\s*/i;
const SUFFIX = /\s*\[(pdf|video)\]$/i;
const VIDEO = /^(youtube\.com|youtu\.be|vimeo\.com|twitch\.tv)$/;

export function shapeOf(story: Story): Shape {
  const prefix = PREFIX.exec(story.title)?.[1];
  const title = story.title.replace(PREFIX, "").replace(SUFFIX, "");
  if (!story.url) return { kind: "ask", label: prefix ? `${prefix} HN` : "Hacker News", title, source: "" };

  const { pathname } = new URL(story.url);
  const host = hostOf(story.url);
  const repo = host === "github.com" ? /^\/([\w.-]+\/[\w.-]+)\/?$/.exec(pathname)?.[1] : undefined;
  if (prefix?.toLowerCase() === "show") return { kind: "show", label: "Show HN", title, source: repo ?? host };
  if (repo) return { kind: "repo", label: "Repository", title, source: repo };
  if (/\.pdf$/i.test(pathname) || host === "arxiv.org") return { kind: "paper", label: "Paper", title, source: host };
  if (VIDEO.test(host)) return { kind: "video", label: "Video", title, source: host };
  return { kind: "article", label: "", title, source: host };
}
