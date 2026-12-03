// Fetches the site's pages as a visitor would, and reads the pages `make build` wrote to dist/.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { root } from "./events.mjs";
import { Page } from "./html.mjs";

/** Fetch one address from the running site; each page is fetched once per test file. */
export function visitor(site) {
  const seen = new Map();
  return (path) => {
    if (!seen.has(path)) {
      seen.set(
        path,
        (async () => {
          const response = await fetch(`${site.address}${path}`, { signal: AbortSignal.timeout(30_000) });
          const html = await response.text();
          return { status: response.status, page: new Page(html, response.url || `${site.address}${path}`) };
        })(),
      );
    }
    return seen.get(path);
  };
}

/** The address a page in dist/ is served at, from its file. */
export function servedAt(file) {
  const path = `/${relative(join(root, "dist"), file).split(sep).join("/")}`;
  return path.endsWith("/index.html") ? path.slice(0, -"index.html".length) : path;
}

/** Every HTML file in dist/, read as a page at the address it is served at. */
export function builtPages() {
  const dist = join(root, "dist");
  if (!existsSync(dist)) throw new Error("dist/ does not exist: make build has not run");
  const files = [];
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".html")) files.push(path);
    }
  };
  walk(dist);
  return files.sort().map((file) => {
    const html = readFileSync(file, "utf8");
    const path = servedAt(file);
    return { file: relative(root, file), path, html, page: new Page(html, `http://site.invalid${path}`) };
  });
}
