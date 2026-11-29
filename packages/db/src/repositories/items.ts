import { randomUUID } from "node:crypto";
import {
  checkImportedFields,
  checkItemFields,
  type DeletedItem,
  type FieldDefinition,
  filterSuitsField,
  type ImportIssue,
  ITEM_FILTER_MAX_VALUE_LENGTH,
  type Item,
  type ItemCounts,
  type ItemFilter,
  ItemFilterValueSchema,
  ItemSchema,
  type ItemSort,
  type ItemStatus,
} from "@mycollections/core";
import { and, asc, desc, eq, inArray, isNotNull, isNull, type SQL, sql } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import * as schema from "../schema.js";
import type { ReadOptions } from "./collections.js";
import { stripUndefined } from "./strip-undefined.js";

type Db = BetterSQLite3Database<typeof schema>;
type ItemRow = typeof schema.items.$inferSelect;

export interface CreateItemInput {
  collectionId: string;
  status?: ItemStatus;
  fields: Record<string, unknown>;
}

/** One row of a table import (#44): typed values keyed by field id. */
export interface ImportRowInput {
  status?: ItemStatus;
  fields: Record<string, unknown>;
}

export type ImportRowsResult =
  | { ok: true; created: number }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "invalid"; row: number; issue: ImportIssue | "unknown-field" };

/**
 * A create or edit checked against the collection's fields (#465). A refusal
 * carries a fixed word, never a value or a field id: both are the user's data.
 */
export type CheckedItemWriteResult =
  | { ok: true; item: Item }
  | { ok: false; reason: "collection-not-found" }
  | { ok: false; reason: "item-not-found" }
  | { ok: false; reason: "invalid"; issue: ImportIssue | "unknown-field" };

/** A collection's live items and the owned ones among them — the dashboard's numbers (#42). */
export interface CollectionItemTally {
  total: number;
  owned: number;
}

export interface UpdateItemInput {
  status?: ItemStatus;
  fields?: Record<string, unknown>;
}

export interface ListItemsOptions extends ReadOptions {
  status?: ItemStatus;
  /** Free text; every word must prefix-match a searchable value (#41). */
  q?: string;
  /** Defaults to search rank when `q` has terms, else insertion order. */
  sort?: ItemSort;
  /** Structured filters, ANDed (#41); see `item-filter.ts` in core for the vocabulary. */
  filters?: ItemFilter[];
}

/**
 * A list query that names something the collection cannot be ordered or
 * filtered by. The message is fixed text, safe to return to a client — it never
 * echoes the field id or the query.
 */
export class InvalidItemQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidItemQueryError";
  }
}

/**
 * The FTS5 index the 0001 migration maintains, and the table giving each item
 * the stable integer key that is its FTS rowid. Declared here rather than in
 * `schema.ts` so drizzle-kit never tries to generate DDL for them — the
 * migration's triggers are their only writers.
 */
const itemsFts = sqliteTable("items_fts", { rowid: integer("rowid"), body: text("body") });
const itemsSearchKey = sqliteTable("items_search_key", { key: integer("key"), itemId: text("item_id") });

/**
 * How many schema fields, in order, the name sort looks through for a name. It
 * bounds the SQL: each field is one COALESCE argument, and SQLite refuses more
 * than 1000. A name past the hundredth field is not a name anyone set out to sort by.
 */
const NAME_SORT_MAX_FIELDS = 100;

/** One tag in use, and how many items carry it. */
export interface TagValue {
  value: string;
  count: number;
}

/** Any control character, as a GLOB pattern (NUL cannot occur in one, nor in a bound value). */
const CONTROL_CHARACTER_GLOB = "*[\u0001-\u001f\u007f]*";

/**
 * A tag as SQLite compares it in filters and suggestions — spaces trimmed (only
 * U+0020, as `trim()` does) and ASCII letters folded (as `COLLATE NOCASE`
 * does). Tag management rewrites in JavaScript, and must match exactly the tags
 * the SQL matched: JavaScript's own `trim` and `toLowerCase` reach further, and
 * would rewrite "CAFÉ" when asked for "café" — a tag the suggestions list
 * separately (#41).
 */
export function foldTag(value: string): string {
  return value.replace(/^ +| +$/g, "").replace(/[A-Z]/g, (letter) => letter.toLowerCase());
}

/**
 * What a tag rename or removal changed: live items, and trashed ones counted
 * apart — the screen's prompt counts live items, so the confirmation must too.
 */
