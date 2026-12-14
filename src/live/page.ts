// The live page's script (ADR 0005), loaded by src/components/LiveQuestions.astro and bundled by Astro onto the site's
// own origin. It calls only /api/live/*, renders Turnstile's widget with the site key the status route gives, and
// shows the model's text, ids and messages only through textContent, never as HTML. A proposal's Approve or Reject is
// kept in this tab's sessionStorage and sent nowhere. It uses the browser's own APIs and no package.
import { textBlocks, type Span } from "../answers";
import { liveMessage, type LiveState } from "./messages";

/** The parts of Turnstile's explicit-rendering API the page uses. */
interface Turnstile {
  render(container: HTMLElement, options: { sitekey: string }): string | undefined;
  getResponse(widget: string): string | undefined;
  reset(widget: string): void;
}

type Json = Record<string, unknown>;

const options = {
  locale: navigator.language,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

function element<T extends HTMLElement>(id: string, type: new () => T): T | null {
  const found = document.getElementById(id);
  return found instanceof type ? found : null;
}

function objectOf(value: unknown): Json | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : null;
}

function textOf(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function idsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function listOf(value: unknown): Json[] {
  return Array.isArray(value) ? value.flatMap((item: unknown): Json[] => {
    const found = objectOf(item);
    return found === null ? [] : [found];
  }) : [];
}

/** A new element with this text, set through textContent. */
function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = ""): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.textContent = text;
  return made;
}

/** A line of the model's text as nodes: plain text, <code> and <strong>, each through textContent. */
function spanNodes(spans: readonly Span[]): Node[] {
  return spans.map((span) =>
    span.kind === "code" ? make("code", span.text) : span.kind === "bold" ? make("strong", span.text) : document.createTextNode(span.text),
  );
}

