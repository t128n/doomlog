<script lang="ts">
  import { tick } from "svelte";
  import { ago, plural } from "../lib/format.ts";
  import type { Comment as CommentData } from "../lib/hn.ts";
  import { clean } from "../lib/html.ts";
  import Comment from "./Comment.svelte";

  interface Props {
    comment: CommentData;
    /** Replies are folded at the top level. One tap then shows the whole exchange. */
    depth?: number;
  }
  let { comment, depth = 0 }: Props = $props();

  /** Deeper replies stop moving right, or a phone runs out of width. */
  const INDENTED = 5;

  let article: HTMLElement;
  let unfolded = $state(false);

  async function fold(): Promise<void> {
    unfolded = false;
    await tick();
    article.scrollIntoView({ block: "nearest" });
  }
</script>

<article bind:this={article}>
  <p class="by">
    <b>{comment.author}</b>
    <time datetime={new Date(comment.at).toISOString()}>{ago(comment.at)}</time>
  </p>
  <div class="prose">{@html clean(comment.html)}</div>
  {#if depth > 0 || unfolded}
    {#if comment.size > 0}
      <div class={["replies", { indented: depth < INDENTED }]}>
        {#each comment.replies as reply (reply.id)}
          <Comment comment={reply} depth={depth + 1} />
        {/each}
      </div>
    {/if}
    {#if unfolded}<button onclick={fold}>Hide replies</button>{/if}
  {:else if comment.size > 0}
    <button onclick={() => (unfolded = true)}>{plural(comment.size, "reply", "replies")}</button>
  {/if}
</article>

<style>
  article {
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .by {
    margin-bottom: 0.25rem;
  }

  b {
    font-weight: 650;
  }

  time {
    margin-left: 0.375rem;
    color: var(--muted);
  }

  button {
    min-height: 2.75rem;
    color: var(--muted);
    font-size: 0.875rem;
    font-weight: 500;
  }

  .replies {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    margin-top: 1rem;
  }

  .indented {
    padding-left: 0.875rem;
    border-left: 1px solid var(--line);
  }
</style>
