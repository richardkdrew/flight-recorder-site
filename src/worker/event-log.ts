// The published events, for the core's queries (ADR 0006): a SQLite-backed Durable Object, reached by the SHA-256 of
// the bundled data/events.jsonl, which on first use creates the same events table and indexes as Flight Recorder's
// apps/cli/src/seed.ts and inserts each line in the file's order. Its one RPC method is the core's LogReader, and it
// refuses any statement but a single read-only SELECT, which may begin with WITH; only the core's own fixed queries reach it, and no route exposes it.
import { DurableObject } from "cloudflare:workers";
import * as z from "zod";
import published from "../../data/events.jsonl";
import { isOneQuery } from "./queries";

/** The events table and its indexes, as Flight Recorder's apps/cli/src/seed.ts creates them (copied: the core does not export it). */
const SCHEMA = [
  `CREATE TABLE events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    time TEXT NOT NULL,
    type TEXT NOT NULL,
    project TEXT,
    change TEXT,
    delivery TEXT,
    source TEXT NOT NULL,
    data TEXT NOT NULL
  )`,
  "CREATE INDEX events_by_change ON events (project, change)",
  "CREATE INDEX events_by_type ON events (type)",
];

/** One line of the published data, as far as the events table holds it. */
const Line = z.object({
  id: z.string(),
  time: z.string(),
  type: z.string(),
  project: z.string().nullable(),
  change: z.string().nullable(),
  delivery: z.string().nullable(),
  source: z.string(),
  data: z.record(z.string(), z.unknown()),
});

export type SqlValue = string | number | null;

/** The bundled data/events.jsonl, which names the Durable Object that holds it. */
export const EVENTS_TEXT = published;

/** SHA-256 of `text`, in lowercase hex. */
export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class EventLog extends DurableObject {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(() => {
      this.load();
      return Promise.resolve();
    });
  }

  /** Creates the events table from the bundled file, once; a Durable Object that already holds it is left as it is. */
  private load(): void {
    const sql = this.ctx.storage.sql;
    const found = sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'events'").toArray();
    if (found.length > 0) return;
    this.ctx.storage.transactionSync(() => {
      for (const statement of SCHEMA) sql.exec(statement);
      for (const text of EVENTS_TEXT.split("\n")) {
        if (text.trim() === "") continue;
        const e = Line.parse(JSON.parse(text));
        sql.exec(
          "INSERT INTO events (id, time, type, project, change, delivery, source, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          e.id,
          e.time,
          e.type,
          e.project,
          e.change,
          e.delivery,
          e.source,
          JSON.stringify(e.data),
        );
      }
    });
  }

  /** The core's LogReader: one of its fixed, parameterised queries, and its rows. */
  all(query: string, params: SqlValue[]): Record<string, SqlValue>[] {
    if (!isOneQuery(query)) throw new Error("the event log runs only a single read-only SELECT statement");
    const rows = this.ctx.storage.sql.exec(query, ...params).toArray();
    // Every column of the events table is text or a whole number, so no row holds bytes.
    return rows.map((row) =>
      Object.fromEntries(Object.entries(row).map(([name, value]) => [name, value instanceof ArrayBuffer ? null : value])),
    );
  }
}
