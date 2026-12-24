<script lang="ts">
  import { Bookmark, Play } from "@lucide/svelte";
  import { fit } from "../lib/fit.ts";
  import { ago, unbroken } from "../lib/format.ts";
  import { taps } from "../lib/gestures.ts";
  import { threadOf, type Comment } from "../lib/hn.ts";
  import { plain, points } from "../lib/html.ts";
  import { hostOf, linksOf, type Item, type Line } from "../lib/item.ts";
  import { library } from "../lib/library.svelte.ts";
  import { ui } from "../lib/ui.svelte.ts";
  import Avatar from "./Avatar.svelte";
  import Caption from "./Caption.svelte";
  import Rail from "./Rail.svelte";
  import Version from "./Version.svelte";

  interface Props {
    item: Item;
    active: boolean;
  }
  let { item, active }: Props = $props();

  /** Comments that play on the card. The rest wait in the sheet. */
  const PLAYED = 10;

  function toLine(comment: Comment): Line {
    return { by: comment.author, text: plain(comment.html, 320) };
  }

  /** What the author of a text post wrote. */
  const own = $derived<Line[]>(
    item.kind === "story" && item.text ? [{ by: item.author, text: plain(item.text, 320) }] : [],
  );

  const links = $derived(linksOf(item));
  const paused = $derived(active && ui.paused);
  let bursts = $state.raw<{ id: number; x: number; y: number }[]>([]);

  const touch = taps({
    once: () => (ui.paused = !ui.paused),
    twice: (point) => {
      library.save(item);
      bursts = [...bursts, { id: performance.now(), ...point }];
      navigator.vibrate?.(12);
    },
  });
</script>

<div class={["card", item.kind]} {@attach touch}>
  <div class="layout">
    <div class="poster">
      {#if item.kind === "story"}
        <div class="frame">
          <h2 {@attach fit({ from: 26, to: 220 })}>{unbroken(item.title)}</h2>
        </div>
      {:else}
        <Version release={item} />
      {/if}
    </div>

    <div class="about">
      <p class="from">
        {#if item.kind === "release"}<Avatar name={item.repo} />{/if}
        <span class="origin">{item.kind === "story" ? hostOf(links.open) : item.repo}</span>
        <time datetime={new Date(item.at).toISOString()}>{ago(item.at)}</time>
      </p>
      {#if item.kind === "story"}
        {#await threadOf(item.number)}
          <Caption lines={own} {active} {paused} />
        {:then thread}
          <Caption lines={[...own, ...thread.slice(0, PLAYED).map(toLine)]} {active} {paused} />
        {:catch}
          <Caption lines={own} {active} {paused} />
        {/await}
      {:else}
        <Caption lines={points(item.notes).map((text) => ({ by: null, text }))} {active} {paused} />
      {/if}
    </div>

    <Rail {item} {links} />
  </div>

  {#if paused}
    <span class="paused"><Play size={72} fill="currentColor" strokeWidth={0} /></span>
  {/if}
  {#each bursts as { id, x, y } (id)}
    <span
      class="burst"
      style:left="{x}px"
      style:top="{y}px"
      onanimationend={() => (bursts = bursts.filter((burst) => burst.id !== id))}
    >
      <Bookmark size={96} fill="currentColor" strokeWidth={0} />
    </span>
  {/each}
</div>

<style>
  .card {
    position: relative;
    height: 100%;
    background: var(--ground);
    color: var(--text);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  /* Stories are light and releases dark, so the two are told apart while they move. */
  .release {
    color-scheme: dark;
    --ground: var(--release-ground);
  }

  /* The headline fills the screen. Who, when and one comment sit bottom left, beside the rail. */
  .layout {
    display: grid;
    grid-template: minmax(0, 1fr) auto / minmax(0, 1fr) 3rem;
    column-gap: 1.25rem;
    max-width: 40rem;
    height: 100%;
    margin-inline: auto;
    padding: calc(var(--top) + 4rem) var(--side) calc(var(--bottom) + 1.25rem);
  }

  /* A story's frame stretches, so its headline can grow into it. A version centres itself. */
  .poster {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    min-height: 0;
    padding-bottom: 1.5rem;
  }

  .frame {
    align-self: stretch;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    contain: size layout;
  }

  h2 {
    margin-right: 0.045em;
    font-weight: 700;
    line-height: 0.96;
    letter-spacing: -0.045em;
    text-wrap: balance;
  }

  .about {
    align-self: end;
  }

  .from {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-bottom: 0.375rem;
    font-weight: 650;
    line-height: 1.5rem;
  }

  .origin {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  time {
    color: var(--muted);
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  /* A phone on its side has no room to stack: headline left, the rest right. */
  @media (min-aspect-ratio: 1) and (max-height: 37.5rem) {
    .layout {
      grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1fr) 3rem;
      max-width: none;
    }

    .poster {
      grid-column: 1;
      padding-bottom: 0;
    }
  }

  .paused,
  .burst {
    position: absolute;
    pointer-events: none;
  }

  .paused {
    inset: 0;
    display: grid;
    place-items: center;
    opacity: 0.4;
  }

  .burst {
    color: var(--signal);
    translate: -50% -50%;
    animation: burst 700ms var(--ease) both;
  }

  @keyframes burst {
    0% {
      opacity: 0;
      scale: 0.4;
    }
    25% {
      opacity: 1;
      scale: 1.1;
    }
    60% {
      opacity: 1;
      scale: 1;
    }
    100% {
      opacity: 0;
      translate: -50% -120%;
    }
  }
</style>