/** The model's text, rendered by the site's own renderer (src/answers.ts) as paragraphs and lists. */
function modelText(text: string): Node[] {
  return textBlocks(text).map((block) => {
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

/** An event's link on the timeline, its id as the text. */
function eventLink(id: string, text = id): HTMLAnchorElement {
  const link = make("a", text);
  link.href = `/timeline/#${encodeURIComponent(id)}`;
  return link;
}

/** `Cites: ` and a link for each cited id. */
function citesLine(cites: readonly string[]): HTMLParagraphElement {
  const line = make("p", "Cites: ");
  line.className = "fr-cites";
  cites.forEach((id, i) => {
    if (i > 0) line.append(", ");
    line.append(eventLink(id));
  });
  return line;
}

/** A card holding the model's text and its citations. */
function citedCard(text: string, cites: readonly string[]): HTMLDivElement {
  const card = make("div");
  card.className = "fr-card";
  card.append(...modelText(text), citesLine(cites));
  return card;
}

/** What a refusal or a failure means for the visitor, from its problem details. */
function problemState(problem: Json | null): LiveState {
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

const message = (state: LiveState): HTMLParagraphElement => make("p", liveMessage(state, options));

async function readJson(response: Response): Promise<Json | null> {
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
    script?.addEventListener("load", () => done(ready()));
    script?.addEventListener("error", () => done(null));
    if (script === null) done(null);
  });
}

async function start(): Promise<void> {
  const status = element("fr-live-status", HTMLParagraphElement);
  const form = element("fr-live-ask", HTMLFormElement);
  const question = element("fr-live-question", HTMLTextAreaElement);
  const container = element("fr-live-turnstile", HTMLDivElement);
  const answer = element("fr-live-answer", HTMLDivElement);
  const retroButton = element("fr-live-retro", HTMLButtonElement);
  const retroOutput = element("fr-live-retro-output", HTMLDivElement);
  if (!status || !form || !question || !container || !answer || !retroButton || !retroOutput) return;
  const askButton = form.querySelector("button");

  const say = (state: LiveState): void => {
    status.textContent = liveMessage(state, options);
  };
  const busy = (yes: boolean): void => {
    if (askButton) askButton.disabled = yes;
    retroButton.disabled = yes;
  };
  const show = (yes: boolean): void => {
    form.hidden = !yes;
    retroButton.hidden = !yes;
  };

  /** Reads GET /api/live/status and says what it means; the site key when live questions are on. */
  const refresh = async (): Promise<string | null> => {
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

  const siteKey = await refresh();
  if (siteKey === null) return;
  const turnstile = await whenTurnstile();
  const widget = turnstile?.render(container, { sitekey: siteKey });
  show(true);

  /** The widget's token, used once: the widget is reset after each request. */
  const takeToken = (): string => (turnstile && widget !== undefined ? (turnstile.getResponse(widget) ?? "") : "");
  const resetToken = (): void => {
    if (turnstile && widget !== undefined) turnstile.reset(widget);
  };

  const post = async (path: string, body: Json): Promise<Response | null> => {
    try {
      return await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    } catch {
      return null;
    } finally {
      resetToken();
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void (async () => {
      busy(true);
      answer.replaceChildren(make("p", "Asking the model…"));
      const response = await post("/api/live/ask", { question: question.value, token: takeToken() });
      const body = response ? await readJson(response) : null;
      if (response?.ok && body?.["kind"] === "answer") {
        answer.replaceChildren(citedCard(textOf(body["text"]) ?? "", idsOf(body["cites"])));
      } else if (response?.ok && body?.["kind"] === "not_enough_data") {
        answer.replaceChildren(
          make("p", "The published data cannot answer this question. What it would need:"),
          ...modelText(textOf(body["needs"]) ?? ""),
        );
      } else {
        answer.replaceChildren(message(problemState(body)));
      }
      await refresh();
      busy(false);
    })();
  });

  retroButton.addEventListener("click", () => {
    void (async () => {
      busy(true);
      retroOutput.replaceChildren(make("p", "Starting the retro…"));
      await runRetro(retroOutput, await post("/api/live/retro", { token: takeToken() }));
      await refresh();
      busy(false);
    })();
  });
}

/** The changes a retro covers, from its facts line. */
function factsNodes(facts: Json | null): Node[] {
  const changes = listOf(facts?.["changes"]);
  if (changes.length === 0) return [make("p", "The retro found no accepted change to cover.")];
  const list = make("ul");
  for (const change of changes) {
    const entry = make("li", `${textOf(change["change"]) ?? "A change"}, accepted `);
    const accepted = objectOf(change["accepted"]);
    const id = textOf(accepted?.["id"]);
    entry.append(id === null ? make("span", "") : eventLink(id, textOf(accepted?.["time"]) ?? id));
    list.append(entry);
  }
  return [make("h3", "The changes it covers"), list];
}

/** A checked retro's went-well items and causes. */
function retroNodes(outcome: Json | null): Node[] {
  if (outcome?.["kind"] === "not_enough_data") {
    return [make("p", "The published data is not enough for a retro. What it would need:"), ...modelText(textOf(outcome["needs"]) ?? "")];
  }
  const nodes: Node[] = [make("h3", "What went well")];
  for (const item of listOf(outcome?.["wentWell"])) nodes.push(citedCard(textOf(item["text"]) ?? "", idsOf(item["cites"])));
  nodes.push(make("h3", "Causes"));
  const causes = listOf(outcome?.["causes"]);
  if (causes.length === 0) nodes.push(make("p", "No cause spanned two or more changes, so no proposal is drafted."));
  for (const item of causes) nodes.push(citedCard(textOf(item["text"]) ?? "", idsOf(item["cites"])));
  return nodes;
}

/** The proposal, with Approve and Reject; the choice stays in this tab's sessionStorage and is sent nowhere. */
function proposalNodes(proposal: Json): Node[] {
  if (proposal["kind"] !== "proposal") {
    return [make("h3", "Proposal"), make("p", "No proposal: the causes are not enough to rest one on. What it would need:"), ...modelText(textOf(proposal["needs"]) ?? "")];
  }
  const title = textOf(proposal["title"]) ?? "";
  const card = make("div");
  card.className = "fr-card";
  card.append(
    make("h4", title),
    make("p", "The problem:"),
    ...modelText(textOf(proposal["problem"]) ?? ""),
    make("p", "The change:"),
    ...modelText(textOf(proposal["change"]) ?? ""),
    citesLine(idsOf(proposal["cites"])),
  );
  const key = `fr-live-proposal:${title}`;
  const choice = make("p", "");
  const stored = sessionStorage.getItem(key);
  if (stored !== null) choice.textContent = `You chose: ${stored}. Your choice stays in this browser tab and is sent nowhere.`;
  const choose = (label: string) => (): void => {
    sessionStorage.setItem(key, label);
    choice.textContent = `You chose: ${label}. Your choice stays in this browser tab and is sent nowhere.`;
  };
  const approve = make("button", "Approve");
  approve.type = "button";
  approve.className = "fr-live-button";
  approve.addEventListener("click", choose("approve"));
  const reject = make("button", "Reject");
  reject.type = "button";
  reject.className = "fr-live-button";
  reject.addEventListener("click", choose("reject"));
  const buttons = make("p");
  buttons.className = "fr-live-choice";
  buttons.append(approve, " ", reject);
  card.append(buttons, choice);
  return [make("h3", "Proposal"), card];
}

/** Shows a retro's stream line by line as it arrives; a refusal or a stop shows only its message. */
async function runRetro(output: HTMLElement, response: Response | null): Promise<void> {
  const type = response?.headers.get("content-type") ?? "";
  if (!response?.ok || !response.body || !type.startsWith("application/x-ndjson")) {
    output.replaceChildren(message(problemState(response ? await readJson(response) : null)));
    return;
  }
  const progress = make("p", "");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  const handle = (line: Json): void => {
    switch (line["kind"]) {
      case "facts":
        output.replaceChildren(...factsNodes(objectOf(line["facts"])), progress);
        return;
      case "request":
        progress.textContent = line["purpose"] === "proposal" ? "Drafting a proposal…" : "Asking the model for the retro…";
        return;
      case "retro": {
        const result = objectOf(line["result"]);
        progress.before(...retroNodes(objectOf(result?.["value"])));
        return;
      }
      case "done": {
        const retro = objectOf(line["retro"]);
        if (retro !== null) progress.before(...retroNodes(retro));
        const proposal = objectOf(line["proposal"]);
        if (proposal !== null) progress.before(...proposalNodes(proposal));
        progress.remove();
        return;
      }
      case "stopped":
        output.replaceChildren(message(problemState(objectOf(line["problem"]))));
        return;
      default:
        return;
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (value !== undefined) buffer += value;
      let end = buffer.indexOf("\n");
      while (end >= 0) {
        const text = buffer.slice(0, end).trim();
        buffer = buffer.slice(end + 1);
        if (text !== "") handle(objectOf(JSON.parse(text)) ?? {});
        end = buffer.indexOf("\n");
      }
      if (done) break;
    }
  } catch {
    output.replaceChildren(message({ kind: "answer_failed" }));
  }
}

void start();
