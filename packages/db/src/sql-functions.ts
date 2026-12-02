import { foldTag, ItemFilterValueSchema, trimTag } from "@mycollections/core";
import type Database from "better-sqlite3";

/**
 * Registers the SQL functions queries use to compare tags as JavaScript does
 * (#403). SQLite's own `trim()` strips only U+0020 and `COLLATE NOCASE` folds
 * only ASCII, while filter values are trimmed by Zod (all Unicode whitespace):
 * a tag stored as "signed" plus an NBSP could not be found, and "CAFÉ" and
 * "café" were two tags. These run core's own functions, so the SQL and the
 * JavaScript tag rewrite agree by construction.
 *
 * - `tag_trim(x)`: core's `trimTag`.
 * - `tag_fold(x)`: core's `foldTag`.
 * - `tag_filterable(x)`: 1 when a filter could ask for `x` (the filter value
 *   schema accepts it), else 0 — so every suggested tag finds its items.
 *
 * Each returns NULL (or 0) for a value that is not text: SQLite does not
 * promise to test `"held"."type" = 'text'` first, and a throw would fail the
 * query. `directOnly` keeps them out of triggers, views, indexes and generated
 * columns: a schema object that named one would make the file unreadable to a
 * connection without them (the sqlite3 shell, a copied backup). Never use them
 * in a migration either. Results follow Node's Unicode tables, which is why
 * nothing folded is ever stored or indexed.
 */
export function registerSqlFunctions(sqlite: Database.Database): void {
  const options = { deterministic: true, directOnly: true };
  sqlite.function("tag_trim", options, (value: unknown) => (typeof value === "string" ? trimTag(value) : null));
  sqlite.function("tag_fold", options, (value: unknown) => (typeof value === "string" ? foldTag(value) : null));
  sqlite.function("tag_filterable", options, (value: unknown) =>
    typeof value === "string" && ItemFilterValueSchema.safeParse(value).success ? 1 : 0,
  );
}
