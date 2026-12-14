// The ledger of live questions (docs/specs/live-questions.md, ADR 0006): each visitor's 10 runs an hour, the UTC day's
// 0.50 US dollars, and the figures of GET /api/live/spending. Pure and importing nothing, so Node's own test runner
// runs it directly, as it does src/timeline.ts; the Worker gives it D1, and the tests give it node:sqlite.
//
// A visitor's address is never stored: the hourly count is kept under the HMAC-SHA-256 of the address, keyed with a
// random 32-byte salt made for each UTC day and deleted, with every earlier day's visits, when the next day's is made.

/** A value a statement binds. */
export type SqlValue = string | number | null;

/** The database: runs one statement with its positional (`?`) parameters and resolves its rows. */
export interface Sql {
  run(statement: string, params?: readonly SqlValue[]): Promise<readonly Record<string, unknown>[]>;
}

/** `bytes` random bytes; the ledger calls it only to make a day's salt. */
export type Random = (bytes: number) => Uint8Array;

/** What a run is: a question or a retro. */
export type RunKind = "ask" | "retro";

/** Runs or retros one visitor may begin in any hour. */
export const VISITOR_LIMIT = 10;
/** What the site may spend on live answers in one UTC day, in US dollars, previews included. */
export const CAP_USD = 0.5;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/**
 * Amounts are kept as whole billionths of a dollar. The spec's whole millionths would round a reply's cost, such as
 * 0.0004985 US dollars, by up to half a millionth each, and ten replies could then miss their sum by more than the
 * acceptance tests allow; every price the core holds is a whole number of billionths per token, so nothing rounds.
 */
const UNITS = 1_000_000_000;
const CAP = CAP_USD * UNITS;

export interface Status {
  /** Runs the visitor may still begin this hour. */
  readonly left: number;
  /** When the visitor may begin one again, once `left` is 0; else null. */
  readonly retryAt: string | null;
  readonly spentUsd: number;
  readonly budgetLeft: number;
  /** The next UTC midnight, when the day's spending starts again. */
  readonly resetsAt: string;
}

export type Begun =
  | { readonly ok: true; readonly run: number }
  | { readonly ok: false; readonly reason: "budget_spent"; readonly resetsAt: string }
  | { readonly ok: false; readonly reason: "visitor_limit"; readonly retryAt: string };

/** The figures of GET /api/live/spending; an average is null before the first run of its kind. */
export interface Figures {
  readonly day: string;
  readonly capUsd: number;
  readonly spentTodayUsd: number;
  readonly questionsToday: number;
  readonly retrosToday: number;
  /** The UTC day of the first run, or null before any. */
  readonly since: string | null;
  readonly questions: number;
  readonly averageQuestionUsd: number | null;
  readonly retros: number;
  readonly averageRetroUsd: number | null;
  readonly cachedReplies: number;
}

export interface Ledger {
  status(address: string, now: number): Promise<Status>;
  /** Refuses once the day's budget is spent, then once the visitor has begun 10 runs in the past hour; else begins one. */
  begin(address: string, kind: RunKind, now: number): Promise<Begun>;
  /** True while the UTC day's spending is below the cap. */
  allow(now: number): Promise<boolean>;
  /** Records one reply's cost against `run`; a reply served from the cache costs nothing. */
  spend(run: number, usd: number, cached: boolean, now: number): Promise<void>;
  spending(now: number): Promise<Figures>;
}

const TABLES = [
  "CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS visits (key TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS visits_by_key ON visits (key, at)",
  // Each run, with what its replies cost; it has no visitor column.
  `CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    day TEXT NOT NULL,
    at INTEGER NOT NULL,
    spent INTEGER NOT NULL DEFAULT 0,
    replies INTEGER NOT NULL DEFAULT 0,
    cached INTEGER NOT NULL DEFAULT 0
  )`,
  "CREATE INDEX IF NOT EXISTS runs_by_day ON runs (day)",
];

