import { beforeEach, expect, test, vi } from "vitest";
import type { Release } from "./item.ts";

const release: Release = {
  kind: "release",
  id: "gh:a/b@v1",
  repo: "a/b",
  tag: "v1",
  title: "v1",
  previous: null,
  notes: "",
  stars: 1,
  at: 1,
};

/** A fresh visit: same storage, new page. */
async function visit() {
  vi.resetModules();
  return import("./library.svelte.ts");
}

beforeEach(() => localStorage.clear());

test("saved items survive a reload and can be removed", async () => {
  (await visit()).library.save(release);
  const { library } = await visit();
  expect(library.saved).toMatchObject([
    { title: "a/b v1", url: "https://github.com/a/b/releases/tag/v1" },
  ]);
  library.unsave(release.id);
  expect((await visit()).library.saved).toEqual([]);
});

test("a first run follows what tiles follows, and keeps its own list after that", async () => {
  localStorage.setItem("tiles:settings:v1", JSON.stringify({ githubOwners: ["vercel", "t128n"] }));
  const { library } = await visit();
  expect(library.following).toEqual(["vercel", "t128n"]);
  library.unfollow("Vercel");
  expect((await visit()).library.following).toEqual(["t128n"]);
});

test("broken storage is ignored", async () => {
  localStorage.setItem(`${__APP__.name}:saved`, "{oops");
  localStorage.setItem(`${__APP__.name}:following`, '{"not":"a list"}');
  const { library } = await visit();
  expect(library.saved).toEqual([]);
  expect(library.following.length).toBeGreaterThan(0);
});

test.each([
  ["sveltejs", "sveltejs"],
  [" @sveltejs ", "sveltejs"],
  ["sveltejs/svelte", "sveltejs/svelte"],
  ["https://github.com/sveltejs/svelte/releases/tag/x", "sveltejs/svelte"],
  ["github.com/sveltejs/", "sveltejs"],
  ["not a name", null],
  ["", null],
])("follows %j as %j", async (input, name) => {
  expect((await visit()).parseFollow(input)).toBe(name);
});
