import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Collection, type FieldDefinition, foldTag, type ItemFilter } from "@mycollections/core";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type DatabaseHandle, openDatabase } from "../open-database.js";

const fields: FieldDefinition[] = [
  { id: "title", type: "text", label: "Title", required: true },
  { id: "genre", type: "select", label: "Genre", required: false, options: ["Mint", "Worn"] },
  { id: "styles", type: "multiselect", label: "Styles", required: false, options: ["Foil", "Matte"] },
  { id: "tags", type: "tags", label: "Tags", required: false },
];

const NBSP = " ";
const composed = "café";
const decomposed = "café";

let handle: DatabaseHandle;
let records: Collection;

beforeEach(async () => {
  handle = await openDatabase({ path: ":memory:" });
  records = await handle.collections.create({ name: "Records", fields, isFiniteSet: false });
});

afterEach(() => {
  handle.close();
});

async function add(title: string, values: Record<string, unknown>) {
  return handle.items.create({ collectionId: records.id, fields: { title, ...values } });
}

async function titles(filters: ItemFilter[]): Promise<unknown[]> {
  return (await handle.items.listByCollection(records.id, { filters })).map((item) => item.fields.title).sort();
}

async function tagsOf(id: string): Promise<unknown> {
  return (await handle.items.getById(id, { includeDeleted: true }))?.fields.tags;
}

describe("tags compare the way the filter schema trims and folds (#403)", () => {
  it("matches a tag stored with a stray NBSP, for 'in' and 'all'", async () => {
    await add("nbsp", { tags: [`signed${NBSP}`, "mono"] });
    await add("lead", { tags: [`　signed`] });
    await add("other", { tags: ["signed copy"] });
    expect(await titles([{ field: "tags", op: "in", value: ["signed"] }])).toEqual(["lead", "nbsp"]);
    expect(await titles([{ field: "tags", op: "all", value: ["signed", "mono"] }])).toEqual(["nbsp"]);
  });

  it("matches non-ASCII capitals and the decomposed spelling of a letter", async () => {
    await add("upper", { tags: ["CAFÉ"] });
    await add("lower", { tags: [composed] });
    await add("decomposed", { tags: [decomposed] });
    await add("plural", { tags: ["cafés"] });
    expect(await titles([{ field: "tags", op: "in", value: [composed] }])).toEqual(["decomposed", "lower", "upper"]);
    expect(await titles([{ field: "tags", op: "all", value: ["Café"] }])).toEqual(["decomposed", "lower", "upper"]);
  });

  it("keeps apart tags a compatibility or full case fold would merge", async () => {
    await add("ligature", { tags: ["ﬁne"] });
    await add("sharp", { tags: ["ß"] });
    expect(await titles([{ field: "tags", op: "in", value: ["fine"] }])).toEqual([]);
    expect(await titles([{ field: "tags", op: "in", value: ["ss"] }])).toEqual([]);
  });

  it("matches a select or multiselect value stored with an NBSP, still with its case", async () => {
    await add("nbsp", { genre: `Mint${NBSP}`, styles: [`Foil${NBSP}`] });
    await add("lower", { genre: "mint", styles: ["foil"] });
    expect(await titles([{ field: "genre", op: "in", value: ["Mint"] }])).toEqual(["nbsp"]);
    expect(await titles([{ field: "styles", op: "in", value: ["Foil"] }])).toEqual(["nbsp"]);
    expect(await titles([{ field: "styles", op: "all", value: ["Foil"] }])).toEqual(["nbsp"]);
  });

  it("skips a value that is not text without failing the query", async () => {
    const now = new Date().toISOString();
    const insert = handle.sqlite.prepare(
      "INSERT INTO items (id, collection_id, status, fields, created_at, updated_at) VALUES (?, ?, 'owned', ?, ?, ?)",
    );
    for (const [title, tags] of [
      ["mixed", [1, null, true, ["CAFÉ"], composed]],
      ["number", [42]],
    ] as const) {
      insert.run(crypto.randomUUID(), records.id, JSON.stringify({ title, tags }), now, now);
    }
    expect(await titles([{ field: "tags", op: "in", value: ["CAFÉ"] }])).toEqual(["mixed"]);
    expect((await handle.items.tagValues(records.id, "tags")).values).toEqual([{ value: composed, count: 1 }]);
  });
});

