# doomlog

A Svelte 5 and Vite PWA that shows Hacker News stories, GitHub releases and AI papers one per screen. Read [README.md](README.md) for what it does and where things live.

## Commands

```bash
bun run dev     # http://localhost:5173/doomlog/
bun run check   # svelte-check, warnings fail
bun run test    # Vitest with jsdom
bun run build
```

jsdom has no layout. Check scrolling, text fitting and gestures in a real browser at phone size, in Chrome and in a WebKit browser.

## Rules

- The colours are the neutrals of the [t128n design registry](https://github.com/t128n/design), with Geist and one radius. `#ff6600` is only for the progress bar and the save icon.
- Stories and papers are light cards and releases are dark ones. Under a dark system theme a release is graphite. `.release` sets `color-scheme: dark`, which turns every `light-dark()` token.
- Icons are Phosphor in its `fill` and `bold` weights, imported as `~icons/ph/<name>` (Iconify, see icones.js.org). Do not fill an outline icon with `fill="currentColor"`. That distorts it.
- UI text is a label, not a sentence. Do not add subtitles, helper text or status badges.
- Every string of foreign HTML goes through `clean` or `preview` in `src/lib/html.ts` before `{@html}`.
- API payloads and stored data are parsed with Valibot where they come in. Code after that point trusts the types.

## Things that are easy to break

- A scroller stays snapped to its element when content is inserted before it. `FeedView.svelte` renders a new tail card for each page, or the feed would follow the tail and load forever.
- `build.target` must stay at browsers that have `light-dark()`. With a lower target the CSS minifier rewrites it, and release cards lose their text on a light system theme.
- The tab bar takes its colour from the card under it (`feed.top`). Do not go back to `mix-blend-mode`. WebKit does not blend it with the scrolling cards, so the tabs disappear on light ones.
- A card reads top to bottom as picture, source, headline, then at most four quiet lines. Comments stay in the sheet. Do not put moving text on the card.
- Site icons come from the site itself (`Mark.svelte`). Do not add a favicon service.
- A `Source` must not advance when it throws. The retry button calls it again.
- A card counts as shown when the reader leaves it, not when it appears. A reload then returns to the card on screen.
- GitHub allows 60 requests an hour per IP address. Do not add requests to `api.github.com`.
- The service worker updates silently and reloads the page only while it is hidden.
