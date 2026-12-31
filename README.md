# doomlog

Doomscroll Hacker News, GitHub releases and AI papers.

**[t128n.github.io/doomlog](https://t128n.github.io/doomlog/)**

![A Hacker News story, a release and an open comment thread on three phones](docs/preview.webp)

doomlog shows one story, release or paper per screen. Flick up for the next one. After the Hacker News front page come the top stories of today, of yesterday, and of every day back to 2007.

There is no account and no server. What you save and follow stays in your browser.

## Use it

- **Flick** up for the next card, down for the last one, and sideways to change tabs.
- **Double-tap** a card to save it.
- **Tap the open tab** to start over with cards you have not seen yet.
- **Tap the person icon** to follow a GitHub owner such as `sveltejs` or a single repository such as `sveltejs/svelte`. Your saved cards and the settings are there too. In the settings you can update the app, install it, and forget which cards you have seen.

To install the app, open it in Chrome and tap the person icon, then **Install**. In Safari, use **Share**, then **Add to Home Screen**.

| Keys | Action |
| --- | --- |
| <kbd>J</kbd>, <kbd>↓</kbd>, <kbd>Space</kbd> | Next card |
| <kbd>K</kbd>, <kbd>↑</kbd> | Previous card |
| <kbd>←</kbd>, <kbd>→</kbd> | Change tab |
| <kbd>O</kbd> | Open the article, the release or the paper |
| <kbd>C</kbd> | Open the comments, the release notes or the abstract |
| <kbd>S</kbd> | Save |

## What is on a card

A story shows the icon of its site, its source and its headline. Ask HN, Show HN, repositories, papers and videos each have their own picture and label. On the Hacker News tab you choose the order: Top, New, Best, Ask or Show. The order also applies to the All tab. Comments open in a sheet. The Hacker News API does not rank them, so the one with the most replies comes first.

A release shows its version and its first changes. The digits that changed since the previous release are white, and the rest are grey. Drafts and prereleases are left out. A repository shows at most one release a day, the one with the longest notes.

A paper shows its first author, its title and the start of its abstract. The most upvoted papers of today come first, then those of yesterday, and so on back to May 2023. Weekends have none.

## Where the data comes from

- **Hacker News** comes from the [Algolia API](https://hn.algolia.com/api).
- **Repositories** come from the GitHub API, with one request per followed owner and at most one every 30 minutes. GitHub allows 60 requests an hour without a token. When they are used up, [ungh.cc](https://ungh.cc) lists the repositories instead.
- **Releases** come from ungh.cc.
- **Papers** come from [Hugging Face Daily Papers](https://huggingface.co/papers), a hand-picked list of mostly AI papers on arXiv. arXiv's own API does not allow requests from web pages.

[tiles](https://github.com/t128n/tiles) reads GitHub the same way. Both apps run on the same origin, so a first visit to doomlog follows the owners you follow in tiles. After that the two lists are separate. An app on an iPhone home screen has its own storage and starts with the default list.

Without a connection the app still opens and shows what it loaded in the last two days.

## Develop

You need [Bun](https://bun.sh/).

```bash
bun install
bun run dev     # http://localhost:5173/doomlog/
bun run check   # svelte-check
bun run test    # Vitest
bun run build
```

`.github/workflows/deploy.yml` runs the checks on every push to `main` and publishes `dist/` to GitHub Pages. The `name` in `package.json` sets the Pages path, the page title and the storage prefix, so it has to match the repository.

## Structure

```text
src/
  App.svelte               tabs, keyboard and sheets
  app.css                  colours, type and the styles for foreign HTML
  components/
    FeedView.svelte        the snapping column, which mounts three cards at a time
    Card.svelte            one story, release or paper
    Mark.svelte            the picture of a card: site icon, avatar or glyph
    Version.svelte         the version number of a release
    Rail.svelte            open, votes or stars, comments, notes or abstract, save, share
    Tail.svelte            loading, failure and the end of the feed
    Sheet.svelte           the panel that the other sheets fill
  lib/
    item.ts                Story, Release and Paper, the things a feed holds
    source.ts              a retryable page of items, and the mix of all kinds
    hn.ts                  front page, days and comment threads
    github.ts              repositories and releases
    papers.ts              the papers of each day
    load.ts                requests, and the last good answer to each
    feed.svelte.ts         one column: items, position and loading state
    library.svelte.ts      saved, followed and already shown
    html.ts                sanitises comments and release notes
    version.ts             reads tags and finds the digits that changed
    fit.ts                 scales a headline to its frame
    gestures.ts            tap, double tap, wheel and pulling a sheet down
```

## Licence

[MIT](LICENSE)
