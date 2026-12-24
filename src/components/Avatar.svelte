<script lang="ts">
  /** `owner` or `owner/name` */
  let { name }: { name: string } = $props();

  let missing = $state(false);
  const owner = $derived(name.split("/")[0]);
</script>

{#if !missing}
  <img
    src="https://github.com/{owner}.png?size=80"
    alt=""
    width="24"
    height="24"
    loading="lazy"
    onerror={() => (missing = true)}
  />
{/if}

<style>
  img {
    border-radius: var(--radius);
  }
</style>
