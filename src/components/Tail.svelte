<script lang="ts">
  import type { Feed } from "../lib/feed.svelte.ts";
  import { library } from "../lib/library.svelte.ts";
  import { ui } from "../lib/ui.svelte.ts";

  /** The card below the last one: loading, broken, or the end. */
  let { feed }: { feed: Feed } = $props();

  const what = $derived(feed.items.length > 0 ? "more" : "the feed");
</script>

<div class="tail">
  {#if feed.state === "failed"}
    <p>{navigator.onLine ? `Couldn’t load ${what}` : "You’re offline"}</p>
    <button class="button" onclick={() => feed.retry()}>Try again</button>
  {:else if feed.state === "ended"}
    {#if ui.tab === "releases" || feed.items.length === 0}
      <p>{library.following.length === 0 ? "Nothing followed" : "No more releases"}</p>
      <button class="button" onclick={() => (ui.panel = { kind: "library" })}>Follow an account</button>
    {:else}
      <p>Nothing more</p>
    {/if}
  {:else}
    <div class="bar" role="progressbar" aria-label="Loading"></div>
  {/if}
</div>

<style>
  .tail {
    position: relative;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 1rem;
    height: 100%;
    padding: 1.25rem;
    font-size: 1.25rem;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .button {
    font-size: 1rem;
    letter-spacing: 0;
  }

  .bar {
    position: absolute;
    inset: auto 0 var(--bottom);
    height: 3px;
    background: var(--signal);
    animation: wait 1.2s var(--ease) infinite alternate;
  }

  @keyframes wait {
    from {
      transform: translateX(-85%);
    }
    to {
      transform: translateX(85%);
    }
  }
</style>
