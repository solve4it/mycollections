import type { Collection, FieldDefinition } from "@mycollections/core";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type DatabaseHandle, openDatabase } from "../open-database.js";

/** Create and edit, checked against the collection's fields in the write's transaction (#465). */

const fields: FieldDefinition[] = [
  { id: "title", type: "text", label: "Title", required: true },
  { id: "grade", type: "select", label: "Grade", required: false, options: ["Mint", "Fair"] },
];

let handle: DatabaseHandle;
let collection: Collection;

beforeEach(async () => {
  handle = await openDatabase({ path: ":memory:" });
  collection = await handle.collections.create({ name: "Books", fields, isFiniteSet: false });
});

afterEach(() => {
  handle.close();
});

describe("ItemsRepository.createChecked", () => {
  it("stores one key per field, filling the ones left out, and the default status", async () => {
    const result = handle.items.createChecked({ collectionId: collection.id, fields: { title: "Dune" } });
    expect(result.ok && [result.item.status, result.item.fields]).toEqual(["owned", { title: "Dune", grade: "" }]);
    expect((await handle.items.listByCollection(collection.id)).map((item) => item.fields)).toEqual([
      { title: "Dune", grade: "" },
    ]);
  });

  it("writes nothing when a value does not fit its field, and says why in a fixed word", async () => {
    expect(
      handle.items.createChecked({ collectionId: collection.id, fields: { title: "Dune", grade: "Poor" } }),
    ).toEqual({ ok: false, reason: "invalid", issue: "invalid" });
    expect(handle.items.createChecked({ collectionId: collection.id, fields: { grade: "Mint" } })).toEqual({
      ok: false,
      reason: "invalid",
      issue: "required",
    });
    expect(handle.items.createChecked({ collectionId: collection.id, fields: { title: "Dune", shelf: "A" } })).toEqual({
      ok: false,
      reason: "invalid",
      issue: "unknown-field",
    });
    expect(await handle.items.listByCollection(collection.id)).toEqual([]);
  });

  it("refuses a collection in the trash", async () => {
    await handle.collections.softDelete(collection.id);
    expect(handle.items.createChecked({ collectionId: collection.id, fields: { title: "Dune" } })).toEqual({
      ok: false,
      reason: "collection-not-found",
    });
  });
});

describe("ItemsRepository.updateChecked", () => {
  it("keeps an old value sent back unchanged after the fields moved on, and checks a changed one", async () => {
    const item = await handle.items.create({ collectionId: collection.id, fields: { title: "Dune", grade: "Fair" } });
    await handle.collections.update(collection.id, {
      fields: [
        fields[0] as FieldDefinition,
        { ...(fields[1] as FieldDefinition), options: ["Mint"] } as FieldDefinition,
      ],
    });
    const kept = handle.items.updateChecked(collection.id, item.id, {
      status: "wanted",
      fields: { title: "Dune Messiah", grade: "Fair" },
    });
    expect(kept.ok && [kept.item.status, kept.item.fields]).toEqual([
      "wanted",
      { title: "Dune Messiah", grade: "Fair" },
    ]);
    expect(handle.items.updateChecked(collection.id, item.id, { fields: { title: "Dune", grade: "Good" } })).toEqual({
      ok: false,
      reason: "invalid",
      issue: "invalid",
    });
    expect((await handle.items.getById(item.id))?.fields).toEqual({ title: "Dune Messiah", grade: "Fair" });
  });

  it("changes only the status when no fields are sent, without checking them", async () => {
    const item = await handle.items.create({ collectionId: collection.id, fields: { title: "", grade: "Poor" } });
    const result = handle.items.updateChecked(collection.id, item.id, { status: "ordered" });
    expect(result.ok && [result.item.status, result.item.fields]).toEqual(["ordered", { title: "", grade: "Poor" }]);
  });

  it("finds no item through another collection, nor one in the trash, and writes nothing", async () => {
    const other = await handle.collections.create({ name: "Films", fields, isFiniteSet: false });
    const item = await handle.items.create({ collectionId: collection.id, fields: { title: "Dune", grade: "" } });
    expect(handle.items.updateChecked(other.id, item.id, { fields: { title: "Moved" } })).toEqual({
      ok: false,
      reason: "item-not-found",
    });
    await handle.items.softDelete(item.id);
    expect(handle.items.updateChecked(collection.id, item.id, { fields: { title: "Back" } })).toEqual({
      ok: false,
      reason: "item-not-found",
    });
    expect((await handle.items.getById(item.id, { includeDeleted: true }))?.fields.title).toBe("Dune");
  });
});
