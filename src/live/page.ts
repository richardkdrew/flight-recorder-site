// The Ask page's script (ADR 0008), loaded by src/components/LiveQuestions.astro and bundled by Astro onto the site's
// own origin. It calls only /api/live/* and reads /live/events.json, renders Turnstile's widget with the site key the
// status route gives, fills the box from an example without asking, counts the seconds while a question runs, and shows
// the answer, its numbered citations, its Sources and the cache label only through textContent, never as HTML. It uses
// the browser's own APIs and no package; what it shares with the Retro page's script is in ./page-parts.
import { CACHED_TEXT, CANNOT_ANSWER_TEXT, readingText } from "./messages";
import {
  citedNodes,
  element,
  idsOf,
  labelsOnce,
  make,
  message,
  modelText,
  problemState,
  readJson,
  startLive,
  textOf,
} from "./page-parts";

/** The label under an answer whose every reply came from the cache. */
function cachedLabel(): HTMLParagraphElement {
  const label = make("p", CACHED_TEXT);
  label.className = "fr-live-cached";
  return label;
}

async function start(): Promise<void> {
  const status = element("fr-live-status", HTMLParagraphElement);
  const form = element("fr-live-ask", HTMLFormElement);
  const question = element("fr-live-question", HTMLTextAreaElement);
  const container = element("fr-live-turnstile", HTMLDivElement);
  const progress = element("fr-live-progress", HTMLParagraphElement);
  const answer = element("fr-live-answer", HTMLDivElement);
  if (!status || !form || !question || !container || !progress || !answer) return;
  const askButton = form.querySelector('button[type="submit"]');
  const labels = labelsOnce();

  // An example fills the box and moves focus there; it does not ask, so no run is spent by a stray click.
  for (const example of form.querySelectorAll<HTMLButtonElement>("button.fr-live-example")) {
    example.addEventListener("click", () => {
      question.value = example.textContent ?? "";
      question.focus();
    });
  }

  const live = await startLive(status, container);
  if (live === null) return;
  form.hidden = false;

  /** Shows readingText once a second until the returned function stops it; the line is not a live region. */
  const counting = (): (() => void) => {
    const started = Date.now();
    const tick = (): void => {
      progress.textContent = readingText(Math.floor((Date.now() - started) / 1000));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(timer);
      progress.textContent = "";
    };
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void (async () => {
      if (askButton instanceof HTMLButtonElement) askButton.disabled = true;
      answer.replaceChildren();
      const stop = counting();
      const response = await live.post("/api/live/ask", { question: question.value });
      const body = response ? await readJson(response) : null;
      const cached = body?.["cached"] === true ? [cachedLabel()] : [];
      if (response?.ok && body?.["kind"] === "answer") {
        const lookup = await labels();
        stop();
        answer.replaceChildren(...citedNodes([textOf(body["text"]) ?? ""], idsOf(body["cites"]), lookup), ...cached);
      } else if (response?.ok && body?.["kind"] === "not_enough_data") {
        stop();
        answer.replaceChildren(make("p", CANNOT_ANSWER_TEXT), ...modelText(textOf(body["needs"]) ?? ""), ...cached);
      } else {
        stop();
        answer.replaceChildren(message(problemState(body)));
      }
      await live.refresh();
      if (askButton instanceof HTMLButtonElement) askButton.disabled = false;
    })();
  });
}

void start();