export interface TagChange {
  updated: number;
  trashed: number;
}

/** How many tags `tagValues` suggests at most. */
export const TAG_VALUES_LIMIT = 50;

/** At most this many distinct search terms are used; the rest are ignored. */
const MAX_SEARCH_TERMS = 10;

/**
 * Turns free text into an FTS5 MATCH expression that cannot carry FTS syntax:
 * each word becomes a quoted prefix phrase (`"word"*`, inner quotes doubled),
 * and the phrases AND together. Control characters are blanked first — a NUL
 * ends the string early inside SQLite and makes MATCH throw — and words without
 * a letter or digit are dropped, since a punctuation-only phrase matches nothing.
 * Returns null when no term survives, meaning "no search".
 */
export function toMatchExpression(q: string): string | null {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control characters is the point
  const words = q.replace(/[\u0000-\u001f\u007f]/g, " ").split(/\s+/);
  const terms = [...new Set(words.filter((word) => /[\p{L}\p{N}]/u.test(word)))].slice(0, MAX_SEARCH_TERMS);
  if (terms.length === 0) return null;
  return terms.map((term) => `"${term.replaceAll('"', '""')}"*`).join(" ");
}

/**
 * A JSON path addressing one top-level key of an item's fields. Field ids are
 * free text, so the id is quoted and escaped per JSON string rules. Returns null
 * for an id holding a NUL, which SQLite's path parser cannot represent.
 */
