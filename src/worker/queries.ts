// The event log's guard, pure and importing nothing so Node's own test runner runs its tests: the Durable Object runs
// only the core's fixed queries, each one SELECT statement, which may begin with a WITH clause.

/** True when `sql` is one read-only SELECT statement, perhaps after a WITH clause: a trailing semicolon is allowed, any other is not. */
export function isOneQuery(sql: string): boolean {
  const statement = sql.trim().replace(/;\s*$/, "");
  if (statement.includes(";")) return false;
  const tokens = topLevelTokens(statement);
  if (!tokens) return false;
  return mainKeyword(tokens) === "select";
}

/**
 * The statement's operation: its first word, or for a statement that begins with WITH, the word after its last common
 * table expression. SQLite allows INSERT, UPDATE, DELETE and REPLACE there, so a WITH alone does not make a read.
 * Undefined when the WITH clause is not one this guard can follow, which the guard rejects.
 */
function mainKeyword(tokens: string[]): string | undefined {
  if (tokens[0] !== "with") return tokens[0];
  let i = 1;
  if (tokens[i] === "recursive") i++;
  for (;;) {
    if (!isName(tokens[i++])) return undefined; // the table's name
    if (tokens[i] === "()") i++; // its column names
    if (tokens[i++] !== "as") return undefined;
    if (tokens[i] === "not") i++;
    if (tokens[i] === "materialized") i++;
    if (tokens[i++] !== "()") return undefined; // its own query
    if (tokens[i] !== ",") return tokens[i];
    i++;
  }
}

function isName(token: string | undefined): boolean {
  return token === "ident" || (token !== undefined && /^[a-z_][a-z0-9_$]*$/.test(token));
}

/**
 * The statement's tokens outside any parentheses: each word lower-cased, each parenthesised group as `()`, each quoted
 * name as `ident`, each string as `literal` and any other character as itself, with comments dropped.
 * Null when a string, quoted name, comment or parenthesis is left open, or a parenthesis closes that never opened.
 */
function topLevelTokens(sql: string): string[] | null {
  const tokens: string[] = [];
  let depth = 0;
  let i = 0;
  const emit = (token: string) => {
    if (depth === 0) tokens.push(token);
  };
  while (i < sql.length) {
    const c = sql.charAt(i);
    if (/\s/.test(c)) {
      i++;
    } else if (sql.startsWith("--", i)) {
      const end = sql.indexOf("\n", i);
      i = end === -1 ? sql.length : end + 1;
    } else if (sql.startsWith("/*", i)) {
      const end = sql.indexOf("*/", i + 2);
      if (end === -1) return null;
      i = end + 2;
    } else if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      for (;;) {
        const end = sql.indexOf(close, j);
        if (end === -1) return null;
        // A quote doubled inside a string or quoted name stands for itself.
        if (close !== "]" && sql.charAt(end + 1) === close) {
          j = end + 2;
          continue;
        }
        i = end + 1;
        break;
      }
      emit(c === "'" ? "literal" : "ident");
    } else if (c === "(") {
      emit("()");
      depth++;
      i++;
    } else if (c === ")") {
      if (depth === 0) return null;
      depth--;
      i++;
    } else if (/[A-Za-z0-9_$]/.test(c)) {
      let j = i + 1;
      while (j < sql.length && /[A-Za-z0-9_$]/.test(sql.charAt(j))) j++;
      emit(sql.slice(i, j).toLowerCase());
      i = j;
    } else {
      emit(c);
      i++;
    }
  }
  return depth === 0 ? tokens : null;
}
