import { expect, test } from "vitest";
import { clean, plain, points, preview } from "./html.ts";

test("nothing that runs gets through", () => {
  const dirty = `<p onclick="x()">Hi<script>x()</script><img src="x" onerror="x()"><a href="javascript:x()">link</a><svg onload="x()"></svg><iframe src="https://e.com"></iframe></p>`;
  const html = clean(dirty);
  expect(html).not.toMatch(/script|onerror|onclick|onload|javascript|svg|iframe/);
  expect(html).toContain("link");
});

test("links open outside the app, and GitHub's empty permalinks go", () => {
  const html = clean(
    `<h3>Fixes</h3><a class="anchor" href="#fixes"><span></span></a><a href="https://e.com">e</a>`,
  );
  expect(html).toBe(
    `<h3>Fixes</h3><a href="https://e.com" target="_blank" rel="noreferrer">e</a>`,
  );
  expect(clean(`<a href="/issues/1">relative</a>`)).not.toContain("href");
});

test("a GitHub alert says what it is", () => {
  const alert = `<blockquote><p>[!WARNING] Early software.</p></blockquote>`;
  expect(clean(alert)).toBe(
    `<blockquote><p><strong>Warning.</strong> Early software.</p></blockquote>`,
  );
});

test("the card leaves out pull requests, hashes and credits", () => {
  const html = preview(
    `<ul><li>fix: paths (<a href="https://g.com/1">#1395</a>, <a href="https://g.com/2">#1396</a>)</li>` +
      `<li>feat: speed by <a href="https://g.com/u">@dev</a> in <a href="https://g.com/3">#7</a></li>` +
      `<li>See the <a href="https://g.com/d">docs</a> (really)</li></ul>`,
  );
  expect(html).toBe(
    "<ul><li>fix: paths</li><li>feat: speed</li><li>See the docs (really)</li></ul>",
  );
});

test("the card stops after the limit, inside a list too", () => {
  const long = `<ul>${"<li>0123456789</li>".repeat(100)}</ul><p>after</p>`;
  expect(preview(long, 25)).toBe(`<ul>${"<li>0123456789</li>".repeat(3)}</ul>`);
});

test("comments become lines of text, cut at a word", () => {
  expect(plain("<p>Hello &amp; welcome<p>to <i>the</i> show", 100)).toBe("Hello & welcome\nto the show");
  expect(plain("<p>one two three", 9)).toBe("one two…");
});

test("release notes become single changes, without headings or references", () => {
  const notes = `<h3>Fixes</h3><ul><li><p>fix: paths (<a href="https://g.com/1">#1</a>)</p></li><li>feat: <code>speed</code></li></ul><p>Thanks all</p>`;
  expect(points(notes)).toEqual(["fix: paths", "feat: speed", "Thanks all"]);
});
