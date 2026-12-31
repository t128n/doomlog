<script lang="ts">
  import Bookmark from "~icons/ph/bookmark-simple-fill";
  import CaretUp from "~icons/ph/caret-up-bold";
  import { ago } from "../lib/format.ts";
  import { doubleTap } from "../lib/gestures.ts";
  import { cut, plain, points } from "../lib/html.ts";
  import { bylineOf, linksOf, shapeOf, type Item } from "../lib/item.ts";
  import { library } from "../lib/library.svelte.ts";
  import { ui } from "../lib/ui.svelte.ts";
  import Mark from "./Mark.svelte";
  import Rail from "./Rail.svelte";
  import Version from "./Version.svelte";

  let { item }: { item: Item } = $props();

  const links = $derived(linksOf(item));
  const face = $derived.by(() => {
    if (item.kind === "story") return shapeOf(item);
    if (item.kind === "paper") return { kind: item.kind, label: "Paper", title: item.title, source: bylineOf(item) };
    return { kind: item.kind, label: "", title: "", source: item.repo };
  });
  /** A text post's own words, what a release changed, or how an abstract starts. */
  const summary = $derived.by(() => {
    if (item.kind === "story") return item.text ? plain(item.text, 280) : "";
    if (item.kind === "paper") return cut(item.abstract, 280);
    return points(item.notes).slice(0, 3).join(" · ");
  });
  let bursts = $state.raw<{ id: number; x: number; y: number }[]>([]);

  const touch = doubleTap((point) => {
    library.save(item);
    bursts = [...bursts, { id: performance.now(), ...point }];
    navigator.vibrate?.(12);
  });
</script>

<div class={["card", item.kind]} {@attach touch}>
  <div class="layout">
    <div class="main">
      <Mark {item} kind={face.kind} source={face.source} />
      <p class="from">
        {#if face.label}<b>{face.label}</b>{/if}
        <span class="origin">{face.source}</span>
        <time datetime={new Date(item.at).toISOString()}>{ago(item.at)}</time>
      </p>
      {#if item.kind === "release"}
        <Version release={item} />
      {:else}
        <h2>{face.title}</h2>
      {/if}
      {#if summary}<p class="summary">{summary}</p>{/if}
    </div>
    <Rail {item} {links} />
  </div>

  {#if !ui.hasFlicked}
    <p class="hint"><CaretUp width="20" height="20" />Swipe up</p>
  {/if}

  {#each bursts as { id, x, y } (id)}
    <span
      class="burst"
      style:left="{x}px"
      style:top="{y}px"
      onanimationend={() => (bursts = bursts.filter((burst) => burst.id !== id))}
    >
      <Bookmark width="96" height="96" />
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

  /* Stories and papers are light and releases dark, so the two are told apart while they move. */
  .release {
    color-scheme: dark;
    --ground: var(--release-ground);
  }

  /* Source, then the headline, then at most a few quiet lines. Nothing else competes. */
  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 3rem;
    column-gap: 1.25rem;
    max-width: 40rem;
    height: 100%;
    margin-inline: auto;
    padding: calc(var(--top) + 5.5rem) var(--side) calc(var(--bottom) + 1.25rem);
  }

  .main {
    align-self: center;
    min-width: 0;
  }

  .from {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.625rem;
    color: var(--muted);
    font-size: 0.9375rem;
    line-height: 1.5rem;
  }

  b {
    color: var(--text);
    font-weight: 600;
    white-space: nowrap;
  }

  .origin {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  time {
    font-variant-numeric: tabular-nums;
  }

  h2,
  .summary {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    overflow-wrap: anywhere;
  }

  h2 {
    -webkit-line-clamp: 7;
    line-clamp: 7;
    font-size: clamp(1.625rem, 1.25rem + 1.6vw, 2.5rem);
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }

  .summary {
    -webkit-line-clamp: 4;
    line-clamp: 4;
    margin-top: 0.875rem;
    color: var(--muted);
  }

  .hint {
    position: absolute;
    inset: auto 0 calc(var(--bottom) + 1.25rem);
    display: grid;
    justify-items: center;
    color: var(--muted);
    font-size: 0.875rem;
    pointer-events: none;
    animation: nudge 1.6s var(--ease) infinite alternate;
  }

  @keyframes nudge {
    to {
      translate: 0 -0.375rem;
    }
  }

  .burst {
    position: absolute;
    color: var(--signal);
    pointer-events: none;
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
