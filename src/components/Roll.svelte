<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    active: boolean;
    paused: boolean;
    children: Snippet;
  }
  let { active, paused, children }: Props = $props();

  /** Pixels a second, which is about 250 words a minute. */
  const SPEED = 15;

  let distance = $state(0);

  function measure(text: HTMLElement) {
    const frame = text.parentElement!;
    const observer = new ResizeObserver(() => {
      distance = Math.max(0, text.offsetHeight - frame.clientHeight);
    });
    observer.observe(text);
    observer.observe(frame);
    return () => observer.disconnect();
  }
</script>

<!-- Scrolls long text by itself. The bar shows how far along it is. -->
<div class="frame">
  <div
    class={["text", { rolling: active && distance > 0, paused }]}
    style:--distance="{distance}px"
    style:--time="{distance / SPEED}s"
    inert
    {@attach measure}
  >
    {@render children()}
  </div>
</div>
{#if active && distance > 0}
  <div class={["bar", { paused }]} style:--time="{distance / SPEED}s"></div>
{/if}

<style>
  .frame {
    font-size: clamp(1rem, 0.75rem + 0.45vw, 1.25rem);
    overflow: hidden;
    mask-image: linear-gradient(transparent, #000 0.75rem calc(100% - 3rem), transparent);
  }

  .text {
    padding-block: 0.75rem 1.5rem;
    white-space: pre-line;

    :global(> p + p) {
      margin-top: 1.125rem;
    }

    :global(b) {
      font-weight: 650;
    }

    :global(.prose) {
      white-space: normal;
    }
  }

  .rolling {
    animation: roll var(--time) linear 2.5s both;
  }

  .bar {
    position: absolute;
    inset: auto 0 var(--bottom);
    height: 3px;
    background: var(--signal);
    transform-origin: left;
    animation: fill var(--time) linear 2.5s both;
  }

  .paused {
    animation-play-state: paused;
  }

  @keyframes roll {
    to {
      transform: translateY(calc(-1 * var(--distance)));
    }
  }

  @keyframes fill {
    from {
      transform: scaleX(0);
    }
  }

  @media (min-aspect-ratio: 1) {
    .frame {
      grid-area: 1 / 2 / -1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rolling {
      animation: none;
    }

    .bar {
      display: none;
    }
  }
</style>
