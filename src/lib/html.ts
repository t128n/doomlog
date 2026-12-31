import DOMPurify from "dompurify";

/** Turns the HTML that Hacker News and GitHub send into something safe to show. */

const TAGS =
  "a b blockquote br code del details div em h1 h2 h3 h4 h5 h6 hr i img kbd li ol p pre s strong sub summary sup table tbody td th thead tr ul".split(
    " ",
  );
const ATTRIBUTES = ["href", "src", "alt", "title", "start", "colspan", "rowspan", "width", "height"];

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node instanceof HTMLAnchorElement) {
    // GitHub puts an empty permalink next to every heading.
    if (!node.textContent.trim() && !node.querySelector("img")) node.remove();
    node.target = "_blank";
    node.rel = "noreferrer";
  }
  if (node instanceof HTMLImageElement) node.loading = "lazy";
});

/** GitHub's alert boxes arrive as quotes that start with `[!WARNING]`. */
function nameAlerts(html: string): string {
  return html.replace(
    /\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/g,
    (_, kind: string) => `<strong>${kind[0]}${kind.slice(1).toLowerCase()}.</strong>`,
  );
}

export function clean(html: string): string {
  return DOMPurify.sanitize(nameAlerts(html), {
    ALLOWED_TAGS: TAGS,
    ALLOWED_ATTR: ATTRIBUTES,
    ALLOWED_URI_REGEXP: /^https?:/i,
  });
}

/** `#1395` or a commit hash. Worth a tap in the full notes, noise on the card. */
const REFERENCE = /^(#\d+|[0-9a-f]{7,40})$/;

/** The opening of the release notes as plain prose: no pictures, links or references. */
export function preview(html: string, limit = 3000): string {
  const box = document.createElement("template");
  box.innerHTML = clean(html);
  for (const link of box.content.querySelectorAll("a, img")) {
    if (REFERENCE.test(link.textContent)) link.remove();
    else link.replaceWith(...link.childNodes);
  }

  const texts = document.createTreeWalker(box.content, NodeFilter.SHOW_TEXT);
  for (let length = 0; texts.nextNode(); ) {
    length += texts.currentNode.nodeValue!.length;
    if (length < limit) continue;
    const rest = document.createRange();
    rest.setStartAfter(texts.currentNode);
    rest.setEndAfter(box.content.lastChild!);
    rest.deleteContents();
    break;
  }

  return box.innerHTML
    .replace(/\s*[([][\s,]*[)\]]/g, "")
    .replace(/ by @[\w-]+(\[bot\])? in\s*(?=<\/li>)/g, "");
}

/** Shortens plain text at a word. */
export function cut(text: string, limit: number): string {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).replace(/\s+\S*$/, "")}…`;
}

/** The single changes in release notes: its list items, or its paragraphs. */
export function points(html: string, limit = 240): string[] {
  const box = document.createElement("template");
  box.innerHTML = preview(html);
  return [...box.content.querySelectorAll("li, p")]
    .filter((node) => !node.querySelector("li, p"))
    .map((node) => node.textContent.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((text) => cut(text, limit));
}

/** Text with a line per paragraph, cut at a word. */
export function plain(html: string, limit: number): string {
  const page = new DOMParser().parseFromString(html, "text/html").documentElement;
  for (const paragraph of page.querySelectorAll("p, pre")) paragraph.prepend("\n");
  return cut(page.textContent.trim(), limit);
}
