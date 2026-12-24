<script lang="ts">
  import { fit } from "../lib/fit.ts";
  import type { Release } from "../lib/item.ts";
  import { headingOf, readTag, splitAtChange } from "../lib/version.ts";

  let { release }: { release: Release } = $props();

  const tag = $derived(readTag(release.tag));
  const before = $derived(release.previous ? readTag(release.previous).version : null);
  const parts = $derived(tag.version ? splitAtChange(tag.version, before) : ["", release.tag]);
  const heading = $derived(headingOf(release));
</script>

<div class="release">
  <div>
    <h2 {@attach fit({ from: 20, to: 240 })}><span>{parts[0]}</span>{parts[1]}</h2>
  </div>
  {#if heading}<p>{heading}</p>{/if}
</div>

<style>
  .release {
    grid-column: 1 / -1;
    margin-bottom: 1rem;
  }

  @media (min-aspect-ratio: 1) {
    .release {
      grid-column: 1;
    }
  }

  /* Lines up the edges of the digits with the text below. Large type has visible side bearings. */
  h2 {
    margin-inline: -0.045em 0.055em;
    font-weight: 700;
    line-height: 0.96;
    letter-spacing: -0.055em;
    white-space: nowrap;
  }

  span {
    color: var(--kept);
  }

  p {
    margin-top: 0.75rem;
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
</style>
