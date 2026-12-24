<script lang="ts">
  import { untrack } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import type { Feed } from "../lib/feed.svelte.ts";
  import { wheel } from "../lib/gestures.ts";
  import { titleOf } from "../lib/item.ts";
  import { write } from "../lib/storage.ts";
  import { ui } from "../lib/ui.svelte.ts";
  import Card from "./Card.svelte";
  import Tail from "./Tail.svelte";

  interface Props {
    feed: Feed;
    active: boolean;
  }
  let { feed, active }: Props = $props();

  /** Half the height of the tab bar. */
  const BAR = 26;

  let scroller: HTMLElement;

  export function step(by: number): void {
    scroller.scrollTo({
      top: (feed.index + by) * scroller.clientHeight,
      behavior: prefersReducedMotion.current ? "instant" : "smooth",
    });
  }

  function onscroll(): void {
    feed.top = Math.floor((scroller.scrollTop + BAR) / scroller.clientHeight);
    const index = Math.round(scroller.scrollTop / scroller.clientHeight);
    if (index === feed.index) return;
    feed.moveTo(index);
    if (ui.hasFlicked) return;
    ui.hasFlicked = true;
    write("flicked", true);
  }

  /** Keeps the card in place when the screen turns. */
  function holdPosition(node: HTMLElement) {
    const observer = new ResizeObserver(() => {
      node.scrollTop = feed.index * node.clientHeight;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }

  $effect(() => {
    if (active) untrack(() => feed.wake());
  });
</script>

<div
  class="feed"
  role="feed"
  aria-busy={feed.state === "loading"}
  bind:this={scroller}
  {onscroll}
  {@attach holdPosition}
  {@attach wheel(step)}
>
  {#each feed.items as item, index (item.id)}
    <article aria-label={titleOf(item)} aria-posinset={index + 1} aria-setsize={-1} inert={index !== feed.index}>
      {#if Math.abs(index - feed.index) <= 1}
        <Card {item} />
      {/if}
    </article>
  {/each}
  <!-- A scroller stays snapped to its element. Without a new tail per page it would follow the tail. -->
  {#key feed.items}
    <article><Tail {feed} /></article>
  {/key}
</div>

<style>
  .feed {
    height: 100%;
    overflow: hidden auto;
    overflow-anchor: none;
    overscroll-behavior-y: contain;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
  }

  article {
    height: 100%;
    scroll-snap-align: start;
    scroll-snap-stop: always;
  }
</style>
