<script lang="ts">
  import { Bookmark, Play } from "@lucide/svelte";
  import { fit } from "../lib/fit.ts";
  import { ago, unbroken } from "../lib/format.ts";
  import { taps } from "../lib/gestures.ts";
  import { threadOf } from "../lib/hn.ts";
  import { plain, preview } from "../lib/html.ts";
  import { hostOf, linksOf, type Item } from "../lib/item.ts";
  import { library } from "../lib/library.svelte.ts";
  import { ui } from "../lib/ui.svelte.ts";
  import Avatar from "./Avatar.svelte";
  import Rail from "./Rail.svelte";
  import Roll from "./Roll.svelte";
  import Version from "./Version.svelte";

  interface Props {
    item: Item;
    active: boolean;
  }
  let { item, active }: Props = $props();

  /** Comments that play on the card. The rest wait in the sheet. */
  const PLAYED = 10;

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
    {#if item.kind === "story"}
      <p class="from">
        <span class="origin">{hostOf(links.open)}</span>
        <time datetime={new Date(item.at).toISOString()}>{ago(item.at)}</time>
      </p>
      <div class="frame">
        <h2 {@attach fit({ from: 26, to: 220 })}>{unbroken(item.title)}</h2>
      </div>
      <Roll {active} {paused}>
        {#if item.text}
          <p><b>{item.author}</b> {plain(item.text, 1200)}</p>
        {/if}
        {#await threadOf(item.number) then thread}
          {#each thread.slice(0, PLAYED) as comment (comment.id)}
            <p><b>{comment.author}</b> {plain(comment.html, 600)}</p>
          {/each}
        {/await}
      </Roll>
    {:else}
      <p class="from">
        <Avatar name={item.repo} />
        <span class="origin">{item.repo}</span>
        <time datetime={new Date(item.at).toISOString()}>{ago(item.at)}</time>
      </p>
      <Version release={item} />
      <Roll {active} {paused}>
        <div class="prose">{@html preview(item.notes)}</div>
      </Roll>
    {/if}
    <Rail {item} {links} />
  </div>

  {#if paused}
    <span class="paused"><Play size={28} fill="currentColor" strokeWidth={0} /></span>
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

  .layout {
    display: grid;
    grid-template: auto minmax(0, 1fr) minmax(0, 46dvh) / minmax(0, 1fr) 3rem;
    column-gap: 1.25rem;
    height: 100%;
    padding: calc(var(--top) + 4rem) var(--side) calc(var(--bottom) + 1.25rem);
  }

  .release .layout {
    grid-template-rows: auto auto minmax(0, 1fr);
  }

  .from {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding-bottom: 0.75rem;
    font-weight: 500;
    line-height: 1.5rem;
  }

  .origin {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  time {
    margin-left: auto;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .frame {
    grid-column: 1 / -1;
    margin-bottom: 1.5rem;
    contain: size layout;
  }

  h2 {
    margin-right: 0.045em;
    font-weight: 700;
    line-height: 0.96;
    letter-spacing: -0.045em;
    text-wrap: balance;
  }

  .paused,
  .burst {
    position: absolute;
    pointer-events: none;
  }

  /* Sits where the text fades out, so it covers no text. */
  .paused {
    bottom: calc(var(--bottom) + 0.625rem);
    left: calc(var(--side) - 0.375rem);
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

  /* Wide screens put the headline on the left and the comments on the right. */
  @media (min-aspect-ratio: 1) {
    .layout,
    .release .layout {
      grid-template: auto auto minmax(0, 1fr) / minmax(0, 7fr) minmax(0, 5fr) 3rem;
      column-gap: 2.5rem;
      padding-bottom: calc(var(--bottom) + 2rem);
    }

    .from {
      grid-column: 1;
    }

    .frame {
      grid-area: 2 / 1 / -1;
    }
  }
</style>
