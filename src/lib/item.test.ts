import { expect, test } from "vitest";
import { shapeOf, type Story } from "./item.ts";

const story = (title: string, url: string | null) => ({ title, url }) as Story;

test.each([
  ["Shellvetica", "https://eieio.games/shellvetica/", "article", "", "Shellvetica", "eieio.games"],
  ["Show HN: A tiny router", "https://github.com/a/router", "show", "Show HN", "A tiny router", "a/router"],
  ["Ask HN: What now?", null, "ask", "Ask HN", "What now?", ""],
  ["Warn HN: Server down", null, "ask", "Hacker News", "Warn HN: Server down", ""],
  ["Fast parser", "https://github.com/a/parser/", "repo", "Repository", "Fast parser", "a/parser"],
  ["An issue", "https://github.com/a/b/issues/1", "article", "", "An issue", "github.com"],
  ["Paged Out #10 [pdf]", "https://x.org/PagedOut_010.pdf", "paper", "Paper", "Paged Out #10", "x.org"],
  ["A talk [video]", "https://www.youtube.com/watch?v=1", "video", "Video", "A talk", "youtube.com"],
])("%s", (title, url, kind, label, shown, source) => {
  expect(shapeOf(story(title, url))).toEqual({ kind, label, title: shown, source });
});