describe("tag suggestions fold the same way (#403)", () => {
  it("lists CAFÉ, café and a decomposed café as one tag, in the spelling that sorts first", async () => {
    await add("a", { tags: ["CAFÉ"] });
    await add("b", { tags: [composed] });
    await add("c", { tags: [decomposed] });
    const { values } = await handle.items.tagValues(records.id, "tags");
    expect(values).toEqual([{ value: "CAFÉ", count: 3 }]);
  });

  it("lists a tag stored with an NBSP with the tag, trimmed", async () => {
    await add("a", { tags: ["signed"] });
    await add("b", { tags: [`signed${NBSP}`] });
    await add("c", { tags: [`${NBSP}Signed`] });
    const { values } = await handle.items.tagValues(records.id, "tags");
    expect(values).toEqual([{ value: "Signed", count: 3 }]);
  });

  it("finds a tag by a part of its name in any case, non-ASCII letters included", async () => {
    await add("a", { tags: ["CAFÉ", "mono"] });
    await add("b", { tags: [decomposed] });
    for (const q of ["é", "É", "caf", composed]) {
      expect((await handle.items.tagValues(records.id, "tags", { q })).values).toEqual([{ value: "CAFÉ", count: 2 }]);
    }
  });

  it("does not suggest a tag holding a lone surrogate, which rename and remove could never reach", async () => {
    await add("broken", { tags: ["a\ud800b", "\udc00", "jazz"] });
    const { values } = await handle.items.tagValues(records.id, "tags");
    expect(values).toEqual([{ value: "jazz", count: 1 }]);
  });

  it("suggests exactly the tags the filter schema accepts, judged after trimming", async () => {
    const fits = "\u{1F3B5}".repeat(200); // the schema counts characters, not UTF-16 units
    const tooLong = "\u{1F3B5}".repeat(201);
    await add("a", { tags: [fits, tooLong, "jazz\t", "x\ny", `${NBSP}${NBSP}`] });
    const { values } = await handle.items.tagValues(records.id, "tags");
    expect(values.map((entry) => entry.value).sort()).toEqual([fits, "jazz"].sort());
    expect(await titles([{ field: "tags", op: "in", value: ["jazz"] }])).toEqual(["a"]);
  });
});

describe("tag management matches the tags filters match (#403)", () => {
  it("renames every spelling of a tag, trashed items included, and leaves near names alone", async () => {
    const upper = await add("upper", { tags: ["CAFÉ", "mono"] });
    const spaced = await add("spaced", { tags: [`${decomposed}${NBSP}`] });
    const trashed = await add("trashed", { tags: [composed] });
    await handle.items.softDelete(trashed.id);
    const plural = await add("plural", { tags: ["cafés"] });

    expect(await handle.items.renameTag(records.id, "tags", composed, "Coffee")).toEqual({
      updated: 2,
      trashed: 1,
      merged: false,
    });
    expect(await tagsOf(upper.id)).toEqual(["Coffee", "mono"]);
    expect(await tagsOf(spaced.id)).toEqual(["Coffee"]);
    expect(await tagsOf(trashed.id)).toEqual(["Coffee"]);
    expect(await tagsOf(plural.id)).toEqual(["cafés"]);
  });

  it("merges into a tag already held under another spelling", async () => {
    const both = await add("both", { tags: ["CAFÉ", "Coffee"] });
    expect(await handle.items.renameTag(records.id, "tags", composed, "COFFEE")).toMatchObject({ merged: true });
    expect(await tagsOf(both.id)).toEqual(["COFFEE"]);
  });

  it("removes a tag stored with an NBSP", async () => {
    const item = await add("a", { tags: [`signed${NBSP}`, "mono"] });
    expect(await handle.items.removeTag(records.id, "tags", "Signed")).toEqual({ updated: 1, trashed: 0 });
    expect(await tagsOf(item.id)).toEqual(["mono"]);
  });
});

describe("the SQL tag functions (#403)", () => {
  it("fold exactly as core's foldTag does", () => {
    const samples = [`${NBSP}x`, " CAFÉ﻿", "İ", "ß", "Σ", decomposed, "A\u0000B", ""];
    const statement = handle.sqlite.prepare("SELECT tag_fold(?) AS folded");
    for (const sample of samples) {
      expect((statement.get(sample) as { folded: string }).folded).toBe(foldTag(sample));
    }
    expect(handle.sqlite.prepare("SELECT tag_fold(1) AS a, tag_trim(NULL) AS b").get()).toEqual({ a: null, b: null });
  });

  it("refuse to run from a view, trigger or index, which would tie the file to them", () => {
    handle.sqlite.exec("CREATE VIEW folded AS SELECT tag_fold('X') AS v");
    expect(() => handle.sqlite.prepare("SELECT * FROM folded").all()).toThrow(/unsafe use of tag_fold/);
    expect(handle.sqlite.prepare("SELECT tag_fold('X') AS v").get()).toEqual({ v: "x" });
  });

  it("leave a file the app wrote readable and writable by a connection that lacks them", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tags-403-"));
    try {
      const path = join(dir, "app.db");
      const app = await openDatabase({ path });
      const collection = await app.collections.create({ name: "Records", fields, isFiniteSet: false });
      await app.items.create({ collectionId: collection.id, fields: { title: "Dune", tags: ["CAFÉ"] } });
      app.close();

      const plain = new Database(path);
      try {
        expect(plain.prepare("SELECT count(*) AS n FROM items").get()).toEqual({ n: 1 });
        expect(() => plain.prepare("UPDATE items SET updated_at = updated_at").run()).not.toThrow();
        expect(
          plain
            .prepare(
              "SELECT count(*) AS n FROM sqlite_master WHERE instr(sql, 'tag_fold') OR instr(sql, 'tag_trim') OR instr(sql, 'tag_filterable')",
            )
            .get(),
        ).toEqual({ n: 0 });
      } finally {
        plain.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
