import type { Attachment } from "svelte/attachments";

const DOUBLE = 260;

export interface Taps {
  once: () => void;
  twice: (point: { x: number; y: number }) => void;
}

/** Tells one tap from two. Links and buttons keep their own clicks. */
export function taps({ once, twice }: Taps): Attachment<HTMLElement> {
  return (node) => {
    let waiting: ReturnType<typeof setTimeout> | null = null;

    function onclick(event: MouseEvent): void {
      if (event.target instanceof Element && event.target.closest("a, button")) return;
      if (waiting) {
        clearTimeout(waiting);
        waiting = null;
        const { left, top } = node.getBoundingClientRect();
        twice({ x: event.clientX - left, y: event.clientY - top });
        return;
      }
      waiting = setTimeout(() => {
        waiting = null;
        once();
      }, DOUBLE);
    }

    node.addEventListener("click", onclick);
    return () => {
      node.removeEventListener("click", onclick);
      if (waiting) clearTimeout(waiting);
    };
  };
}

/** Milliseconds without a wheel event that end a stroke. */
const PAUSE = 100;
/** Milliseconds in which a stroke may still speed up. */
const START = 300;

/**
 * Moves one card per stroke of the wheel. One notch is too short to reach the next snap
 * point, and a trackpad keeps sending events long after the swipe.
 */
export function wheel(step: (by: number) => void): Attachment<HTMLElement> {
  return (node) => {
    let last = 0;
    let steppedAt = 0;
    /** Slowest since the start. A trackpad glide only slows down, so more speed is a new swipe. */
    let slowest = 0;

    function onwheel(event: WheelEvent): void {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = event.timeStamp;
      const speed = Math.abs(event.deltaY);
      const isStarting = now - steppedAt < START;
      const isNewStroke = now - last > PAUSE;
      const isNewSwipe = !isStarting && speed > 20 && speed > 1.5 * slowest;
      last = now;
      slowest = isStarting ? speed : Math.min(slowest, speed);
      if (!isNewStroke && !isNewSwipe) return;
      steppedAt = now;
      slowest = speed;
      step(Math.sign(event.deltaY));
    }

    node.addEventListener("wheel", onwheel, { passive: false });
    return () => node.removeEventListener("wheel", onwheel);
  };
}

/** Drags a sheet by its handle. Dismisses it past a third of its height, or on a flick. */
export function pull(sheet: () => HTMLElement, dismiss: () => void): Attachment<HTMLElement> {
  return (handle) => {
    let start = 0;
    let startedAt = 0;

    function onpointerdown(event: PointerEvent): void {
      if (event.target instanceof Element && event.target.closest("a, button")) return;
      start = event.clientY;
      startedAt = event.timeStamp;
      handle.setPointerCapture(event.pointerId);
    }

    function onpointermove(event: PointerEvent): void {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const { style } = sheet();
      style.transition = "none";
      style.translate = `0 ${Math.max(0, event.clientY - start)}px`;
    }

    function onpointerup(event: PointerEvent): void {
      const node = sheet();
      const distance = event.clientY - start;
      const speed = distance / (event.timeStamp - startedAt);
      node.style.transition = "";
      if (distance > node.offsetHeight / 3 || speed > 0.6) dismiss();
      else node.style.translate = "";
    }

    handle.addEventListener("pointerdown", onpointerdown);
    handle.addEventListener("pointermove", onpointermove);
    handle.addEventListener("pointerup", onpointerup);
    handle.addEventListener("pointercancel", onpointerup);
    return () => {
      handle.removeEventListener("pointerdown", onpointerdown);
      handle.removeEventListener("pointermove", onpointermove);
      handle.removeEventListener("pointerup", onpointerup);
      handle.removeEventListener("pointercancel", onpointerup);
    };
  };
}
