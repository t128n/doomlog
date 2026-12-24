<script lang="ts">
  import X from "~icons/ph/x-bold";
  import { onMount, tick, type Snippet } from "svelte";
  import { pull } from "../lib/gestures.ts";
  import { ui } from "../lib/ui.svelte.ts";

  interface Props {
    title: string;
    /** Where the same thing lives on the web. */
    link?: { href: string; label: string };
    children: Snippet;
  }
  let { title, link, children }: Props = $props();

  let dialog: HTMLDialogElement;
  let leaving = $state(false);

  /** The phone's back button closes the sheet instead of leaving the app. */
  onMount(() => {
    dialog.showModal();
    history.pushState({ sheet: true }, "");
    addEventListener("popstate", leave);
    return () => removeEventListener("popstate", leave);
  });

  /** Goes back, which fires `popstate`, which closes the sheet. */
  function close(): void {
    if (history.state?.sheet) history.back();
    else void leave();
  }

  async function leave(): Promise<void> {
    if (leaving) return;
    leaving = true;
    await tick();
    await Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished));
    ui.panel = null;
  }

  function oncancel(event: Event): void {
    event.preventDefault();
    close();
  }
</script>

<!-- A tap outside the panel lands on the dialog itself. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class={{ leaving }}
  aria-label={title}
  {oncancel}
  onclose={close}
  onclick={(event) => event.target === dialog && close()}
>
  <div class="panel">
    <header {@attach pull(() => dialog, close)}>
      <h2>{title}</h2>
      {#if link}<a href={link.href} target="_blank" rel="noreferrer">{link.label}</a>{/if}
      <button aria-label="Close" onclick={close}><X width="24" height="24" /></button>
    </header>
    <!-- svelte-ignore a11y_autofocus -->
    <div class="content" tabindex="-1" autofocus>{@render children()}</div>
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 100%;
    height: min(82dvh, 100dvh - var(--top) - 3.25rem);
    max-height: none;
    margin: auto 0 0;
    padding: 0;
    border: 0;
    border-radius: calc(var(--radius) * 2.6) calc(var(--radius) * 2.6) 0 0;
    background: light-dark(var(--white), oklch(0.205 0 0));
    color: var(--text);
    transition: translate 320ms var(--ease);

    &::backdrop {
      background: oklch(0 0 0 / 45%);
      transition: opacity 320ms var(--ease);
    }

    @starting-style {
      translate: 0 100%;

      &::backdrop {
        opacity: 0;
      }
    }

    &.leaving {
      translate: 0 100% !important;

      &::backdrop {
        opacity: 0;
      }
    }
  }

  .panel {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  header {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 0.5rem 0.5rem 1.25rem;
    border-bottom: 1px solid var(--line);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }

  h2 {
    flex: 1;
    overflow: hidden;
    font-size: 1.0625rem;
    font-weight: 650;
    letter-spacing: -0.015em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a {
    font-size: 0.875rem;
    text-decoration-color: var(--muted);
    text-underline-offset: 0.2em;
    white-space: nowrap;
  }

  button {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
  }

  .content {
    outline: none;
    flex: 1;
    overflow: hidden auto;
    overscroll-behavior: contain;
    padding: 1.25rem 1.25rem calc(var(--bottom) + 1.25rem);
  }

  @media (min-width: 50rem) {
    dialog {
      width: 28rem;
      height: 100dvh;
      margin: 0 0 0 auto;
      border-radius: 0;

      @starting-style {
        translate: 100% 0;
      }

      &.leaving {
        translate: 100% 0 !important;
      }
    }

    header {
      touch-action: auto;
    }
  }
</style>
