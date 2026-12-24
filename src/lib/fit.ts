import type { Attachment } from "svelte/attachments";

/**
 * Scales text until it fills its parent, so a two-word headline becomes a poster and
 * a long one still fits. The parent's width must not depend on the text. A parent that
 * grows with the text is filled in width alone.
 */
export function fit({ from, to }: { from: number; to: number }): Attachment<HTMLElement> {
  return (text) => {
    const frame = text.parentElement!;

    function fits(size: number): boolean {
      text.style.fontSize = `${size}px`;
      return text.scrollWidth <= text.clientWidth && text.offsetHeight <= frame.clientHeight;
    }

    function scale(): void {
      let low = from;
      let high = to;
      // A word wider than the frame at the smallest size may break anywhere.
      text.style.overflowWrap = "normal";
      if (!fits(low)) text.style.overflowWrap = "anywhere";
      while (high - low > 0.5) {
        const middle = (low + high) / 2;
        if (fits(middle)) low = middle;
        else high = middle;
      }
      text.style.fontSize = `${low}px`;
    }

    scale();
    const observer = new ResizeObserver(scale);
    observer.observe(frame);
    document.fonts.addEventListener("loadingdone", scale);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", scale);
    };
  };
}
