<script lang="ts">
  import Bookmark from "~icons/ph/bookmark-simple-fill";
  import X from "~icons/ph/x-bold";
  import { ago } from "../lib/format.ts";
  import { refresh } from "../lib/feeds.svelte.ts";
  import { reposOf } from "../lib/github.ts";
  import { library, parseFollow } from "../lib/library.svelte.ts";
  import { HttpError } from "../lib/load.ts";
  import { checkForUpdate, install, takeOffer, update, type UpdateState } from "../lib/pwa.svelte.ts";
  import Avatar from "./Avatar.svelte";
  import Sheet from "./Sheet.svelte";

  const updateLabels: Record<UpdateState, string> = {
    idle: "Check for updates",
    checking: "Checking",
    current: "Up to date",
    updating: "Updating",
    failed: "Couldn’t check. Try again",
  };

  function forget(): void {
    library.forgetShown();
    refresh("all", "news", "releases", "papers");
  }

  let input = $state("");
  let problem = $state("");
  let checking = $state(false);

  function problemOf(error: unknown): string {
    return error instanceof HttpError && error.status === 404 ? "Not on GitHub" : "Couldn’t reach GitHub";
  }

  async function follow(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const name = parseFollow(input);
    if (!name) {
      problem = "Enter an owner, or owner/repo";
      return;
    }
    checking = true;
    problem = "";
    try {
      await reposOf(name);
      library.follow(name);
      input = "";
      refresh("all", "releases");
    } catch (error) {
      problem = problemOf(error);
    } finally {
      checking = false;
    }
  }

  function unfollow(name: string): void {
    library.unfollow(name);
    refresh("all", "releases");
  }
</script>

<Sheet title="Following and settings">
  <form onsubmit={follow}>
    <input
      bind:value={input}
      aria-label="GitHub owner or repo"
      aria-invalid={problem !== ""}
      aria-describedby="problem"
      placeholder="owner or owner/repo"
      autocapitalize="none"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="done"
    />
    <button class="button" disabled={checking}>Follow</button>
  </form>
  <p id="problem" role="status">{problem}</p>

  <ul class="follows" role="list">
    {#each library.following as name (name)}
      <li>
        <Avatar {name} />
        {name}
        {#await reposOf(name) catch error}<span>{problemOf(error)}</span>{/await}
        <button aria-label="Unfollow {name}" onclick={() => unfollow(name)}><X width="18" height="18" /></button>
      </li>
    {/each}
  </ul>

  {#if library.saved.length > 0}
    <h3>Saved</h3>
    <ul class="saved" role="list">
      {#each library.saved as saved (saved.id)}
        <li>
          <a href={saved.url} target="_blank" rel="noreferrer">{saved.title}</a>
          <time datetime={new Date(saved.at).toISOString()}>{ago(saved.at)}</time>
          <button aria-label="Remove {saved.title}" onclick={() => library.unsave(saved.id)}>
            <Bookmark width="22" height="22" />
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  <h3>Settings</h3>
  <dl>
    <div>
      <dt>Version <span>{__APP__.version} ({__APP__.build})</span></dt>
      <dd>
        {#if update.canCheck}
          <button
            class="button quiet"
            disabled={update.state === "checking" || update.state === "updating"}
            onclick={checkForUpdate}
          >
            {updateLabels[update.state]}
          </button>
        {/if}
      </dd>
    </div>
    {#if install.offer}
      <div>
        <dt>Home screen</dt>
        <dd><button class="button quiet" onclick={takeOffer}>Install</button></dd>
      </div>
    {/if}
    <div>
      <dt>Seen cards <span>{library.shownCount.toLocaleString("en")}. Forgetting them shows them again.</span></dt>
      <dd><button class="button quiet" disabled={library.shownCount === 0} onclick={forget}>Forget</button></dd>
    </div>
    <div>
      <dt>Source</dt>
      <dd><a href={__APP__.repo} target="_blank" rel="noreferrer">GitHub</a></dd>
    </div>
  </dl>
</Sheet>

<style>
  form {
    display: flex;
    gap: 0.5rem;
  }

  input {
    flex: 1;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0 0.875rem;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: transparent;
    color: inherit;
    font: inherit;

    &::placeholder {
      color: var(--muted);
      opacity: 1;
    }
  }

  #problem {
    min-height: 1.5rem;
    padding-block: 0.25rem;
    font-size: 0.875rem;
  }

  .follows li {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 2.75rem;

    span {
      color: var(--muted);
      font-size: 0.875rem;
    }

    button {
      margin-left: auto;
      color: var(--muted);
    }
  }

  li button {
    display: grid;
    place-items: center end;
    width: 2.75rem;
    height: 2.75rem;
  }

  h3 {
    margin-top: 1.5rem;
    font-size: 1.0625rem;
    font-weight: 650;
    letter-spacing: -0.015em;
  }

  .saved li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    padding-block: 0.625rem;
    border-bottom: 1px solid var(--line);

    a {
      font-weight: 500;
      line-height: 1.3;
      text-decoration: none;
    }

    time {
      grid-row: 2;
      color: var(--muted);
      font-size: 0.875rem;
    }

    button {
      grid-area: 1 / 2 / 3;
      color: var(--signal);
    }
  }

  dl {
    margin: 0;
  }

  dl div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 3.5rem;
    border-bottom: 1px solid var(--line);
  }

  dt {
    font-weight: 500;

    span {
      display: block;
      color: var(--muted);
      font-size: 0.875rem;
      font-weight: 400;
    }
  }

  dd {
    margin: 0;

    a {
      text-decoration-color: var(--muted);
      text-underline-offset: 0.2em;
    }
  }

  .quiet {
    min-height: 2.25rem;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--text);
    font-size: 0.875rem;
    white-space: nowrap;

    &:disabled {
      color: var(--muted);
    }
  }
</style>
