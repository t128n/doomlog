import { expect, test } from "vitest";
import { headingOf, readTag, splitAtChange } from "./version.ts";

test.each([
  ["v5.1.0", "", "5.1.0"],
  ["5.1.0", "", "5.1.0"],
  ["v20", "", "20"],
  ["rust-v0.98.0", "rust", "0.98.0"],
  ["@sveltejs/vite-plugin-svelte@7.3.3", "@sveltejs/vite-plugin-svelte", "7.3.3"],
  ["cli/v2.3.4", "cli", "2.3.4"],
  ["release-2026.12.24", "", "2026.12.24"],
  ["nightly-2026-12-23", "nightly", "2026-12-23"],
  ["v1.2.3-rc.1", "", "1.2.3-rc.1"],
  ["b4567", "", null],
  ["nightly", "", null],
])("reads %s", (tag, name, version) => {
  expect(readTag(tag)).toEqual({ name, version });
});

test.each([
  ["5.63.1", "5.63.0", "5.63.", "1"],
  ["5.63.0", "5.62.4", "5.", "63.0"],
  ["6.0.0", "5.62.4", "", "6.0.0"],
  ["7.3.3", "7.3", "7.3.", "3"],
  ["2026-12-23", "2026-12-22", "2026-12-", "23"],
])("%s after %s", (version, previous, kept, moved) => {
  expect(splitAtChange(version, previous)).toEqual([kept, moved]);
});

test.each([
  ["3.0.0", "", "3.0.0"],
  ["3.4.0", "3.", "4.0"],
  ["3.4.5", "3.4.", "5"],
])("%s without a previous version", (version, kept, moved) => {
  expect(splitAtChange(version, null)).toEqual([kept, moved]);
});

test.each([
  ["v2.1.0", "v2.1.0", ""],
  ["Release 2.1.0", "v2.1.0", ""],
  ["0.98.0", "rust-v0.98.0", "rust"],
  ["svelte@5.63.0", "svelte@5.63.0", "svelte"],
  ["Turborepo v2.7.1", "v2.7.1", "Turborepo v2.7.1"],
  ["", "nightly", ""],
])("heading of %j tagged %s", (title, tag, heading) => {
  expect(headingOf({ title, tag })).toBe(heading);
});
