import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { taps, wheel } from "./gestures.ts";

/** Feeds wheel events `[milliseconds since the last one, deltaY]` and returns the steps taken. */
function turn(...events: [wait: number, deltaY: number][]): number[] {
  const steps: number[] = [];
  const node = document.createElement("div");
  wheel((by) => steps.push(by))(node);
  let now = 1000;
  for (const [wait, deltaY] of events) {
    now += wait;
    const event = new WheelEvent("wheel", { deltaY, cancelable: true });
    Object.defineProperty(event, "timeStamp", { value: now });
    node.dispatchEvent(event);
  }
  return steps;
}

test("one notch moves one card, in its direction", () => {
  expect(turn([200, 120])).toEqual([1]);
  expect(turn([200, -120], [300, 120])).toEqual([-1, 1]);
});

test("a stroke of notches still moves one", () => {
  expect(turn([200, 120], [30, 120], [30, 120], [40, 120])).toEqual([1]);
});

test("a trackpad glide does not run on, a second swipe during it does", () => {
  // Two seconds from 160 down to 1, as macOS sends it.
  const glide = Array.from({ length: 120 }, (_, index): [number, number] => [
    16,
    Math.max(1, Math.round(160 * 0.96 ** index)),
  ]);
  expect(turn([200, 4], [16, 40], ...glide)).toEqual([1]);
  expect(turn([200, 4], [16, 40], ...glide.slice(0, 60), [16, 60], [16, 90])).toEqual([1, 1]);
});

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("one tap, two taps, and buttons that keep their own", () => {
  const once = vi.fn();
  const twice = vi.fn();
  const card = document.createElement("div");
  card.innerHTML = "<p>text</p><button>Save</button>";
  taps({ once, twice })(card);

  card.querySelector("p")!.click();
  vi.runAllTimers();
  expect([once.mock.calls.length, twice.mock.calls.length]).toEqual([1, 0]);

  card.querySelector("p")!.click();
  card.querySelector("p")!.click();
  vi.runAllTimers();
  expect([once.mock.calls.length, twice.mock.calls.length]).toEqual([1, 1]);

  card.querySelector("button")!.click();
  vi.runAllTimers();
  expect(once).toHaveBeenCalledTimes(1);
});
