<script lang="ts">
  import { plural } from "../lib/format.ts";
  import { threadOf } from "../lib/hn.ts";
  import { clean } from "../lib/html.ts";
  import { linksOf, type Story } from "../lib/item.ts";
  import Comment from "./Comment.svelte";
  import Sheet from "./Sheet.svelte";

  let { story }: { story: Story } = $props();

  const PAGE = 20;
  let shown = $state(PAGE);
  let thread = $derived(threadOf(story.number));

  /** Adds comments as the end of the list comes near. */
  function more(end: HTMLElement) {
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && (shown += PAGE), {
      rootMargin: "800px",
    });
    observer.observe(end);
    return () => observer.disconnect();
  }
</script>

<Sheet title={plural(story.comments, "comment")} link={{ href: linksOf(story).source, label: "Hacker News" }}>
  <div class="thread">
    {#if story.text}
      <div class="prose">{@html clean(story.text)}</div>
    {/if}
    {#await thread}
      <p class="note">Loading</p>
    {:then comments}
      {#each comments.slice(0, shown) as comment (comment.id)}
        <Comment {comment} />
      {:else}
        <p class="note">No comments</p>
      {/each}
      {#if shown < comments.length}
        {#key shown}<div {@attach more}></div>{/key}
      {/if}
    {:catch}
      <p class="note">Couldn’t load the comments</p>
      <button class="button" onclick={() => (thread = threadOf(story.number))}>Try again</button>
    {/await}
  </div>
</Sheet>

<style>
  .thread {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
  }

  .button {
    justify-self: start;
  }

  .note {
    color: var(--muted);
  }
</style>
