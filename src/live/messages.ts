// The live page's messages (docs/specs/live-questions.md, the Approach's table of messages): what a visitor reads for
// each state of live questions. Pure and importing nothing, so Node's own test runner runs it directly; the page passes
// the browser's language and time zone.

export type LiveState =
  | { readonly kind: "left"; readonly left: number }
  | { readonly kind: "visitor_limit"; readonly retryAt: string }
  | { readonly kind: "budget_spent"; readonly resetsAt: string }
  | { readonly kind: "budget_stopped"; readonly resetsAt: string }
  | { readonly kind: "turnstile_failed" }
  | { readonly kind: "not_configured" }
  // Two more the page shows that the table does not list: a question it cannot send, and a run that failed.
  | { readonly kind: "bad_request" }
  | { readonly kind: "answer_failed" };

export interface MessageOptions {
  /** A BCP 47 language tag, such as en-GB; undefined takes the runtime's own. */
  readonly locale: string | undefined;
  /** An IANA time zone, such as Pacific/Auckland; undefined takes the runtime's own. */
  readonly timeZone: string | undefined;
}

/** `iso` as HH:MM on a 24-hour clock in the given time zone. */
export function clockTime(iso: string, { locale, timeZone }: MessageOptions): string {
  const format = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    ...(timeZone === undefined ? {} : { timeZone }),
  });
  return format.format(new Date(iso));
}

/** The message for `state`. */
export function liveMessage(state: LiveState, options: MessageOptions): string {
  switch (state.kind) {
    case "left":
      return `You have ${String(state.left)} of your 10 live questions left this hour.`;
    case "visitor_limit":
      return (
        "You have used your 10 live questions for this hour. " +
        `You can ask again at ${clockTime(state.retryAt, options)}, your time.`
      );
    case "budget_spent":
      return (
        "Live questions are off for today: the site spends at most 0.50 US dollars a day on live answers, and today's is spent. " +
        `They are back at ${clockTime(state.resetsAt, options)}, your time. The prepared answers still work.`
      );
    case "budget_stopped":
      return (
        "The answer stopped because the day's 0.50 US dollars for live answers ran out, so none of it is shown. " +
        `Live questions are back at ${clockTime(state.resetsAt, options)}, your time. The prepared answers still work.`
      );
    case "turnstile_failed":
      return "The check that you are a person did not pass. Reload the page and try again.";
    case "not_configured":
      return "Live questions are off. The prepared answers still work.";
    case "bad_request":
      return "Write a question of 1 to 500 characters, then ask again.";
    case "answer_failed":
      return "The answer could not be finished, so none of it is shown. Try again, or use the prepared answers.";
  }
}
