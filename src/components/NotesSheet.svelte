<script lang="ts">
  import { clean } from "../lib/html.ts";
  import { linksOf, titleOf, type Release } from "../lib/item.ts";
  import Sheet from "./Sheet.svelte";

  let { release }: { release: Release } = $props();
</script>

<Sheet title={titleOf(release)} link={{ href: linksOf(release).open, label: "GitHub" }}>
  <div class="prose">{@html clean(release.notes)}</div>
</Sheet>
