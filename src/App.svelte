<script lang="ts">
  import UserRound from "~icons/ph/user-bold";
  import { onMount, tick } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { MediaQuery } from "svelte/reactivity";
  import AbstractSheet from "./components/AbstractSheet.svelte";
  import FeedView from "./components/FeedView.svelte";
  import LibrarySheet from "./components/LibrarySheet.svelte";
  import NotesSheet from "./components/NotesSheet.svelte";
  import ThreadSheet from "./components/ThreadSheet.svelte";
  import { feeds, refresh, sortBy } from "./lib/feeds.svelte.ts";
  import { SORTS } from "./lib/hn.ts";
  import { linksOf } from "./lib/item.ts";
  import { library } from "./lib/library.svelte.ts";
  import { TABS, tabInAddress, ui, type Tab } from "./lib/ui.svelte.ts";

  /** Coming back after this long starts a fresh feed. */
  const STALE = 30 * 60_000;

  let pager: HTMLElement;
  const views: Partial<Record<Tab, FeedView>> = {};
  let hiddenAt = 0;

  const dark = new MediaQuery("(prefers-color-scheme: dark)");
  const feed = $derived(feeds[ui.tab]);
  const item = $derived(feed.items[feed.index]);
  const overRelease = $derived(feed.items[feed.top]?.kind === "release");
  /** The colour of the phone's status bar. The values match the card grounds in app.css. */
  const ground = $derived(
    overRelease
      ? dark.current ? "#262626" : "#0a0a0a"
      : dark.current ? "#0a0a0a" : "#ffffff",
  );

  function show(tab: Tab, behavior?: ScrollBehavior): void {
    const at = TABS.findIndex((entry) => entry.id === tab);
    behavior ??= prefersReducedMotion.current ? "instant" : "smooth";
    pager.scrollTo({ left: at * pager.clientWidth, behavior });
  }

  /** Tapping the tab you are on asks for something new. */
  function choose(tab: Tab): void {
    if (tab !== ui.tab) return show(tab);
    feed.leave();
    refresh(tab);
  }

  function onscroll(): void {
    const tab = TABS[Math.round(pager.scrollLeft / pager.clientWidth)]?.id;
    if (!tab || tab === ui.tab) return;
    feed.leave();
    ui.tab = tab;
    history.replaceState(null, "", `#${tab}`);
  }

  function onvisibilitychange(): void {
    if (document.hidden) hiddenAt = Date.now();
    else if (!ui.panel && Date.now() - hiddenAt > STALE) refresh("all", "news", "releases", "papers");
  }

  function openPanel(): void {
    if (item?.kind === "story") ui.panel = { kind: "thread", story: item };
    if (item?.kind === "release" && item.notes) ui.panel = { kind: "notes", release: item };
    if (item?.kind === "paper") ui.panel = { kind: "abstract", paper: item };
  }

  function toggleSaved(): void {
    if (!item) return;
    if (library.isSaved(item.id)) library.unsave(item.id);
    else library.save(item);
  }

  const next = () => views[ui.tab]?.step(1);
  const previous = () => views[ui.tab]?.step(-1);
  const turn = (by: number) => {
    const tab = TABS[TABS.findIndex((entry) => entry.id === ui.tab) + by];
    if (tab) show(tab.id);
  };
  const keys: Record<string, () => void> = {
    j: next,
    ArrowDown: next,
    PageDown: next,
    " ": next,
    k: previous,
    ArrowUp: previous,
    PageUp: previous,
    ArrowRight: () => turn(1),
    ArrowLeft: () => turn(-1),
    o: () => item && open(linksOf(item).open, "_blank", "noreferrer"),
    c: openPanel,
    s: toggleSaved,
  };

  function onkeydown(event: KeyboardEvent): void {
    if (ui.panel || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === " " && event.target instanceof Element && event.target.closest("a, button")) return;
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  onMount(async () => {
    await tick();
    show(ui.tab, "instant");
  });
</script>

<svelte:head><meta name="theme-color" content={ground} /></svelte:head>
<svelte:window {onkeydown} onresize={() => show(ui.tab, "instant")} onhashchange={() => show(tabInAddress())} />
<svelte:document {onvisibilitychange} />

<header class={{ overRelease }}>
  <h1 class="sr-only">{__APP__.name}</h1>
  <nav>
    {#each TABS as tab (tab.id)}
      <button
        aria-label={tab.label}
        aria-current={ui.tab === tab.id ? "page" : undefined}
        onclick={() => choose(tab.id)}
      >
        <span class="long">{tab.label}</span>
        <span class="short">{tab.short}</span>
      </button>
    {/each}
  </nav>
  {#if ui.tab === "news"}
    <div class="sorts" role="group" aria-label="Order">
      {#each SORTS as sort (sort.id)}
        <button aria-pressed={ui.sort === sort.id} onclick={() => sortBy(sort.id)}>{sort.label}</button>
      {/each}
    </div>
  {/if}
  <button class="library" aria-label="Following and saved" onclick={() => (ui.panel = { kind: "library" })}>
    <UserRound width="24" height="24" />
  </button>
</header>

<main bind:this={pager} {onscroll}>
  {#each TABS as tab (tab.id)}
    <section aria-label={tab.label} inert={ui.tab !== tab.id}>
      {#key feeds[tab.id]}
        <FeedView bind:this={views[tab.id]} feed={feeds[tab.id]} active={ui.tab === tab.id} />
      {/key}
    </section>
  {/each}
</main>

{#if ui.panel?.kind === "thread"}
  <ThreadSheet story={ui.panel.story} />
{:else if ui.panel?.kind === "notes"}
  <NotesSheet release={ui.panel.release} />
{:else if ui.panel?.kind === "abstract"}
  <AbstractSheet paper={ui.panel.paper} />
{:else if ui.panel?.kind === "library"}
  <LibrarySheet />
{/if}

<style>
  header {
    position: fixed;
    inset: var(--top) 0 auto;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 3.25rem;
    padding-inline: var(--side);
    color: var(--text);
    pointer-events: none;
  }

  .overRelease {
    color-scheme: dark;
  }

  nav {
    display: flex;
    gap: 1.25rem;
  }

  .short {
    display: none;
  }

  /* Four full labels would run into the icon on a phone. */
  @media (max-width: 27rem) {
    .long {
      display: none;
    }

    .short {
      display: inline;
    }
  }

  /* On the narrowest phones the centred tabs would run into the icon. */
  @media (max-width: 22rem) {
    header {
      justify-content: start;
    }
  }

  header button {
    min-height: 2.75rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    pointer-events: auto;
  }

  nav button:not([aria-current]) {
    color: var(--muted);
  }

  nav [aria-current] {
    position: relative;

    &::after {
      content: "";
      position: absolute;
      inset: auto 30% 0.25rem;
      height: 2px;
      border-radius: 1px;
      background: currentColor;
    }
  }

  .sorts {
    position: absolute;
    inset: 2.75rem 0 auto;
    display: flex;
    justify-content: center;
    gap: 1.125rem;
    font-size: 0.875rem;

    button {
      min-height: 2.25rem;
      font-weight: 500;
    }

    button:not([aria-pressed="true"]) {
      color: var(--muted);
    }
  }

  .library {
    position: absolute;
    right: var(--side);
    display: grid;
    place-items: center end;
    width: 2.75rem;
  }

  main {
    display: flex;
    height: 100dvh;
    overflow: auto hidden;
    overscroll-behavior: none;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  section {
    flex: 0 0 100%;
    height: 100%;
    scroll-snap-align: start;
    scroll-snap-stop: always;
  }
</style>
