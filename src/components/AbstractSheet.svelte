<script lang="ts">
  import { linksOf, type Paper } from "../lib/item.ts";
  import Sheet from "./Sheet.svelte";

  let { paper }: { paper: Paper } = $props();
</script>

<Sheet title="Abstract" link={{ href: linksOf(paper).open, label: "arXiv" }}>
  <div class="prose">
    <h3>{paper.title}</h3>
    <p class="authors">{paper.authors.join(", ")}</p>
    <p>{paper.abstract}</p>
  </div>
</Sheet>

<style>
  .authors {
    color: var(--muted);
  }
</style>
