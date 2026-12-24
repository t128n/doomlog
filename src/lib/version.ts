/** Reads release tags, which come as `v5.1.0`, `rust-v0.98.0` or `@sveltejs/kit@2.50.0`. */

/** `5.1.0`, a date, or a lone number that is not part of a word such as `b4567`. */
const VERSION = /\d+(?:\.\d+)+(?:[-+.][0-9a-z.+-]+)?$|\d{4}-\d\d-\d\d$|(?<=^|[-_/@]|\bv)\d+$/i;

export interface Tag {
  /** The package in a monorepo tag, otherwise empty. */
  name: string;
  /** Null for tags such as `nightly`. */
  version: string | null;
}

export function readTag(tag: string): Tag {
  const match = VERSION.exec(tag);
  if (!match) return { name: "", version: null };
  const name = tag
    .slice(0, match.index)
    .replace(/(^|[-_/@.])v$/i, "")
    .replace(/[-_/@.]+$/, "");
  return { name: /^(release|version|v)?$/i.test(name) ? "" : name, version: match[0] };
}

/** "5." and "5" are the same part; the separator only matters for display. */
function bare(part: string | undefined): string | undefined {
  return part?.replace(/[.+-]$/, "");
}

/**
 * Splits a version where it moved: `5.63.1` after `5.63.0` is `["5.63.", "1"]`.
 * Without a previous version the zeros tell: `5.0.0` is a major release.
 */
export function splitAtChange(
  version: string,
  previous: string | null,
): [kept: string, moved: string] {
  const parts = version.split(/(?<=[.+-])/);
  const before = previous?.split(/(?<=[.+-])/);
  let at = before
    ? parts.findIndex((part, index) => bare(part) !== bare(before[index]))
    : parts.findLastIndex((part) => bare(part) !== "0");
  if (at < 0) at = 0;
  return [parts.slice(0, at).join(""), parts.slice(at).join("")];
}

/** The release name if it says more than its tag does, otherwise the package. */
export function headingOf({ title, tag }: { title: string; tag: string }): string {
  const { name, version } = readTag(tag);
  const rest = [tag, name, version ?? ""].reduce((text, known) => text.replace(known, ""), title);
  return /[a-z]{2}/i.test(rest.replace(/\b(release|version)\b/gi, "")) ? title : name;
}
