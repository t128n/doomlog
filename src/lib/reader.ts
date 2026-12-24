import * as v from "valibot";
import { load } from "./load.ts";

/**
 * defuddle.md fetches a page and returns its article as clean HTML. It allows 1000
 * requests a month per IP address, so an article is kept for the two days answers live.
 */
const DEFUDDLE = "https://defuddle.md/html";
const DAY = 24 * 60 * 60 * 1000;

/** The article behind an address, as unsanitised HTML. Rejects for PDFs, paywalls and the like. */
export function articleOf(url: string): Promise<string> {
  const text = (body: unknown) => v.parse(v.pipe(v.string(), v.minLength(200)), body);
  return load(`${DEFUDDLE}/${encodeURIComponent(url)}`, text, DAY, (body) => body);
}