export function fieldPath(fieldId: string): string | null {
  if (fieldId.includes("\u0000")) return null;
  return `$."${fieldId.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

const NUMERIC_FIELD_TYPES = new Set(["number", "rating", "currency"]);
const TEXT_FIELD_TYPES = new Set(["text", "url", "email", "select", "date"]);

/** The sortable value of one field, by its schema type; null for an unsortable type. */
function fieldSortValue(field: FieldDefinition, path: string): SQL | null {
  const column = schema.items.fields;
  if (NUMERIC_FIELD_TYPES.has(field.type)) {
    return sql`(CASE WHEN json_type(${column}, ${path}) IN ('integer', 'real') THEN json_extract(${column}, ${path}) END)`;
  }
  if (TEXT_FIELD_TYPES.has(field.type)) {
    return sql`(CASE WHEN json_type(${column}, ${path}) = 'text' AND json_extract(${column}, ${path}) <> '' THEN json_extract(${column}, ${path}) END)`;
  }
  if (field.type === "boolean") {
    return sql`(CASE json_type(${column}, ${path}) WHEN 'true' THEN 1 WHEN 'false' THEN 0 END)`;
  }
  return null;
}

/**
 * An item's display name in SQL: the first schema field, in schema order, whose
 * value is a non-empty string, a number or a boolean — the rule `itemLabel` in
 * the web app uses to name an item — among the first {@link NAME_SORT_MAX_FIELDS}.
 */
function nameSortValue(fields: FieldDefinition[]): SQL | null {
  const column = schema.items.fields;
  const candidates = fields.slice(0, NAME_SORT_MAX_FIELDS).flatMap((field) => {
    const path = fieldPath(field.id);
    if (path === null) return [];
    // Booleans name an item "true"/"false" in the web, so they name it here too.
    return [
      sql`CASE json_type(${column}, ${path}) WHEN 'integer' THEN json_extract(${column}, ${path}) WHEN 'real' THEN json_extract(${column}, ${path}) WHEN 'text' THEN NULLIF(json_extract(${column}, ${path}), '') WHEN 'true' THEN 'true' WHEN 'false' THEN 'false' END`,
    ];
  });
  if (candidates.length === 0) return null;
  return sql`COALESCE(${sql.join(candidates, sql`, `)}, NULL)`;
}

const BOUNDED_NUMBER_TYPES = new Set(["number", "rating", "currency"]);

/**
 * One filter as a SQL condition (#41). Three rules hold for every op, each
 * learned from the reviews before this was written:
 *
 * - **Parenthesised.** Drizzle's `and()` does not wrap raw `sql` fragments, so
 *   an `OR` inside one would escape the collection and trash conditions.
 * - **Type-guarded.** In SQLite, text sorts above every number, so a stored
 *   `"1999"` would pass `year >= 1960`; and `json_each` over a scalar yields
 *   the scalar, so a bare `"jazz"` would pass a tag test. Each op checks
 *   `json_type` first, as the sort expressions do.
 * - **Never throws.** Only paths built from the collection's own field ids
 *   reach SQL; an id that cannot be addressed is a fixed-text 400. Every
 *   `json_each` column is qualified, since it has an `id` column of its own.
 *
 * Text, url, email and image fields take no filters — search covers text.
 */
function filterCondition(filter: ItemFilter, fields: FieldDefinition[]): SQL {
  const field = fields.find((candidate) => candidate.id === filter.field);
  const path = field ? fieldPath(field.id) : null;
  if (!field || path === null) throw new InvalidItemQueryError("Unknown filter field");
  const column = schema.items.fields;
  const type = sql`json_type(${column}, ${path})`;
  const value = sql`json_extract(${column}, ${path})`;
  // The suitability rule lives in core, shared with the web client that drops
  // filters a changed schema no longer supports; the switch below only builds SQL.
  if (!filterSuitsField(filter, field.type)) throw new InvalidItemQueryError("This filter does not suit this field");

  switch (filter.op) {
    case "empty": {
      return sql`(${type} IS NULL OR ${type} = 'null' OR (${type} = 'text' AND ${value} = '') OR (${type} = 'array' AND json_array_length(${column}, ${path}) = 0))`;
    }
    case "in":
    case "all": {
      const needles = JSON.stringify(filter.value);
      if (field.type === "select" && filter.op === "in") {
        // Trimmed: filter values are trimmed, and a value another client
        // stored with stray spaces is still that value.
        return sql`(${type} = 'text' AND trim(${value}) IN (SELECT "needle"."value" FROM json_each(${needles}) AS "needle"))`;
      }
      // Tags are typed freely, so "Signed" and "signed" are one tag; multiselect
      // values are the schema's options, matched as stored.
      const collate = field.type === "tags" ? sql` COLLATE NOCASE` : sql``;
      const present = sql`EXISTS (SELECT 1 FROM json_each(${column}, ${path}) AS "held" WHERE "held"."type" = 'text' AND trim("held"."value") = "needle"."value"${collate})`;
      if (filter.op === "in") {
        return sql`(${type} = 'array' AND EXISTS (SELECT 1 FROM json_each(${needles}) AS "needle" WHERE ${present}))`;
      }
      return sql`(${type} = 'array' AND NOT EXISTS (SELECT 1 FROM json_each(${needles}) AS "needle" WHERE NOT ${present}))`;
    }
    case "gte":
    case "lte": {
      const compare = filter.op === "gte" ? sql`>=` : sql`<=`;
      if (BOUNDED_NUMBER_TYPES.has(field.type) && typeof filter.value === "number") {
        return sql`(${type} IN ('integer', 'real') AND ${value} ${compare} ${filter.value})`;
      }
      if (field.type === "date" && typeof filter.value === "string") {
        // By calendar day: a datetime another client stored is read as its date,
        // and text that does not start with a padded date ("1999", "2020-5-3")
        // is not one — compared as text it would pass bounds it should not.
        return sql`(${type} = 'text' AND ${value} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*' AND substr(${value}, 1, 10) ${compare} ${filter.value})`;
      }
      return sql`(0)`; // Unreachable: filterSuitsField matched the bound's kind to the field.
    }
    case "eq": {
      return sql`(${type} = ${filter.value ? "true" : "false"})`;
    }
  }
}

/**
 * An item's place in the status sort (#42): collected first — owned, then
 * ordered (on its way), then wanted. Rows are validated against the status enum
 * when read, so the ELSE arm is only a guard that keeps the order total.
 */
const statusRank = sql`(CASE ${schema.items.status} WHEN 'owned' THEN 0 WHEN 'ordered' THEN 1 WHEN 'wanted' THEN 2 ELSE 3 END)`;

/**
 * ORDER BY terms for a sort: empty values last whichever the direction, text
 * compared case-insensitively (ASCII only — SQLite's NOCASE does not fold é),
 * and the implicit rowid as the tie-break so equal keys keep insertion order.
 */
