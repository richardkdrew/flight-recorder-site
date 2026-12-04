// A small HTML reader for the acceptance tests, using nothing outside Node, so the tests add no package.
// It reads a page into a tree of elements and text, in document order, and answers what the tests ask of a page
// as a visitor would see it: its text, its headings, its sections and its links.

const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
const RAW = new Set(["script", "style"]);
const RCDATA = new Set(["title", "textarea"]);
const BLOCK = new Set(
  (
    "address article aside blockquote br caption dd details dialog div dl dt fieldset figcaption figure footer form " +
    "h1 h2 h3 h4 h5 h6 header hr li main nav ol option p pre section summary table tbody td tfoot th thead tr ul"
  ).split(" "),
);
// Opening one of these closes an open element of the listed kinds first, as a browser would.
const CLOSES = {
  li: ["li"],
  p: ["p"],
  tr: ["tr", "td", "th"],
  td: ["td", "th"],
  th: ["td", "th"],
  dt: ["dt", "dd"],
  dd: ["dt", "dd"],
  option: ["option"],
};
const HEADING = /^h([1-6])$/;

const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", sbquo: "‚", bdquo: "„", hellip: "…", mdash: "—",
  ndash: "–", middot: "·", copy: "©", rarr: "→", larr: "←", times: "×",
};

/** Decode HTML character references, named and numeric. */
export function decode(text) {
  return text.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g, (whole, name) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return NAMED[name] ?? whole;
  });
}

/** Collapse runs of whitespace into one space, as a browser shows them. */
export function collapse(text) {
  return text.replace(/\s+/g, " ").trim();
}

/** Turn curly quotes into straight ones. */
export function straight(text) {
  return text.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"');
}

