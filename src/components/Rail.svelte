<script lang="ts">
  import ArrowBigUp from "~icons/ph/arrow-fat-up-fill";
  import ArrowUpRight from "~icons/ph/arrow-up-right-bold";
  import Bookmark from "~icons/ph/bookmark-simple-fill";
  import Check from "~icons/ph/check-bold";
  import Forward from "~icons/ph/share-fat-fill";
  import MessageCircle from "~icons/ph/chat-circle-fill";
  import SquareText from "~icons/ph/article-fill";
  import Star from "~icons/ph/star-fill";
  import { count, plural } from "../lib/format.ts";
  import { titleOf, type Item, type Links } from "../lib/item.ts";
  import { library } from "../lib/library.svelte.ts";
  import { ui } from "../lib/ui.svelte.ts";

  let { item, links }: { item: Item; links: Links } = $props();

  const saved = $derived(library.isSaved(item.id));
  let copied = $state(false);

  async function share(): Promise<void> {
    if (navigator.share) {
      // Rejects when the reader closes the share sheet.
      await navigator.share({ title: titleOf(item), url: links.open }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(links.open);
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }
</script>

<div class="rail">
  <a class="open" href={links.open} target="_blank" rel="noreferrer" aria-label="Open" title="Open (O)">
    <ArrowUpRight width="26" height="26" />
  </a>

  {#if item.kind === "story"}
    <a href={links.source} target="_blank" rel="noreferrer" aria-label={plural(item.points, "point")} title="Hacker News">
      <ArrowBigUp width="32" height="32" />
      {count(item.points)}
    </a>
    <button
      aria-label={plural(item.comments, "comment")}
      title="Comments (C)"
      onclick={() => (ui.panel = { kind: "thread", story: item })}
    >
      <MessageCircle width="28" height="28" />
      {count(item.comments)}
    </button>
  {:else if item.kind === "paper"}
    <a href={links.source} target="_blank" rel="noreferrer" aria-label={plural(item.points, "upvote")} title="Hugging Face">
      <ArrowBigUp width="32" height="32" />
      {count(item.points)}
    </a>
    <button aria-label="Abstract" title="Abstract (C)" onclick={() => (ui.panel = { kind: "abstract", paper: item })}>
      <SquareText width="30" height="30" />
    </button>
  {:else}
    <a
      href={links.source}
      target="_blank"
      rel="noreferrer"
      aria-label={item.stars === null ? "Repository" : plural(item.stars, "star")}
      title="Repository"
    >
      <Star width="28" height="28" />
      {item.stars === null ? "" : count(item.stars)}
    </a>
    {#if item.notes}
      <button
        aria-label="Release notes"
        title="Release notes (C)"
        onclick={() => (ui.panel = { kind: "notes", release: item })}
      >
        <SquareText width="30" height="30" />
      </button>
    {/if}
  {/if}

  <button
    class={{ saved }}
    aria-label="Save"
    aria-pressed={saved}
    title="Save (S)"
    onclick={() => (saved ? library.unsave(item.id) : library.save(item))}
  >
    <Bookmark width="28" height="28" />
  </button>
  <button aria-label={copied ? "Link copied" : "Share"} title="Share" onclick={share}>
    {#if copied}<Check width="28" height="28" />{:else}<Forward width="28" height="28" />{/if}
  </button>
</div>

<style>
  .rail {
    align-self: end;
    display: grid;
    gap: 0.25rem;
    justify-items: center;
  }

  a,
  button {
    display: grid;
    place-items: center;
    align-content: center;
    min-width: 3rem;
    min-height: 3.25rem;
    font-size: 0.8125rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.125rem;
    text-decoration: none;
  }

  .open {
    width: 3rem;
    height: 3rem;
    min-height: 0;
    margin-bottom: 0.5rem;
    border-radius: 50%;
    background: var(--text);
    color: var(--ground);
  }

  .saved {
    color: var(--signal);
  }
</style>
