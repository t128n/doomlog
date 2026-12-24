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

export type Item = Story | Release;

/** One caption on a card: a comment with its author, or one change of a release. */
export interface Line {
  by: string | null;
  text: string;
}

export interface Links {
  /** The article, or the release page. */
  open: string;
  /** Where to vote or star: the Hacker News thread, or the repository. */
  source: string;
}

export function linksOf(item: Item): Links {
  if (item.kind === "story") {
    const thread = `https://news.ycombinator.com/item?id=${item.number}`;
    return { open: item.url ?? thread, source: thread };
  }
  const source = `https://github.com/${item.repo}`;
  return { open: `${source}/releases/tag/${encodeURIComponent(item.tag)}`, source };
}

export function titleOf(item: Item): string {
  if (item.kind === "story") return item.title;
  const [, name = ""] = item.repo.split("/");
  // `svelte@5.63.0` needs no "sveltejs/svelte" in front of it.
  return item.tag.includes(name) ? item.tag : `${item.repo} ${item.tag}`;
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
