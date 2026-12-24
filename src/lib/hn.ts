import * as v from "valibot";
import { webUrl, type Story } from "./item.ts";
import { load } from "./load.ts";
import { each } from "./parse.ts";
import type { Source } from "./source.ts";

const API = "https://hn.algolia.com/api/v1";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Hacker News opened on 19 February 2007. */
const FIRST_DAY = Date.UTC(2007, 1, 19);

/** Hacker News puts `<p>` between paragraphs, so the first one has none. */
function paragraphs(html: string): string {
  return `<p>${html}`;
}

const Hit = v.pipe(
  v.object({
    objectID: v.pipe(v.string(), v.transform(Number), v.integer()),
    title: v.pipe(v.string(), v.trim(), v.nonEmpty()),
    url: v.nullish(v.string()),
    story_text: v.nullish(v.string()),
    author: v.string(),
    points: v.nullish(v.number(), 0),
    num_comments: v.nullish(v.number(), 0),
    created_at_i: v.number(),
  }),
  v.transform(
    (hit): Story => ({
      kind: "story",
      id: `hn:${hit.objectID}`,
      number: hit.objectID,
      title: hit.title,
      url: webUrl(hit.url),
      text: hit.story_text ? paragraphs(hit.story_text) : null,
      author: hit.author,
      points: hit.points,
      comments: hit.num_comments,
      at: hit.created_at_i * 1000,
    }),
  ),
);

const Page = v.object({ hits: v.array(v.unknown()) });

function parseStories(payload: unknown): Story[] {
  return each(Hit, v.parse(Page, payload).hits);
}

function search(parameters: Record<string, string>, order = "search"): string {
  const query = new URLSearchParams({
    ...parameters,
    hitsPerPage: "50",
    attributesToRetrieve: "title,url,story_text,author,points,num_comments,created_at_i",
    attributesToHighlight: "none",
  });
  return `${API}/${order}?${query}`;
}

/** Hacker News' own ranking: points fade as a story ages. Algolia only sorts by points. */
function heat(story: Story, now: number): number {
  return (story.points - 1) / ((now - story.at) / HOUR + 2) ** 1.8;
}

async function frontPage(): Promise<Story[]> {
  const now = Date.now();
  const stories = await load(search({ tags: "front_page" }), parseStories, 2 * MINUTE);
  return stories.toSorted((a, b) => heat(b, now) - heat(a, now));
}

/**
 * The most upvoted stories of each span of days, going back to 2007. Spans are whole
 * UTC days, which keeps the addresses cacheable. `lead` is a page to start with.
 */
function ranked(tag: string, days: number, lead?: () => Promise<Story[]>): Source<Story> {
  const span = days * DAY;
  const current = Math.floor(Date.now() / span) * span;
  let page = lead ? -1 : 0;
  return async () => {
    const start = current - page * span;
    if (start + span <= FIRST_DAY) return null;
    const window = `created_at_i>=${start / 1000},created_at_i<${(start + span) / 1000}`;
    const fresh = start === current ? 10 * MINUTE : 6 * HOUR;
    const found =
      page < 0 && lead
        ? await lead()
        : await load(search({ tags: tag, numericFilters: window }), parseStories, fresh);
    page += 1;
    return found;
  };
}

/** Every story as it is posted, newest first. */
function newest(): Source<Story> {
  let before: number | null = null;
  return async () => {
    const parameters: Record<string, string> = { tags: "story" };
    if (before !== null) parameters.numericFilters = `created_at_i<${before / 1000}`;
    const url = search(parameters, "search_by_date");
    const found = await load(url, parseStories, MINUTE);
    const last = found.at(-1);
    if (!last) return null;
    before = last.at;
    return found;
  };
}

export const SORTS = [
  { id: "top", label: "Top" },
  { id: "new", label: "New" },
  { id: "best", label: "Best" },
  { id: "ask", label: "Ask" },
  { id: "show", label: "Show" },
] as const;
export type Sort = (typeof SORTS)[number]["id"];

const sources: Record<Sort, () => Source<Story>> = {
  // The front page, then the best of today, of yesterday, and so on.
  top: () => ranked("story", 1, frontPage),
  new: newest,
  // The best of this week, then of the week before.
  best: () => ranked("story", 7),
  ask: () => ranked("ask_hn", 1),
  show: () => ranked("show_hn", 1),
};

export function stories(sort: Sort = "top"): Source<Story> {
  return sources[sort]();
}

export interface Comment {
  id: number;
  author: string;
  /** Unsanitised HTML. */
  html: string;
  at: number;
  replies: Comment[];
  /** Replies at any depth. */
  size: number;
}

interface Node {
  id: number;
  author?: string | null;
  text?: string | null;
  created_at_i: number;
  children: Node[];
}

const Node: v.GenericSchema<Node> = v.object({
  id: v.number(),
  author: v.nullish(v.string()),
  text: v.nullish(v.string()),
  created_at_i: v.number(),
  children: v.array(v.lazy(() => Node)),
});

/** Algolia has no comment ranking, so the most answered comment leads. */
function bySize(a: Comment, b: Comment): number {
  return b.size - a.size || a.at - b.at;
}

/** A deleted comment has no text. Its replies take its place. */
function toComments(node: Node): Comment[] {
  const replies = node.children.flatMap(toComments).sort(bySize);
  if (!node.author || !node.text) return replies;
  return [
    {
      id: node.id,
      author: node.author,
      html: paragraphs(node.text),
      at: node.created_at_i * 1000,
      replies,
      size: replies.reduce((total, reply) => total + 1 + reply.size, 0),
    },
  ];
}

export function parseThread(payload: unknown): Comment[] {
  return v.parse(Node, payload).children.flatMap(toComments).sort(bySize);
}

/** The latest threads only. One with 800 comments is half a megabyte of JSON. */
const threads = new Map<number, Promise<Comment[]>>();
const THREADS = 12;

/** The comments of a story. The card and its sheet share one request. */
export function threadOf(story: number): Promise<Comment[]> {
  let thread = threads.get(story);
  if (!thread) {
    thread = load(`${API}/items/${story}`, parseThread, 5 * MINUTE);
    thread.catch(() => threads.delete(story));
    threads.set(story, thread);
    const [oldest] = threads.keys();
    if (threads.size > THREADS && oldest) threads.delete(oldest);
  }
  return thread;
}
