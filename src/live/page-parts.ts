// What the Ask and Retro pages' scripts share (ADR 0008): reading the routes' JSON, Turnstile's widget, the status line,
// the model's text with its citations as numbered links, and the Sources lists, whose kinds and titles come from
// /live/events.json, the one file of the site's own the scripts read besides /api/live/*. Everything is shown through
// textContent and createElement, never innerHTML. It uses the browser's own APIs and no package.
import { citedBlocks, sourceText, type CitedBlock, type CitedSpan, type Citation, type Source } from "../answers";
import { liveMessage, type LiveState } from "./messages";

export type Json = Record<string, unknown>;

/** The parts of Turnstile's explicit-rendering API the pages use. */
interface Turnstile {
  render(container: HTMLElement, options: { sitekey: string }): string | undefined;
  getResponse(widget: string): string | undefined;
  reset(widget: string): void;
}

/** How long the pages wait for /live/events.json before naming sources by id. */
const EVENTS_MS = 15_000;

/** The visitor's language and time zone, for the times in the messages. */
export const options = {
  locale: navigator.language,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

export function element<T extends HTMLElement>(id: string, type: new () => T): T | null {
  const found = document.getElementById(id);
  return found instanceof type ? found : null;
}

export function objectOf(value: unknown): Json | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : null;
}

export function textOf(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

export function idsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function listOf(value: unknown): Json[] {
  return Array.isArray(value)
    ? value.flatMap((item: unknown): Json[] => {
        const found = objectOf(item);
        return found === null ? [] : [found];
      })
    : [];
}

/** A new element with this text, set through textContent. */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = ""): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.textContent = text;
  return made;
}

/** An event's address on the timeline. */
export const eventHref = (id: string): string => `/timeline/#${encodeURIComponent(id)}`;

/** An event's link on the timeline, reading `text`. */
export function eventLink(id: string, text: string): HTMLAnchorElement {
  const link = make("a", text);
  link.href = eventHref(id);
  return link;
}

// --- The model's text, its citations and its Sources ---

/** A line of the model's text as nodes: plain text, <code>, <strong> and a citation's small link reading [n]. */
function spanNodes(spans: readonly CitedSpan[]): Node[] {
  return spans.map((span) => {
    if (span.kind === "cite") {
      const link = make("a", `[${String(span.n)}]`);
      link.className = "fr-cite";
      link.href = span.href;
      link.setAttribute("aria-label", `Source ${String(span.n)}`);
      return link;
    }
    if (span.kind === "code") return make("code", span.text);
    if (span.kind === "bold") return make("strong", span.text);
    return document.createTextNode(span.text);
  });
}

/** Blocks of the model's text as paragraphs and lists. */
export function blockNodes(blocks: readonly CitedBlock[]): Node[] {
  return blocks.map((block) => {
    if (block.kind === "list") {
      const list = make("ul");
      for (const item of block.items) {
        const entry = make("li");
        entry.append(...spanNodes(item));
        list.append(entry);
      }
      return list;
    }
    const paragraph = make("p");
    block.lines.forEach((line, i) => {
      if (i > 0) paragraph.append(make("br"));
      paragraph.append(...spanNodes(line));
    });
    return paragraph;
  });
}

/** The model's text with no citations, as paragraphs and lists. */
export const modelText = (text: string): Node[] => blockNodes(citedBlocks([text], []).blocks[0] ?? []);

/** Each event's kind label and change title, by id, as /live/events.json gives them; null when it cannot be read. */
export type EventLabels = (id: string) => { kind: string; title: string } | null;

/**
 * Reads /live/events.json the first time it is asked for, and gives the same lookup after; a lookup that names nothing
 * when the file could not be read, so a source is then shown by its id.
 */
export function labelsOnce(): () => Promise<EventLabels> {
  let loading: Promise<EventLabels> | null = null;
  const load = async (): Promise<EventLabels> => {
    try {
      const response = await fetch("/live/events.json", {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(EVENTS_MS),
      });
      const all = response.ok ? objectOf(await response.json()) : null;
      return (id) => {
        const found = objectOf(all?.[id]);
        const kind = textOf(found?.["kind"]);
        const title = textOf(found?.["title"]);
        return kind === null || title === null ? null : { kind, title };
      };
    } catch {
      return () => null;
    }
  };
  return () => (loading ??= load());
}

/** `Sources`, then one item per source in number order, each linking to its event as `[n] <kind> · <title>`. */
function sourcesNodes(sources: readonly Source[], labels: EventLabels): Node[] {
  const list = make("ul");
  list.className = "fr-sources";
  for (const source of sources) {
    const label = labels(source.id);
    const link = make("a", label === null ? `[${String(source.n)}] ${source.id}` : sourceText(source.n, label.kind, label.title));
    link.href = source.href;
    const entry = make("li");
    entry.append(link);
    list.append(entry);
  }
  const title = make("p", "Sources");
  title.className = "fr-sources-title";
  return [title, list];
}

/**
 * The model's texts with the events they cite (by id) as numbered links, numbered across the texts together, each text
 * rendered by `between(i)` first when given, and one Sources list after them all.
 */