/** The UTC day of `ms`, as YYYY-MM-DD. */
export function dayOf(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** The start of the UTC day of `ms`, in milliseconds. */
function startOfDay(ms: number): number {
  return Math.floor(ms / DAY) * DAY;
}

/** The next UTC midnight after `ms`, as an ISO string. */
export function nextMidnight(ms: number): string {
  return new Date(startOfDay(ms) + DAY).toISOString();
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function fromHex(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length / 2);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = Number.parseInt(text.slice(2 * i, 2 * i + 2), 16);
  return bytes;
}

/** A column read as a number; SQLite gives whole numbers back as numbers, or as bigints from some drivers. */
function numberOf(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  return 0;
}

function textOf(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

const usd = (units: number): number => units / UNITS;

/** Opens the ledger over `sql`, creating its tables if they do not exist. */
export async function openLedger(sql: Sql, random: Random): Promise<Ledger> {
  for (const statement of TABLES) await sql.run(statement);

  const first = async (statement: string, params: readonly SqlValue[]): Promise<Record<string, unknown> | undefined> =>
    (await sql.run(statement, params))[0];

  /**
   * The day's salt, made by one call to `random(32)` on the day's first use; making it deletes every earlier day's
   * salt and visits, so no earlier key is kept.
   */
  const saltOf = async (now: number): Promise<Uint8Array> => {
    const day = dayOf(now);
    const found = textOf((await first("SELECT salt FROM salts WHERE day = ?", [day]))?.["salt"]);
    if (found !== null) return fromHex(found);
    const made = hex(random(32));
    await sql.run("DELETE FROM salts WHERE day < ?", [day]);
    await sql.run("DELETE FROM visits WHERE at < ?", [startOfDay(now)]);
    // Two first uses at once both make a salt; the one stored first is the day's.
    await sql.run("INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)", [day, made]);
    const stored = textOf((await first("SELECT salt FROM salts WHERE day = ?", [day]))?.["salt"]) ?? made;
    return fromHex(stored);
  };

  /** The visitor's key for the day: the lowercase hex HMAC-SHA-256 of the address, keyed with the day's salt. */
  const keyOf = async (address: string, now: number): Promise<string> => {
    const salt = await saltOf(now);
    const key = await crypto.subtle.importKey("raw", salt, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(address));
    return hex(new Uint8Array(signature));
  };

  /** The visitor's begins in the hour up to `now`: how many, and the oldest. */
  const visits = async (key: string, now: number): Promise<{ count: number; oldest: number | null }> => {
    const row = await first("SELECT COUNT(*) AS count, MIN(at) AS oldest FROM visits WHERE key = ? AND at > ? AND at <= ?", [
      key,
      now - HOUR,
      now,
    ]);
    const count = numberOf(row?.["count"]);
    return { count, oldest: count > 0 ? numberOf(row?.["oldest"]) : null };
  };

  const spentOn = async (day: string): Promise<number> =>
    numberOf((await first("SELECT COALESCE(SUM(spent), 0) AS spent FROM runs WHERE day = ?", [day]))?.["spent"]);

  const retryAt = (oldest: number | null, now: number): string => new Date((oldest ?? now) + HOUR).toISOString();

  return {
    async status(address, now) {
      const key = await keyOf(address, now);
      const { count, oldest } = await visits(key, now);
      const left = Math.max(0, VISITOR_LIMIT - count);
      const spent = await spentOn(dayOf(now));
      return {
        left,
        retryAt: left > 0 ? null : retryAt(oldest, now),
        spentUsd: usd(spent),
        budgetLeft: usd(Math.max(0, CAP - spent)),
        resetsAt: nextMidnight(now),
      };
    },

    async begin(address, kind, now) {
      const key = await keyOf(address, now);
      if ((await spentOn(dayOf(now))) >= CAP) return { ok: false, reason: "budget_spent", resetsAt: nextMidnight(now) };
      // The count and the reservation are one statement, so two requests at once cannot both take the tenth.
      const reserved = await sql.run(
        "INSERT INTO visits (key, at) SELECT ?, ? WHERE (SELECT COUNT(*) FROM visits WHERE key = ? AND at > ? AND at <= ?) < ? RETURNING at",
        [key, now, key, now - HOUR, now, VISITOR_LIMIT],
      );
      if (reserved.length === 0) {
        const { oldest } = await visits(key, now);
        return { ok: false, reason: "visitor_limit", retryAt: retryAt(oldest, now) };
      }
      const run = await first("INSERT INTO runs (kind, day, at) VALUES (?, ?, ?) RETURNING id", [kind, dayOf(now), now]);
      return { ok: true, run: numberOf(run?.["id"]) };
    },

    async allow(now) {
      return (await spentOn(dayOf(now))) < CAP;
    },

    // A run's spending counts toward the UTC day it began on.
    async spend(run, amount, cached, _now) {
      const units = cached ? 0 : Math.max(0, Math.round(amount * UNITS));
      await sql.run("UPDATE runs SET spent = spent + ?, replies = replies + 1, cached = cached + ? WHERE id = ?", [
        units,
        cached ? 1 : 0,
        run,
      ]);
    },

    async spending(now) {
      const day = dayOf(now);
      const row = await first(
        `SELECT
          COALESCE(SUM(CASE WHEN day = ? THEN spent END), 0) AS spentToday,
          COUNT(CASE WHEN day = ? AND kind = 'ask' THEN 1 END) AS questionsToday,
          COUNT(CASE WHEN day = ? AND kind = 'retro' THEN 1 END) AS retrosToday,
          MIN(day) AS since,
          COUNT(CASE WHEN kind = 'ask' THEN 1 END) AS questions,
          COALESCE(SUM(CASE WHEN kind = 'ask' THEN spent END), 0) AS questionsSpent,
          COUNT(CASE WHEN kind = 'retro' THEN 1 END) AS retros,
          COALESCE(SUM(CASE WHEN kind = 'retro' THEN spent END), 0) AS retrosSpent,
          COALESCE(SUM(cached), 0) AS cached
        FROM runs`,
        [day, day, day],
      );
      const questions = numberOf(row?.["questions"]);
      const retros = numberOf(row?.["retros"]);
      return {
        day,
        capUsd: CAP_USD,
        spentTodayUsd: usd(numberOf(row?.["spentToday"])),
        questionsToday: numberOf(row?.["questionsToday"]),
        retrosToday: numberOf(row?.["retrosToday"]),
        since: textOf(row?.["since"]),
        questions,
        averageQuestionUsd: questions > 0 ? usd(numberOf(row?.["questionsSpent"])) / questions : null,
        retros,
        averageRetroUsd: retros > 0 ? usd(numberOf(row?.["retrosSpent"])) / retros : null,
        cachedReplies: numberOf(row?.["cached"]),
      };
    },
  };
}
