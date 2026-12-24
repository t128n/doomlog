<script lang="ts">
  import { clean } from "../lib/html.ts";
  import { hostOf, type Story } from "../lib/item.ts";
  import { articleOf } from "../lib/reader.ts";
  import Sheet from "./Sheet.svelte";

  let { story }: { story: Story & { url: string } } = $props();
</script>

<Sheet title={hostOf(story.url)} link={{ href: story.url, label: "Original" }}>
  <article>
    <h1>{story.title}</h1>
    {#await articleOf(story.url)}
      <p class="note">Loading</p>
    {:then html}
      <div class="prose">{@html clean(html)}</div>
    {:catch}
      <p class="note">No reader view for this page</p>
      <a class="button" href={story.url} target="_blank" rel="noreferrer">Open original</a>
    {/await}
  </article>
</Sheet>

<style>
  article {
    max-width: 40rem;
    margin-inline: auto;
    font-size: 1.0625rem;
    line-height: 1.6;
  }

  h1 {
    margin-bottom: 1rem;
    font-size: 1.5rem;
    line-height: 1.2;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }

  .note {
    margin-bottom: 1rem;
    color: var(--muted);
  }
</style>