export function citedNodes(
  texts: readonly string[],
  ids: readonly string[],
  labels: EventLabels,
  between: (i: number) => Node[] = () => [],
): Node[] {
  const cites: Citation[] = ids.map((id) => ({ id, href: eventHref(id) }));
  const { blocks, sources } = citedBlocks(texts, cites);
  return [...blocks.flatMap((textBlocks, i) => [...between(i), ...blockNodes(textBlocks)]), ...sourcesNodes(sources, labels)];
}

/** A card holding the model's text, its numbered citations and its Sources. */
export function citedCard(text: string, ids: readonly string[], labels: EventLabels): HTMLDivElement {
  const card = make("div");
  card.className = "fr-card";
  card.append(...citedNodes([text], ids, labels));
  return card;
}

// --- Refusals, failures and the status line ---

/** What a refusal or a failure means for the visitor, from its problem details. */
export function problemState(problem: Json | null): LiveState {
  const retryAt = textOf(problem?.["retryAt"]);
  const resetsAt = textOf(problem?.["resetsAt"]);
  switch (textOf(problem?.["type"])) {
    case "visitor-limit":
      return retryAt === null ? { kind: "answer_failed" } : { kind: "visitor_limit", retryAt };
    case "budget-spent":
      return resetsAt === null ? { kind: "answer_failed" } : { kind: "budget_spent", resetsAt };
    case "budget-stopped":
      return resetsAt === null ? { kind: "answer_failed" } : { kind: "budget_stopped", resetsAt };
    case "turnstile-failed":
      return { kind: "turnstile_failed" };
    case "not-configured":
      return { kind: "not_configured" };
    case "bad-request":
      return { kind: "bad_request" };
    default:
      return { kind: "answer_failed" };
  }
}

export const message = (state: LiveState): HTMLParagraphElement => make("p", liveMessage(state, options));

export async function readJson(response: Response): Promise<Json | null> {
  try {
    return objectOf(await response.json());
  } catch {
    return null;
  }
}

/** Turnstile's API once its script has loaded, or null if it never does. */
function whenTurnstile(): Promise<Turnstile | null> {
  const ready = (): Turnstile | null => {
    const api: unknown = Reflect.get(window, "turnstile");
    if (typeof api !== "object" || api === null) return null;
    const render: unknown = Reflect.get(api, "render");
    const getResponse: unknown = Reflect.get(api, "getResponse");
    const reset: unknown = Reflect.get(api, "reset");
    if (typeof render !== "function" || typeof getResponse !== "function" || typeof reset !== "function") return null;
    return {
      render: (container, settings) => textOf(Reflect.apply(render, api, [container, settings])) ?? undefined,
      getResponse: (widget) => textOf(Reflect.apply(getResponse, api, [widget])) ?? undefined,
      reset: (widget) => {
        Reflect.apply(reset, api, [widget]);
      },
    };
  };
  const now = ready();
  if (now !== null) return Promise.resolve(now);
  const script = document.getElementById("fr-turnstile-script");
  return new Promise((done) => {
    script?.addEventListener("load", () => {
      done(ready());
    });
    script?.addEventListener("error", () => {
      done(null);
    });
    if (script === null) done(null);
  });
}

/** A live page once live questions are on: re-reading the status line, and posting to a route with a Turnstile token. */
export interface Live {
  /** Reads GET /api/live/status again and says what it means in the status line. */
  refresh(): Promise<void>;
  /** Posts `body` with the widget's token, used once: the widget is reset after each request. Null when it failed. */
  post(path: string, body: Json): Promise<Response | null>;
}

/**
 * Reads GET /api/live/status and says in `status` what it means; when live questions are on, renders Turnstile's widget
 * in `container` and gives the page its Live. Null when they are off, the status line saying why.
 */
export async function startLive(status: HTMLElement, container: HTMLElement): Promise<Live | null> {
  const say = (state: LiveState): void => {
    status.textContent = liveMessage(state, options);
  };
  /** The site key when live questions are on. */
  const read = async (): Promise<string | null> => {
    let body: Json | null = null;
    try {
      body = await readJson(await fetch("/api/live/status", { headers: { accept: "application/json" } }));
    } catch {
      body = null;
    }
    if (body?.["live"] === true) {
      const left = typeof body["left"] === "number" ? body["left"] : 0;
      const retryAt = textOf(body["retryAt"]);
      say(left > 0 || retryAt === null ? { kind: "left", left } : { kind: "visitor_limit", retryAt });
      return textOf(body["siteKey"]);
    }
    const resetsAt = textOf(body?.["resetsAt"]);
    say(body?.["reason"] === "budget_spent" && resetsAt !== null ? { kind: "budget_spent", resetsAt } : { kind: "not_configured" });
    return null;
  };

  const siteKey = await read();
  if (siteKey === null) return null;
  const turnstile = await whenTurnstile();
  const widget = turnstile?.render(container, { sitekey: siteKey });
  const takeToken = (): string => (turnstile && widget !== undefined ? (turnstile.getResponse(widget) ?? "") : "");
  const resetToken = (): void => {
    if (turnstile && widget !== undefined) turnstile.reset(widget);
  };
  return {
    refresh: async () => {
      await read();
    },
    post: async (path, body) => {
      try {
        return await fetch(path, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...body, token: takeToken() }),
        });
      } catch {
        return null;
      } finally {
        resetToken();
      }
    },
  };
}
