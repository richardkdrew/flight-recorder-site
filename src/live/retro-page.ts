// The Retro page's script (ADR 0008), loaded by src/components/LiveRetro.astro and bundled by Astro onto the site's own
// origin. It calls only /api/live/* and reads /live/events.json, renders Turnstile's widget with the site key the status
// route gives, shows the step a retro is on while it runs, and shows each part of the retro's stream as it arrives, with
// each item's citations as numbered links and its own Sources list, only through textContent, never as HTML. A
// proposal's Approve or Reject is kept in this tab's sessionStorage and sent nowhere. It uses the browser's own APIs and
// no package; what it shares with the Ask page's script is in ./page-parts.
import { retroStepText } from "./messages";
import {
  citedCard,
  citedNodes,
  element,
  eventLink,
  idsOf,
  labelsOnce,
  listOf,
  make,
  message,
  modelText,
  objectOf,
  problemState,
  readJson,
  startLive,
  textOf,
  type EventLabels,
  type Json,
} from "./page-parts";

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

/** A checked retro's went-well items and causes, each with its numbered citations and its own Sources. */
function retroNodes(outcome: Json | null, labels: EventLabels): Node[] {
  if (outcome?.["kind"] === "not_enough_data") {
    return [make("p", "The published data is not enough for a retro. What it would need:"), ...modelText(textOf(outcome["needs"]) ?? "")];
  }
  const nodes: Node[] = [make("h3", "What went well")];
  for (const item of listOf(outcome?.["wentWell"])) nodes.push(citedCard(textOf(item["text"]) ?? "", idsOf(item["cites"]), labels));
  nodes.push(make("h3", "Causes"));
  const causes = listOf(outcome?.["causes"]);
  if (causes.length === 0) nodes.push(make("p", "No cause spanned two or more changes, so no proposal is drafted."));
  for (const item of causes) nodes.push(citedCard(textOf(item["text"]) ?? "", idsOf(item["cites"]), labels));
  return nodes;
}

/**
 * The proposal, its problem and its change numbered together with one Sources list, and Approve and Reject; the choice
 * stays in this tab's sessionStorage and is sent nowhere.
 */
function proposalNodes(proposal: Json, labels: EventLabels): Node[] {
  if (proposal["kind"] !== "proposal") {
    return [make("h3", "Proposal"), make("p", "No proposal: the causes are not enough to rest one on. What it would need:"), ...modelText(textOf(proposal["needs"]) ?? "")];
  }
  const title = textOf(proposal["title"]) ?? "";
  const card = make("div");
  card.className = "fr-card";
  const headings = ["The problem:", "The change:"];
  card.append(
    make("h4", title),
    ...citedNodes([textOf(proposal["problem"]) ?? "", textOf(proposal["change"]) ?? ""], idsOf(proposal["cites"]), labels, (i) => [
      make("p", headings[i] ?? ""),
    ]),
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

/**
 * Shows a retro's stream line by line as it arrives, and in `step` the step it is on: reading the record until the
 * retro's request, writing the retro until the proposal's, then drafting the proposal, until it is done or stopped. A
 * refusal or a stop shows only its message.
 */
async function runRetro(output: HTMLElement, step: HTMLElement, response: Response | null, labels: () => Promise<EventLabels>): Promise<void> {
  const type = response?.headers.get("content-type") ?? "";
  if (!response?.ok || !response.body || !type.startsWith("application/x-ndjson")) {
    step.textContent = "";
    output.replaceChildren(message(problemState(response ? await readJson(response) : null)));
    return;
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  // The retro is shown once: from its own `retro` line when one came, else from the `done` line's `retro`.
  let retroShown = false;
  const handle = async (line: Json): Promise<void> => {
    switch (line["kind"]) {
      case "facts":
        output.replaceChildren(...factsNodes(objectOf(line["facts"])));
        return;
      case "request":
        step.textContent = retroStepText(line["purpose"] === "proposal" ? "proposal" : "retro");
        return;
      case "retro": {
        const result = objectOf(line["result"]);
        if (retroShown) return;
        retroShown = true;
        output.append(...retroNodes(objectOf(result?.["value"]), await labels()));
        return;
      }
      case "done": {
        const lookup = await labels();
        const retro = objectOf(line["retro"]);
        if (retro !== null && !retroShown) {
          retroShown = true;
          output.append(...retroNodes(retro, lookup));
        }
        const proposal = objectOf(line["proposal"]);
        if (proposal !== null) output.append(...proposalNodes(proposal, lookup));
        step.textContent = "";
        return;
      }
      case "stopped":
        step.textContent = "";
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
        if (text !== "") await handle(objectOf(JSON.parse(text)) ?? {});
        end = buffer.indexOf("\n");
      }
      if (done) break;
    }
  } catch {
    output.replaceChildren(message({ kind: "answer_failed" }));
  }
  step.textContent = "";
}

async function start(): Promise<void> {
  const status = element("fr-live-status", HTMLParagraphElement);
  const block = element("fr-live-retro-start", HTMLDivElement);
  const button = element("fr-live-retro", HTMLButtonElement);
  const container = element("fr-live-turnstile", HTMLDivElement);
  const step = element("fr-live-step", HTMLParagraphElement);
  const output = element("fr-live-retro-output", HTMLDivElement);
  if (!status || !block || !button || !container || !step || !output) return;
  const labels = labelsOnce();

  const live = await startLive(status, container);
  if (live === null) return;
  block.hidden = false;

  button.addEventListener("click", () => {
    void (async () => {
      button.disabled = true;
      output.replaceChildren();
      step.textContent = retroStepText("reading");
      await runRetro(output, step, await live.post("/api/live/retro", {}), labels);
      await live.refresh();
      button.disabled = false;
    })();
  });
}

void start();
