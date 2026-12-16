// The Worker's refusals and failures, as RFC 9457 problem details (`application/problem+json`): a type, a title, the
// status, and when given, when to try again. Never a stack, and never any part of an answer.

export type ProblemType =
  | "bad-request"
  | "turnstile-failed"
  | "not-configured"
  | "visitor-limit"
  | "budget-spent"
  | "budget-stopped"
  | "answer-failed"
  | "not-found";

const PROBLEMS: Readonly<Record<ProblemType, { readonly status: number; readonly title: string }>> = {
  "bad-request": { status: 400, title: "The request is not one this route takes" },
  "turnstile-failed": { status: 403, title: "The check that you are a person did not pass" },
  "not-configured": { status: 503, title: "Live questions are off" },
  "visitor-limit": { status: 429, title: "You have used your 10 questions and retros for this hour" },
  "budget-spent": { status: 503, title: "Live questions are off for today: the day's 0.50 US dollars are spent" },
  "budget-stopped": { status: 503, title: "The answer stopped because the day's 0.50 US dollars ran out" },
  "answer-failed": { status: 502, title: "The answer could not be finished" },
  "not-found": { status: 404, title: "There is no such route" },
};

export interface Problem {
  readonly type: ProblemType;
  readonly title: string;
  readonly status: number;
  readonly retryAt?: string;
  readonly resetsAt?: string;
}

export function problem(type: ProblemType, times: { retryAt?: string; resetsAt?: string } = {}): Problem {
  return { type, ...PROBLEMS[type], ...times };
}

export function problemResponse(found: Problem): Response {
  return new Response(JSON.stringify(found), {
    status: found.status,
    headers: { "content-type": "application/problem+json", "cache-control": "no-store" },
  });
}
