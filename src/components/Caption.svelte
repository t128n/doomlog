<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import type { Line } from "../lib/item.ts";

  interface Props {
    lines: Line[];
    active: boolean;
    paused: boolean;
  }
  let { lines, active, paused }: Props = $props();

  /** Milliseconds a line stays. */
  const STEP = 5000;
  const TICK = 100;

  let elapsed = $state(0);
  const total = $derived(lines.length * STEP);
  const index = $derived(Math.min(lines.length - 1, Math.floor(elapsed / STEP)));
  const line = $derived(lines[index]);
  const plays = $derived(lines.length > 1 && !prefersReducedMotion.current);

  $effect(() => {
    if (!active) {
      elapsed = 0;
      return;
    }
    if (paused || !plays) return;
    const end = total;
    const timer = setInterval(() => (elapsed = Math.min(elapsed + TICK, end)), TICK);
    return () => clearInterval(timer);
  });
</script>

<!-- One comment or change at a time. The bar shows how far through them the card is. -->
<div class="caption">
  {#if line}
    {#key index}
      <p>{#if line.by}<b>{line.by}</b>{/if}{line.text}</p>
    {/key}
  {/if}
</div>
{#if active && plays}
  <div class="bar" style:scale="{elapsed / total} 1"></div>
{/if}

<style>
  .caption {
    --lines: 5;
    height: calc(var(--lines) * 1lh);
  }

  p {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lines);
    line-clamp: var(--lines);
    overflow-wrap: anywhere;
    animation: arrive 240ms var(--ease);
  }

  b {
    margin-right: 0.3em;
    font-weight: 650;
  }

  .bar {
    position: absolute;
    inset: auto 0 var(--bottom);
    height: 3px;
    background: var(--signal);
    transform-origin: left;
    transition: scale 100ms linear;
  }

  @keyframes arrive {
    from {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }

  @media (max-height: 37.5rem) {
    .caption {
      --lines: 3;
    }
  }
</style>
