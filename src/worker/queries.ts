// The event log's guard, pure and importing nothing so Node's own test runner runs its tests: the Durable Object runs
// only the core's fixed queries, each one SELECT or WITH statement.

/** True when `sql` is one SELECT or WITH statement: a trailing semicolon is allowed, any other is not. */
export function isOneQuery(sql: string): boolean {
  const statement = sql.trim().replace(/;\s*$/, "");
  return !statement.includes(";") && /^(select|with)\b/i.test(statement);
}
