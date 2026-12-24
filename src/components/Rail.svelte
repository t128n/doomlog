<script lang="ts">
  import { ArrowBigUp, ArrowUpRight, BookOpen, Bookmark, Check, Forward, MessageCircle, SquareText, Star } from "@lucide/svelte";
  import { count, plural } from "../lib/format.ts";
  import { titleOf, type Item, type Links } from "../lib/item.ts";
  import { library } from "../lib/library.svelte.ts";
  import { panelOf, ui } from "../lib/ui.svelte.ts";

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
  {#if panelOf(item)?.kind === "reader"}
    <button class="open" aria-label="Read" title="Read (R)" onclick={() => (ui.panel = panelOf(item))}>
      <BookOpen size={24} strokeWidth={2.25} />
    </button>
  {:else}
    <a class="open" href={links.open} target="_blank" rel="noreferrer" aria-label="Open" title="Open (O)">
      <ArrowUpRight size={26} strokeWidth={2.25} />
    </a>
  {/if}

  {#if item.kind === "story"}
    <a href={links.source} target="_blank" rel="noreferrer" aria-label={plural(item.points, "point")} title="Hacker News">
      <ArrowBigUp size={32} fill="currentColor" strokeWidth={0} />
      {count(item.points)}
    </a>
    <button
      aria-label={plural(item.comments, "comment")}
      title="Comments (C)"
      onclick={() => (ui.panel = { kind: "thread", story: item })}
    >
      <MessageCircle size={28} fill="currentColor" strokeWidth={0} />
      {count(item.comments)}
    </button>
  {:else}
    <a
      href={links.source}
      target="_blank"
      rel="noreferrer"
      aria-label={item.stars === null ? "Repository" : plural(item.stars, "star")}
      title="Repository"
    >
      <Star size={28} fill="currentColor" strokeWidth={0} />
      {item.stars === null ? "" : count(item.stars)}
    </a>
    {#if item.notes}
      <button
        aria-label="Release notes"
        title="Release notes (C)"
        onclick={() => (ui.panel = { kind: "notes", release: item })}
      >
        <SquareText size={30} fill="currentColor" color="var(--ground)" />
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
    <Bookmark size={28} fill="currentColor" strokeWidth={0} />
  </button>
  <button aria-label={copied ? "Link copied" : "Share"} title="Share" onclick={share}>
    {#if copied}<Check size={28} />{:else}<Forward size={28} fill="currentColor" strokeWidth={1.5} />{/if}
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
