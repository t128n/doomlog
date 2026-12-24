<script lang="ts">
  import FileText from "~icons/ph/file-text-fill";
  import MessageCircleQuestion from "~icons/ph/question-fill";
  import Play from "~icons/ph/play-fill";
  import type { Item, StoryKind } from "../lib/item.ts";

  /** The picture of a card: the site's own icon, the owner's avatar, or a glyph for the kind. */
  let { item, kind, source }: { item: Item; kind: StoryKind | "release"; source: string } = $props();

  /** Where sites keep their icon, best first. No icon service is asked. */
  const PLACES = ["/apple-touch-icon.png", "/favicon.svg", "/favicon.ico"];
  /** A smaller icon is shown at its own size. Stretched, it turns to mush. */
  const SHARP = 48;

  const owner = $derived(kind === "release" || kind === "repo" || source.includes("/") ? source.split("/")[0] : null);
  const origin = $derived(item.kind === "story" && item.url ? new URL(item.url).origin : null);
  let place = $state(0);
  let width = $state(0);
  const small = $derived(width > 0 && width < SHARP);
  const src = $derived(
    owner ? `https://github.com/${owner}.png?size=160` : origin && PLACES[place] ? origin + PLACES[place] : null,
  );
</script>

<div class="mark" aria-hidden="true">
  {#if kind === "ask"}
    <MessageCircleQuestion width="36" height="36" />
  {:else if kind === "paper"}
    <FileText width="36" height="36" />
  {:else if kind === "video"}
    <Play width="36" height="36" />
  {:else if src}
    <img
      {src}
      alt=""
      class={{ small }}
      bind:naturalWidth={width}
      onerror={() => (place = owner ? PLACES.length : place + 1)}
    />
  {:else}
    <span>{source[0]}</span>
  {/if}
</div>

<style>
  .mark {
    display: grid;
    place-items: center;
    width: 4.5rem;
    height: 4.5rem;
    margin-bottom: 1rem;
    overflow: hidden;
    border-radius: calc(var(--radius) * 2.2);
    background: var(--fill);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .small {
    width: 1.5rem;
    height: 1.5rem;
  }

  span {
    font-size: 1.875rem;
    font-weight: 700;
    text-transform: uppercase;
  }
</style>
