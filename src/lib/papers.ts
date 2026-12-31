import * as v from "valibot";
import type { Paper } from "./item.ts";
import { load } from "./load.ts";
import { each, Timestamp } from "./parse.ts";
import type { Source } from "./source.ts";

const API = "https://huggingface.co/api/daily_papers";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Daily Papers opened on 4 May 2023. */
const FIRST_DAY = Date.UTC(2023, 4, 4);

/** Titles and abstracts keep the line breaks of the arXiv listing. */
const Line = v.pipe(
  v.string(),
  v.transform((text) => text.replace(/\s+/g, " ").trim()),
  v.nonEmpty(),
);

const Entry = v.pipe(
  v.object({
    paper: v.object({
      id: v.pipe(v.string(), v.regex(/^\d{4}\.\d{4,5}$/)),
      title: Line,
      summary: Line,
      authors: v.array(v.object({ name: v.string() })),
      upvotes: v.nullish(v.number(), 0),
      publishedAt: Timestamp,
    }),
  }),
  v.transform(
    ({ paper }): Paper => ({
      kind: "paper",
      id: `arxiv:${paper.id}`,
      number: paper.id,
      title: paper.title,
      abstract: paper.summary,
      authors: paper.authors.map((author) => author.name),
      points: paper.upvotes,
      at: paper.publishedAt,
    }),
  ),
);

function parsePapers(payload: unknown): Paper[] {
  return each(Entry, v.parse(v.array(v.unknown()), payload)).toSorted((a, b) => b.points - a.points);
}

/** The most upvoted papers of today, of yesterday, and so on. Weekends are empty. */
export function papers(): Source<Paper> {
  const today = Math.floor(Date.now() / DAY) * DAY;
  let day = today;
  return async () => {
    if (day < FIRST_DAY) return null;
    const date = new Date(day).toISOString().slice(0, 10);
    const fresh = day === today ? 10 * MINUTE : 6 * HOUR;
    const found = await load(`${API}?date=${date}&limit=100`, parsePapers, fresh);
    day -= DAY;
    return found;
  };
}
