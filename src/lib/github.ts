import * as v from "valibot";
import type { Release } from "./item.ts";
import { HttpError, load } from "./load.ts";
import { each, Timestamp } from "./parse.ts";
import type { Source } from "./source.ts";
import { readTag } from "./version.ts";

/**
 * GitHub lists the repositories and ungh.cc the releases. GitHub allows 60 requests an
 * hour without a token, so it gets one per owner. ungh has no such limit but lists only
 * an owner's oldest 100 repositories, so it is the fallback for the list.
 */
const GITHUB = "https://api.github.com";
const UNGH = "https://ungh.cc";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Repositories asked for releases at once. */
const BATCH = 12;
/** Releases handed out at once. Few, because the next batch may hold newer ones. */
const PAGE = 3;
/** How far a release may jump the queue, so the first page needs one batch, not five. */
const SLACK = 2 * DAY;

export interface Repo {
  repo: string;
  pushedAt: number;
  stars: number | null;
}

const GithubRepo = v.pipe(
  v.object({
    full_name: v.string(),
    pushed_at: Timestamp,
    stargazers_count: v.number(),
    fork: v.boolean(),
  }),
  v.check((repo) => !repo.fork),
  v.transform(
    (repo): Repo => ({
      repo: repo.full_name,
      pushedAt: repo.pushed_at,
      stars: repo.stargazers_count,
    }),
  ),
);

const UnghRepo = v.object({
  repo: v.string(),
  pushedAt: Timestamp,
  stars: v.optional(v.nullable(v.number()), null),
});

function parseGithubRepos(payload: unknown): Repo[] {
  return each(GithubRepo, v.parse(v.array(v.unknown()), payload));
}

function parseUnghRepos(payload: unknown): Repo[] {
  return each(UnghRepo, v.parse(v.object({ repos: v.array(v.unknown()) }), payload).repos);
}

function parseUnghRepo(payload: unknown): Repo[] {
  return [v.parse(v.object({ repo: UnghRepo }), payload).repo];
}

function isMissing(error: unknown): boolean {
  return error instanceof HttpError && error.status === 404;
}

/** The repositories behind `owner` or `owner/name`. Throws a 404 `HttpError` for a typo. */
export async function reposOf(name: string): Promise<Repo[]> {
  const fresh = 30 * MINUTE;
  if (name.includes("/")) return load(`${UNGH}/repos/${name}`, parseUnghRepo, fresh);
  try {
    const list = `${GITHUB}/users/${name}/repos?sort=pushed&per_page=100`;
    return await load(list, parseGithubRepos, fresh);
  } catch (error) {
    if (isMissing(error)) throw error;
    try {
      return await load(`${UNGH}/orgs/${name}/repos`, parseUnghRepos, fresh);
    } catch {
      return load(`${UNGH}/users/${name}/repos`, parseUnghRepos, fresh);
    }
  }
}

const UnghRelease = v.object({
  tag: v.pipe(v.string(), v.nonEmpty()),
  name: v.nullish(v.string()),
  draft: v.boolean(),
  prerelease: v.boolean(),
  publishedAt: Timestamp,
  html: v.nullish(v.string()),
});

/** The finished releases of a repository, newest first, thinned to one a day. */
export function parseReleases({ repo, stars }: Repo, payload: unknown): Release[] {
  const listed = each(UnghRelease, v.parse(v.object({ releases: v.array(v.unknown()) }), payload).releases)
    .filter((release) => !release.draft && !release.prerelease)
    .sort((a, b) => b.publishedAt - a.publishedAt);

  const releases = listed.map((release, index): Release => {
    const { name } = readTag(release.tag);
    const before = listed.slice(index + 1).find((older) => readTag(older.tag).name === name);
    return {
      kind: "release",
      id: `gh:${repo}@${release.tag}`,
      repo,
      tag: release.tag,
      title: release.name || release.tag,
      previous: before?.tag ?? null,
      notes: release.html ?? "",
      stars,
      at: release.publishedAt,
    };
  });

  return onePerDay(releases);
}

/**
 * A monorepo can publish twenty packages a minute, and a busy project three patches
 * a day. Keeps the last release of each package, then the one with the longest notes.
 */
function onePerDay(releases: Release[]): Release[] {
  const days = Map.groupBy(releases, (release) => Math.floor(release.at / DAY));
  return [...days.values()].map((day) => {
    const packages = Map.groupBy(day, (release) => readTag(release.tag).name);
    return [...packages.values()]
      .map((versions) => versions[0]!)
      .reduce((best, release) => (release.notes.length > best.notes.length ? release : best));
  });
}

function releasesOf(repo: Repo): Promise<Release[]> {
  const url = `${UNGH}/repos/${repo.repo}/releases`;
  return load(url, (payload) => parseReleases(repo, payload), 10 * MINUTE);
}

/**
 * Releases of everything followed, about newest first. A repository's last push bounds
 * its newest release, so repositories are asked in push order. Each page asks one more
 * batch while an unasked repository could have something newer.
 */
export function releases(following: string[]): Source<Release> {
  let queue: Repo[] | null = null;
  /** Fetched but not handed out, newest first. */
  const pool: Release[] = [];
  let last: string | undefined;

  async function discover(): Promise<Repo[]> {
    const found = await Promise.allSettled(following.map(reposOf));
    const failed = found.filter((result) => result.status === "rejected");
    if (failed.length === found.length) throw failed[0]!.reason;
    const repos = found.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
    const unique = new Map(repos.map((repo) => [repo.repo.toLowerCase(), repo]));
    return [...unique.values()].sort((a, b) => b.pushedAt - a.pushedAt);
  }

  async function ask(repos: Repo[]): Promise<void> {
    const batch = repos.slice(0, BATCH);
    const answers = await Promise.allSettled(batch.map(releasesOf));
    const failed = answers.filter((answer) => answer.status === "rejected");
    if (failed.length === answers.length) throw failed[0]!.reason;
    repos.splice(0, batch.length);
    for (const answer of answers) if (answer.status === "fulfilled") pool.push(...answer.value);
    pool.sort((a, b) => b.at - a.at);
  }

  function countReady(repos: Repo[]): number {
    if (!repos[0]) return pool.length;
    const horizon = repos[0].pushedAt - SLACK;
    const late = pool.findIndex((release) => release.at < horizon);
    return late < 0 ? pool.length : late;
  }

  /** Skips the repository shown last if another one has something about as new. */
  function take(): Release {
    const oldest = pool[0]!.at - SLACK;
    const other = pool.findIndex((release) => release.repo !== last && release.at >= oldest);
    const next = pool.splice(Math.max(other, 0), 1)[0]!;
    last = next.repo;
    return next;
  }

  return async () => {
    if (following.length === 0) return null;
    queue ??= await discover();
    const [newest] = pool;
    const [unasked] = queue;
    if (unasked && (!newest || newest.at < unasked.pushedAt)) await ask(queue);
    if (pool.length === 0 && queue.length === 0) return null;

    return Array.from({ length: Math.min(countReady(queue), PAGE) }, take);
  };
}