function orderTerms(sort: ItemSort, fields: FieldDefinition[]): SQL[] {
  const dir = sort.direction === "desc" ? sql`DESC` : sql`ASC`;
  const rowid = sql`${schema.items}.rowid ${dir}`;
  if (sort.key === "createdAt") return [sql`${schema.items.createdAt} ${dir}`, rowid];
  if (sort.key === "updatedAt") return [sql`${schema.items.updatedAt} ${dir}`, rowid];
  if (sort.key === "status") return [sql`${statusRank} ${dir}`, rowid];

  let value: SQL | null;
  if (sort.key === "name") {
    value = nameSortValue(fields);
    if (value === null) return [rowid];
  } else {
    const { fieldId } = sort;
    const field = fields.find((candidate) => candidate.id === fieldId);
    const path = field ? fieldPath(field.id) : null;
    if (!field || path === null) throw new InvalidItemQueryError("Unknown sort field");
    value = fieldSortValue(field, path);
    if (value === null) throw new InvalidItemQueryError("This field cannot be sorted");
  }
  return [sql`(${value}) IS NULL`, sql`${value} COLLATE NOCASE ${dir}`, rowid];
}

function rowToItem(row: ItemRow): Item {
  return ItemSchema.parse({
    id: row.id,
    collectionId: row.collectionId,
    status: row.status,
    fields: JSON.parse(row.fields),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  });
}

function itemToRow(item: Item): ItemRow {
  return {
    id: item.id,
    collectionId: item.collectionId,
    status: item.status,
    fields: JSON.stringify(item.fields),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    deletedAt: item.deletedAt,
  };
}