function attributes(source) {
  const found = {};
  const pattern = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;
  for (const match of source.matchAll(pattern)) {
    const name = match[1].toLowerCase();
    if (!(name in found)) found[name] = decode(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return found;
}

/** A page read into a tree, with every node numbered in document order. */
export class Page {
  constructor(html, url) {
    this.html = html;
    this.url = url;
    this.root = { type: "element", tag: "#document", attrs: {}, children: [], parent: null };
    this.all = [this.root];
    this.#read(html);
    this.#number(this.root);
  }

  #add(node, parent) {
    node.parent = parent;
    parent.children.push(node);
  }

  #read(html) {
    const stack = [this.root];
    const top = () => stack[stack.length - 1];
    const tagPattern =
      /<([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*(\/?)>/y;
    let at = 0;
    let textFrom = 0;
    const flush = (until) => {
      if (until > textFrom) this.#add({ type: "text", text: decode(html.slice(textFrom, until)) }, top());
    };
    while (at < html.length) {
      const next = html.indexOf("<", at);
      if (next === -1) break;
      if (html.startsWith("<!--", next)) {
        flush(next);
        const end = html.indexOf("-->", next + 4);
        at = textFrom = end === -1 ? html.length : end + 3;
        continue;
      }
      if (html.startsWith("<!", next) || html.startsWith("<?", next)) {
        flush(next);
        const end = html.indexOf(">", next);
        at = textFrom = end === -1 ? html.length : end + 1;
        continue;
      }
      const closing = /^<\/([a-zA-Z][a-zA-Z0-9:-]*)\s*>/.exec(html.slice(next, next + 200));
      if (closing) {
        flush(next);
        const tag = closing[1].toLowerCase();
        const open = stack.findLastIndex((node) => node.tag === tag);
        if (open > 0) stack.length = open;
        at = textFrom = next + closing[0].length;
        continue;
      }
      tagPattern.lastIndex = next;
      const opening = tagPattern.exec(html);
      if (!opening) {
        at = next + 1;
        continue;
      }
      flush(next);
      const tag = opening[1].toLowerCase();
      const closes = CLOSES[tag];
      while (closes && closes.includes(top().tag)) stack.pop();
      const element = { type: "element", tag, attrs: attributes(opening[2]), children: [] };
      this.#add(element, top());
      at = textFrom = next + opening[0].length;
      if (RAW.has(tag) || RCDATA.has(tag)) {
        const end = html.toLowerCase().indexOf(`</${tag}`, at);
        const stop = end === -1 ? html.length : end;
        if (RCDATA.has(tag) && stop > at) this.#add({ type: "text", text: decode(html.slice(at, stop)) }, element);
        const after = end === -1 ? html.length : html.indexOf(">", end) + 1;
        at = textFrom = after;
        continue;
      }
      if (!VOID.has(tag) && opening[3] !== "/") stack.push(element);
    }
    flush(html.length);
  }

  #number(root) {
    // Iterative, so a deep page cannot overflow the stack.
    const order = [];
    const pending = [root];
    while (pending.length) {
      const node = pending.pop();
      order.push(node);
      if (node.children) for (let i = node.children.length - 1; i >= 0; i -= 1) pending.push(node.children[i]);
    }
    this.all = order;
    order.forEach((node, index) => {
      node.index = index;
    });
    for (let i = order.length - 1; i >= 0; i -= 1) {
      const node = order[i];
      const last = node.children?.length ? node.children[node.children.length - 1].end : node.index;
      node.end = last;
    }
    for (const node of order) if (node.type === "element" && BLOCK.has(node.tag)) this.#blockEnds.add(node.end + 1);
  }

  #blockEnds = new Set();

  /** The elements inside `within` (itself included), in document order, of the given tag if one is given. */
  elements(tag, within = this.root) {
    const found = [];
    for (let i = within.index; i <= within.end; i += 1) {
      const node = this.all[i];
      if (node.type === "element" && node.tag !== "#document" && (!tag || node.tag === tag)) found.push(node);
    }
    return found;
  }

  /** Every element whose id is `id`. */
  byId(id) {
    return this.elements().filter((element) => element.attrs.id === id);
  }

  /** Whether `node` sits inside `ancestor` (or is it). */
  inside(node, ancestor) {
    return ancestor.index <= node.index && node.index <= ancestor.end;
  }

  /** The page's `<main>`, or the whole page when it has none. */
  main() {
    return this.elements("main")[0] ?? this.root;
  }

  /** The page's first `<h1>`. */
  h1() {
    return this.elements("h1")[0];
  }

  /** The text of the nodes numbered `from` to `to`, as a visitor reads it: entities decoded, whitespace collapsed. */
  rangeText(from, to) {
    let text = "";
    for (let i = from; i <= to && i < this.all.length; i += 1) {
      const node = this.all[i];
      // A block element's start, and the node after a block element's end, both start a new line of text.
      if (this.#blockEnds.has(i)) text += " ";
      if (node.type === "text") text += node.text;
      else if (BLOCK.has(node.tag)) text += " ";
    }
    return collapse(text);
  }

  /** The text of a node and everything inside it. */
  text(node = this.root) {
    return this.rangeText(node.index, node.end);
  }

  /** The level of a heading element (1 to 6), or 0 when it is not a heading. */
  static level(element) {
    const match = element?.type === "element" ? HEADING.exec(element.tag) : null;
    return match ? Number(match[1]) : 0;
  }

  /** The numbers of the first and last node in a heading's section: after the heading, up to the next heading of the
   * same or a higher level, or the end of the page's `<main>`. */
  section(heading) {
    const level = Page.level(heading);
    const main = this.main();
    const last = this.inside(heading, main) ? main.end : this.all.length - 1;
    for (let i = heading.end + 1; i <= last; i += 1) {
      const node = this.all[i];
      const other = Page.level(node);
      if (other && other <= level) return { from: heading.end + 1, to: i - 1 };
    }
    return { from: heading.end + 1, to: last };
  }

  /** The `<a>` and `<area>` links inside `within`, each with its address resolved against the page's own. */
  links(within = this.root) {
    return this.elements(undefined, within)
      .filter((element) => (element.tag === "a" || element.tag === "area") && "href" in element.attrs)
      .map((element) => ({ element, href: element.attrs.href.trim(), url: resolve(element.attrs.href.trim(), this.url) }));
  }

  /** Every `href` on any element of the page, resolved against the page's own address. */
  hrefs() {
    return this.elements()
      .filter((element) => "href" in element.attrs)
      .map((element) => ({ element, href: element.attrs.href.trim(), url: resolve(element.attrs.href.trim(), this.url) }));
  }

  /** The site's own pages that `within` links to, as `{ path, hash }`; a path always ends in `/` unless it names a
   * file, so `/timeline` and `/timeline/` are the same page. */
  siteLinks(within = this.root) {
    const origin = new URL(this.url).origin;
    return this.links(within)
      .filter((link) => link.url && link.url.origin === origin)
      .map((link) => ({ ...link, path: pagePath(link.url.pathname), hash: decodeURIComponent(link.url.hash.slice(1)) }));
  }
}

function resolve(href, base) {
  try {
    return new URL(href, base);
  } catch {
    return null;
  }
}

/** A page's path with a trailing slash unless its last part names a file. */
export function pagePath(pathname) {
  const path = decodeURIComponent(pathname);
  const last = path.split("/").pop();
  return path.endsWith("/") || last.includes(".") ? path : `${path}/`;
}
