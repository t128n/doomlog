import { expect, test } from "vitest";
import { ago, count, plural, unbroken } from "./format.ts";
import { HOUR, NOW } from "./testing.ts";

test.each([
  [0.001, "now"],
  [0.5, "30m"],
  [14, "14h"],
  [24 * 3, "3d"],
  [24 * 20, "2w"],
  [24 * 90, "3mo"],
  [24 * 800, "2y"],
])("%d hours ago is %s", (hours, label) => {
  expect(ago(NOW - hours * HOUR, NOW)).toBe(label);
});

test("numbers stay short", () => {
  expect([count(0), count(142), count(1025), count(82_311)]).toEqual(["0", "142", "1K", "82.3K"]);
  expect([plural(1, "point"), plural(1025, "point"), plural(2, "reply", "replies")]).toEqual([
    "1 point",
    "1K points",
    "2 replies",
  ]);
});

test("a short hyphenated name does not break, a long compound may", () => {
  expect(unbroken("Neutrino-2: a reverse-engineering story")).toBe(
    "Neutrino-\u20602: a reverse-engineering story",
  );
});