export class ItemsRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async create(input: CreateItemInput): Promise<Item> {
    const now = new Date().toISOString();
    const item = ItemSchema.parse({
      id: randomUUID(),
      collectionId: input.collectionId,
      status: input.status ?? "owned",
      fields: input.fields,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    this.#db.insert(schema.items).values(itemToRow(item)).run();
    return item;
  }

  /** Which of these ids already name an item, trashed or not (#45). */
  existingIds(ids: readonly string[]): Set<string> {
    const found = new Set<string>();
    for (let start = 0; start < ids.length; start += 500) {
      const chunk = ids.slice(start, start + 500);
      for (const row of this.#db
        .select({ id: schema.items.id })
        .from(schema.items)
        .where(inArray(schema.items.id, chunk))
        .all()) {
        found.add(row.id);
      }
    }
    return found;
  }

  /**
   * Inserts a fully-formed item (preserving its id and timestamps) for backup
   * restore. Skips the row if an item with the same id already exists, so imports
   * are idempotent and non-destructive. Synchronous so it can participate in a
   * caller's transaction. Returns whether a row was inserted.
   */
  insertImported(item: Item): boolean {
    const validated = ItemSchema.parse(item);
    const result = this.#db.insert(schema.items).values(itemToRow(validated)).onConflictDoNothing().run();
    return result.changes > 0;
  }

  /**
   * Adds rows from a table import (#44) in one transaction: all of them, or none.
   * The collection is read inside the transaction, so it cannot be trashed or have
   * its fields changed between the check and the inserts. Every row is re-checked
   * against those fields (core's `checkImportedFields`), and a refusal names only
   * the row's index and a fixed word, never a value.
   */
  importRows(collectionId: string, rows: readonly ImportRowInput[]): ImportRowsResult {
    return this.#db.transaction((tx) => {
      const collection = tx
        .select({ fields: schema.collections.fields })
        .from(schema.collections)
        .where(and(eq(schema.collections.id, collectionId), isNull(schema.collections.deletedAt)))
        .get();
      if (!collection) return { ok: false, reason: "not-found" } as const;
      const definitions = JSON.parse(collection.fields) as FieldDefinition[];
      const now = new Date().toISOString();
      // Every row is checked before the first insert, so a refusal writes nothing.
      const items: Item[] = [];
      for (const [index, row] of rows.entries()) {
        const checked = checkImportedFields(definitions, row.fields);
        if (!checked.ok) return { ok: false, reason: "invalid", row: index, issue: checked.issue } as const;
        items.push(
          ItemSchema.parse({
            id: randomUUID(),
            collectionId,
            status: row.status ?? "owned",
            fields: checked.fields,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          }),
        );
      }
      for (const item of items) tx.insert(schema.items).values(itemToRow(item)).run();
      return { ok: true, created: items.length } as const;
    });
  }

  /** A live collection's field definitions, read inside the caller's transaction. */
  #liveDefinitions(tx: Pick<Db, "select">, collectionId: string): FieldDefinition[] | null {
    const collection = tx
      .select({ fields: schema.collections.fields })
      .from(schema.collections)
      .where(and(eq(schema.collections.id, collectionId), isNull(schema.collections.deletedAt)))
      .get();
    return collection ? (JSON.parse(collection.fields) as FieldDefinition[]) : null;
  }

  /**
   * Adds one item whose fields pass core's `checkItemFields` against the live
   * collection's definitions (#465), read in the same transaction as the insert
   * so the fields cannot change between the check and the write. The API's
   * create goes through here; `create` stays unchecked for restores and tests.
   */
  createChecked(input: CreateItemInput): CheckedItemWriteResult {
    return this.#db.transaction((tx) => {
      const definitions = this.#liveDefinitions(tx, input.collectionId);
      if (!definitions) return { ok: false, reason: "collection-not-found" } as const;
      const checked = checkItemFields(definitions, input.fields);
      if (!checked.ok) return { ok: false, reason: "invalid", issue: checked.issue } as const;
      const now = new Date().toISOString();
      const item = ItemSchema.parse({
        id: randomUUID(),
        collectionId: input.collectionId,
        status: input.status ?? "owned",
        fields: checked.fields,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });
      tx.insert(schema.items).values(itemToRow(item)).run();
      return { ok: true, item } as const;
    });
  }

  /**
   * Edits a live item of a live collection (#465). Sent `fields` replace the
   * stored ones whole and are checked against the definitions, keeping any value
   * sent back as stored (see `checkItemFields`); a status-only edit checks
   * nothing. The collection, the item and the write share one transaction.
   */
  updateChecked(collectionId: string, itemId: string, patch: UpdateItemInput): CheckedItemWriteResult {
    return this.#db.transaction((tx) => {
      const definitions = this.#liveDefinitions(tx, collectionId);
      if (!definitions) return { ok: false, reason: "collection-not-found" } as const;
      const row = tx.select().from(schema.items).where(eq(schema.items.id, itemId)).get();
      if (!row || row.deletedAt !== null || row.collectionId !== collectionId) {
        return { ok: false, reason: "item-not-found" } as const;
      }
      const existing = rowToItem(row);
      let fields = existing.fields;
      if (patch.fields !== undefined) {
        const checked = checkItemFields(definitions, patch.fields, existing.fields);
        if (!checked.ok) return { ok: false, reason: "invalid", issue: checked.issue } as const;
        fields = checked.fields;
      }
      const item = ItemSchema.parse({
        ...existing,
        status: patch.status ?? existing.status,
        fields,
        updatedAt: new Date().toISOString(),
      });
      tx.update(schema.items).set(itemToRow(item)).where(eq(schema.items.id, itemId)).run();
      return { ok: true, item } as const;
    });
  }

  async getById(id: string, options: ReadOptions = {}): Promise<Item | null> {
    const row = this.#db.select().from(schema.items).where(eq(schema.items.id, id)).get();
    if (!row || (row.deletedAt !== null && !options.includeDeleted)) {
      return null;
    }
    return rowToItem(row);
  }

  /**
   * Counts live (non-deleted) items, and the owned ones among them, grouped by
   * collection in a single query (#42). Collections with no live items are
   * absent; callers treat a missing key as `{ total: 0, owned: 0 }`.
   */
  async countsByCollection(): Promise<Record<string, CollectionItemTally>> {
    const rows = this.#db
      .select({
        collectionId: schema.items.collectionId,
        total: sql<number>`count(*)`,
        owned: sql<number>`sum(${schema.items.status} = 'owned')`,
      })
      .from(schema.items)
      // Trashing a collection stamps none of its items, so a live item can sit in a trashed collection.
      .innerJoin(schema.collections, eq(schema.collections.id, schema.items.collectionId))
      .where(and(isNull(schema.items.deletedAt), isNull(schema.collections.deletedAt)))
      .groupBy(schema.items.collectionId)
      .all();
    return Object.fromEntries(rows.map((r) => [r.collectionId, { total: r.total, owned: r.owned }]));
  }

  /**
   * One collection's live items, counted per status in a single query (#42).
   * It does not check the collection exists or is live — the route does that
   * first, so a trashed collection is a 404 rather than a row of zeros.
   */
  async countsForCollection(collectionId: string): Promise<ItemCounts> {
    const status = schema.items.status;
    const row = this.#db
      .select({
        total: sql<number>`count(*)`,
        // sum() over no rows is NULL; coalesce so an empty collection reads as zeros.
        owned: sql<number>`coalesce(sum(${status} = 'owned'), 0)`,
        wanted: sql<number>`coalesce(sum(${status} = 'wanted'), 0)`,
        ordered: sql<number>`coalesce(sum(${status} = 'ordered'), 0)`,
      })
      .from(schema.items)
      .where(and(eq(schema.items.collectionId, collectionId), isNull(schema.items.deletedAt)))
      .get();
    return row ?? { total: 0, owned: 0, wanted: 0, ordered: 0 };
  }

  /**
   * Counts the items of a single collection, soft-deleted ones included. Callers
   * guarding a destructive schema change need the trash-inclusive number: a
   * trashed item can be restored, and it would come back holding values the new
   * schema can no longer read.
   */
  async countByCollectionId(collectionId: string): Promise<number> {
    const row = this.#db
      .select({ count: sql<number>`count(*)` })
      .from(schema.items)
      .where(eq(schema.items.collectionId, collectionId))
      .get();
    return row?.count ?? 0;
  }

  async listByCollection(collectionId: string, options: ListItemsOptions = {}): Promise<Item[]> {
    const conditions: SQL[] = [eq(schema.items.collectionId, collectionId)];
    if (!options.includeDeleted) {
      conditions.push(isNull(schema.items.deletedAt));
    }
    if (options.status) {
      conditions.push(eq(schema.items.status, options.status));
    }
    const match = options.q ? toMatchExpression(options.q) : null;
    if (options.filters && options.filters.length > 0) {
      const fields = this.#schemaOf(collectionId);
      for (const filter of options.filters) conditions.push(filterCondition(filter, fields));
    }

    let order: SQL[];
    if (options.sort) {
      order = orderTerms(options.sort, this.#schemaOf(collectionId));
    } else if (match !== null) {
      order = [sql`bm25(${itemsFts})`, sql`${schema.items}.rowid`];
    } else {
      order = [sql`${schema.items}.rowid`];
    }

    if (match === null) {
      const rows = this.#db
        .select()
        .from(schema.items)
        .where(and(...conditions))
        .orderBy(...order)
        .all();
      return rows.map(rowToItem);
    }
    const rows = this.#db
      .select({ item: schema.items })
      .from(schema.items)
      .innerJoin(itemsSearchKey, eq(itemsSearchKey.itemId, schema.items.id))
      .innerJoin(itemsFts, eq(itemsFts.rowid, itemsSearchKey.key))
      .where(and(...conditions, sql`${itemsFts} MATCH ${match}`))
      .orderBy(...order)
      .all();
    return rows.map((row) => rowToItem(row.item));
  }

  /**
   * The tags in use in one tags field, for suggesting them (#41): live items of
   * this collection only, counted, most used first, at most `TAG_VALUES_LIMIT`.
   * Tags compare without case, as the tag filter does, so "Signed" and "signed"
   * are one entry, shown in the spelling that sorts first. Only tags a filter
   * can ask for are suggested — trimmed, 1 to 200 characters, no control
   * characters, the rules core's filter schema applies — so every suggestion
   * finds its items.
   */
  async tagValues(
    collectionId: string,
    fieldId: string,
    options: { q?: string } = {},
  ): Promise<{ values: TagValue[]; truncated: boolean }> {
    const path = this.#tagsPath(collectionId, fieldId);
    const column = schema.items.fields;
    // A part of the name, for reaching tags beyond the most used fifty.
    const q = options.q?.trim();
    const matching = q ? sql`AND instr(lower(trim("held"."value")), lower(${q})) > 0` : sql``;
    const rows = this.#db.all<{ value: string; count: number }>(sql`
      SELECT MIN(trim("held"."value")) AS "value", count(DISTINCT ${schema.items.id}) AS "count"
      FROM ${schema.items}, json_each(${column}, ${path}) AS "held"
      WHERE ${schema.items.collectionId} = ${collectionId}
        AND ${schema.items.deletedAt} IS NULL
        AND json_type(${column}, ${path}) = 'array'
        AND "held"."type" = 'text'
        AND length(trim("held"."value")) BETWEEN 1 AND ${ITEM_FILTER_MAX_VALUE_LENGTH}
        AND "held"."value" NOT GLOB ${CONTROL_CHARACTER_GLOB}
        ${matching}
      GROUP BY trim("held"."value") COLLATE NOCASE
      ORDER BY "count" DESC, "value" COLLATE NOCASE ASC
      LIMIT ${TAG_VALUES_LIMIT + 1}
    `);
    return { values: rows.slice(0, TAG_VALUES_LIMIT), truncated: rows.length > TAG_VALUES_LIMIT };
  }

  /**
   * Renames a tag on every item of the collection that carries it — trashed
   * ones too, so a restore brings back tags consistent with the rest (#41).
   * Matching is the filter's: spaces trimmed, ASCII case ignored. Where an item
   * already holds the new name, the two merge into one, at the position of the
   * first match. Items left unchanged are not written (no reindex, no new
   * `updatedAt`). Returns how many items changed.
   */
  async renameTag(
    collectionId: string,
    fieldId: string,
    from: string,
    to: string,
  ): Promise<TagChange & { merged: boolean }> {
    const path = this.#tagsPath(collectionId, fieldId);
    const oldName = this.#tagName(from);
    const newName = this.#tagName(to);
    // The item form splits tags on commas, so a name holding one would come
    // apart into two tags the next time the item is saved.
    if (newName.includes(",")) throw new InvalidItemQueryError("A tag cannot contain a comma");
    // No early return when the names are equal: saving the spelling the list
    // shows is how a user makes it the one spelling, tidying " Signed " and
    // "signed" into it. Items already right are skipped by the rewrite.
    const match = foldTag(oldName);
    const target = foldTag(newName);
    // A merge: some item already held the new name as a tag of its own.
    let merged = false;
    const change = this.#rewriteTags(collectionId, fieldId, path, oldName, (tags) => {
      if (match !== target && tags.some((tag) => typeof tag === "string" && foldTag(tag) === target)) merged = true;
      const next: unknown[] = [];
      let placed = false;
      for (const tag of tags) {
        if (typeof tag === "string" && (foldTag(tag) === match || foldTag(tag) === target)) {
          if (!placed) next.push(newName);
          placed = true;
        } else {
          next.push(tag);
        }
      }
      return next;
    });
    return { ...change, merged };
  }

  /** Takes a tag off every item of the collection, trashed ones included (#41). */
  async removeTag(collectionId: string, fieldId: string, value: string): Promise<TagChange> {
    const path = this.#tagsPath(collectionId, fieldId);
    const name = this.#tagName(value);
    const match = foldTag(name);
    return this.#rewriteTags(collectionId, fieldId, path, name, (tags) =>
      tags.filter((tag) => !(typeof tag === "string" && foldTag(tag) === match)),
    );
  }

  /**
   * One transaction: find the items whose tags hold `needle` with the filter's
   * own SQL test, rewrite each list in JavaScript, and write back only those
   * that changed. Non-text elements stay as they are, and a value that is not
   * a list is skipped — items saved before #465, or restored from a backup, may hold any shape.
   * The update trigger reindexes each written row for search.
   */
  #rewriteTags(
    collectionId: string,
    fieldId: string,
    path: string,
    needle: string,
    rewrite: (tags: unknown[]) => unknown[],
  ): TagChange {
    const column = schema.items.fields;
    const held = sql`(json_type(${column}, ${path}) = 'array' AND EXISTS (SELECT 1 FROM json_each(${column}, ${path}) AS "held" WHERE "held"."type" = 'text' AND trim("held"."value") = ${needle} COLLATE NOCASE))`;
    return this.#db.transaction((tx) => {
      const rows = tx
        .select({ id: schema.items.id, fields: schema.items.fields, deletedAt: schema.items.deletedAt })
        .from(schema.items)
        .where(and(eq(schema.items.collectionId, collectionId), held))
        .all();
      const now = new Date().toISOString();
      let updated = 0;
      let trashed = 0;
      for (const row of rows) {
        const fields = JSON.parse(row.fields) as Record<string, unknown>;
        const tags = fields[fieldId];
        if (!Array.isArray(tags)) continue;
        const next = rewrite(tags);
        if (JSON.stringify(next) === JSON.stringify(tags)) continue;
        tx.update(schema.items)
          .set({ fields: JSON.stringify({ ...fields, [fieldId]: next }), updatedAt: now })
          .where(eq(schema.items.id, row.id))
          .run();
        if (row.deletedAt === null) updated += 1;
        else trashed += 1;
      }
      return { updated, trashed };
    });
  }

  /** The JSON path of a tags field of this collection, or a fixed-text refusal. */
  #tagsPath(collectionId: string, fieldId: string): string {
    const field = this.#schemaOf(collectionId).find((candidate) => candidate.id === fieldId);
    const path = field?.type === "tags" ? fieldPath(field.id) : null;
    if (path === null) throw new InvalidItemQueryError("Not a tags field");
    return path;
  }

  /** A tag name as filters accept it — trimmed, 1–200 characters, no control characters. */
  #tagName(value: string): string {
    const parsed = ItemFilterValueSchema.safeParse(value);
    if (!parsed.success) throw new InvalidItemQueryError("Invalid tag");
    return parsed.data;
  }

  /**
   * Rebuilds the search index from scratch. Touching every item's fields fires
   * the update trigger, which holds the one definition of what is searchable.
   */
  reindex(): void {
    this.#db.transaction((tx) => {
      tx.run(sql`DELETE FROM ${itemsFts}`);
      tx.run(sql`UPDATE ${schema.items} SET ${sql.identifier("fields")} = ${sql.identifier("fields")}`);
    });
  }

  #schemaOf(collectionId: string): FieldDefinition[] {
    const row = this.#db
      .select({ fields: schema.collections.fields })
      .from(schema.collections)
      .where(eq(schema.collections.id, collectionId))
      .get();
    return row ? (JSON.parse(row.fields) as FieldDefinition[]) : [];
  }

  /**
   * Finds non-deleted items whose custom field equals the given value, using
   * SQLite's json_extract() over the JSON fields column.
   */
  async findByFieldValue(collectionId: string, fieldId: string, value: string | number | boolean): Promise<Item[]> {
    // JSON booleans come back from json_extract() as integers.
    const compare = typeof value === "boolean" ? (value ? 1 : 0) : value;
    const path = fieldPath(fieldId);
    if (path === null) return [];
    const rows = this.#db
      .select()
      .from(schema.items)
      .where(
        and(
          eq(schema.items.collectionId, collectionId),
          isNull(schema.items.deletedAt),
          sql`json_extract(${schema.items.fields}, ${path}) = ${compare}`,
        ),
      )
      .all();
    return rows.map(rowToItem);
  }

  /**
   * Lists soft-deleted items for the trash, most recently deleted first, each
   * carrying the name of the collection it belongs to.
   *
   * Items of a soft-deleted collection are deliberately excluded: a trashed
   * collection takes its contents down with it without stamping a single child
   * row, and restoring the collection brings them all back. Listing them here
   * would offer a restore that could only put the item back inside a collection
   * the user cannot see. Ties on `deletedAt` break on id so the order is stable.
   */
  async listDeleted(): Promise<DeletedItem[]> {
    const rows = this.#db
      .select({ item: schema.items, collectionName: schema.collections.name })
      .from(schema.items)
      .innerJoin(schema.collections, eq(schema.items.collectionId, schema.collections.id))
      .where(and(isNotNull(schema.items.deletedAt), isNull(schema.collections.deletedAt)))
      .orderBy(desc(schema.items.deletedAt), asc(schema.items.id))
      .all();
    return rows.map((row) => ({ ...rowToItem(row.item), collectionName: row.collectionName }));
  }

  async update(id: string, patch: UpdateItemInput): Promise<Item | null> {
    const existing = await this.getById(id, { includeDeleted: true });
    if (!existing) {
      return null;
    }
    const updated = ItemSchema.parse({
      ...existing,
      ...stripUndefined(patch),
      id,
      updatedAt: new Date().toISOString(),
    });
    this.#db.update(schema.items).set(itemToRow(updated)).where(eq(schema.items.id, id)).run();
    return updated;
  }

  async softDelete(id: string): Promise<boolean> {
    const result = this.#db
      .update(schema.items)
      .set({ deletedAt: new Date().toISOString() })
      .where(and(eq(schema.items.id, id), isNull(schema.items.deletedAt)))
      .run();
    return result.changes > 0;
  }

  async restore(id: string): Promise<boolean> {
    const result = this.#db
      .update(schema.items)
      .set({ deletedAt: null })
      .where(and(eq(schema.items.id, id), isNotNull(schema.items.deletedAt)))
      .run();
    return result.changes > 0;
  }

  async hardDelete(id: string): Promise<boolean> {
    const result = this.#db.delete(schema.items).where(eq(schema.items.id, id)).run();
    return result.changes > 0;
  }

  /**
   * Permanently removes an item, but only while it is in the trash. The
   * `deletedAt` guard is part of the DELETE rather than a separate read, so a
   * restore racing a purge cannot destroy a row the user has just recovered.
   * Returns false for a live item, an unknown id, and an already-purged one.
   */
  async purge(id: string): Promise<boolean> {
    const result = this.#db
      .delete(schema.items)
      .where(and(eq(schema.items.id, id), isNotNull(schema.items.deletedAt)))
      .run();
    return result.changes > 0;
  }
}
