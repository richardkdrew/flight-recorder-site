// The lines of /live/paid-for/'s "Measured from the ledger" list, from the figures of GET /api/live/spending. Pure and
// importing nothing, so Node's own test runner runs its tests directly (tests/spending-lines.test.ts).

/** An amount in US dollars, to the hundredth of a cent. */
export function dollars(usd: number): string {
  return `${usd.toFixed(4)} US dollars`;
}

function numberAt(figures: Record<string, unknown>, name: string): number | null {
  const value = figures[name];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

const plural = (count: number, one: string, many: string): string => `${String(count)} ${count === 1 ? one : many}`;

/** The list's lines; one line saying the ledger could not be read when `figures` is not what the route answers. */
export function spendingLines(figures: unknown): string[] {
  const unread = ["The spending ledger could not be read just now; reload the page to try again."];
  if (typeof figures !== "object" || figures === null || Array.isArray(figures)) return unread;
  const read: Record<string, unknown> = Object.fromEntries(Object.entries(figures));
  const day = typeof read["day"] === "string" ? read["day"] : null;
  const since = typeof read["since"] === "string" ? read["since"] : null;
  const cap = numberAt(read, "capUsd");
  const spent = numberAt(read, "spentTodayUsd");
  const questionsToday = numberAt(read, "questionsToday");
  const retrosToday = numberAt(read, "retrosToday");
  const questions = numberAt(read, "questions");
  const retros = numberAt(read, "retros");
  const cached = numberAt(read, "cachedReplies");
  if (day === null || cap === null || spent === null || questionsToday === null || retrosToday === null) return unread;
  if (questions === null || retros === null || cached === null) return unread;
  const average = (name: string): string => {
    const value = numberAt(read, name);
    return value === null ? "no average yet" : `${dollars(value)} each on average`;
  };
  return [
    `Today, ${day} (UTC): ${dollars(spent)} spent of the day's ${cap.toFixed(2)} US dollars.`,
    `Today: ${plural(questionsToday, "live question", "live questions")} and ${plural(retrosToday, "retro", "retros")}.`,
    since === null
      ? "No live question or retro has been run yet."
      : `Since ${since}: ${plural(questions, "live question", "live questions")}, ${average("averageQuestionUsd")}; ` +
        `${plural(retros, "retro", "retros")}, ${average("averageRetroUsd")}.`,
    `Replies served from AI Gateway's cache, at no cost: ${String(cached)}.`,
  ];
}
