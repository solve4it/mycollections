import {
  ITEM_FILTER_MAX_RAW_LENGTH,
  ITEM_IMPORT_MAX_ROWS,
  ITEM_SEARCH_MAX_LENGTH,
  ITEM_STATUSES,
  type ItemFilter,
  ItemImportRequestSchema,
  type ItemSort,
  type ItemStatus,
  parseItemFilters,
  parseItemSort,
} from "@mycollections/core";
import { type CheckedItemWriteResult, type DatabaseHandle, InvalidItemQueryError } from "@mycollections/db";
import type { FastifyInstance, FastifyReply } from "fastify";
import { oneWithPrimaryMedia, withPrimaryMedia } from "./item-response.js";

const createBodySchema = {
  type: "object",
  required: ["fields"],
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ITEM_STATUSES },
    fields: { type: "object" },
  },
} as const;

const updateBodySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ITEM_STATUSES },
    fields: { type: "object" },
  },
} as const;

/**
 * Query for listing items. `q` and `sort` are single strings: a repeated key
 * arrives as an array and fails validation rather than one value silently
 * winning. Both carry collection data, so the request logger strips the whole
 * query string (see logger.ts).
 */
const listQuerySchema = {
  type: "object",
  properties: {
    status: { type: "string", enum: ITEM_STATUSES },
    q: { type: "string", maxLength: ITEM_SEARCH_MAX_LENGTH },
    // A field id is free text, so allow room for one beyond the `-field:` prefix.
    sort: { type: "string", minLength: 1, maxLength: 300 },
    // A JSON array (core's ItemFilterListSchema). Capped here, before anything
    // parses it, so a crafted link cannot hand JSON.parse megabytes.
    filter: { type: "string", minLength: 1, maxLength: ITEM_FILTER_MAX_RAW_LENGTH },
  },
} as const;

const tagValuesQuerySchema = {
  type: "object",
  required: ["field"],
  properties: {
    field: { type: "string", minLength: 1, maxLength: 300 },
    q: { type: "string", maxLength: 200 },
  },
} as const;

// Tag management (#41). The tag rides in the body, not the path: tags run to
// 200 characters and Fastify's default maxParamLength is 100. Shape is checked
// here; the value rules (trim, length, control characters, no comma in a new
// name) are the repository's, answered with fixed text.
const tagName = { type: "string", minLength: 1, maxLength: 400 } as const;
const renameTagBodySchema = {
  type: "object",
  required: ["field", "from", "to"],
  additionalProperties: false,
  properties: { field: { type: "string", minLength: 1, maxLength: 300 }, from: tagName, to: tagName },
} as const;
const removeTagBodySchema = {
  type: "object",
  required: ["field", "value"],
  additionalProperties: false,
  properties: { field: { type: "string", minLength: 1, maxLength: 300 }, value: tagName },
} as const;

/**
 * A CSV import's body (#44): up to 10,000 typed rows. Fastify's default 1 MiB
 * would refuse a full-size one; this caps what a single request may buffer.
 */
const IMPORT_BODY_LIMIT = 32 * 1024 * 1024;

export async function registerItemRoutes(app: FastifyInstance, db: DatabaseHandle) {
  app.get("/api/collections/:id/items", { schema: { querystring: listQuerySchema } }, async (request, _reply) => {
    const { id } = request.params as { id: string };
    const query = request.query as { status?: string; q?: string; sort?: string; filter?: string };
    const collection = await db.collections.getById(id);
    if (!collection) throw app.httpErrors.notFound("Collection not found");
    let sort: ItemSort | undefined;
    if (query.sort !== undefined) {
      const parsed = parseItemSort(query.sort);
      // Fixed text: the sort key may be a field id, which is collection data.
      if (!parsed) throw app.httpErrors.badRequest("Invalid sort");
      sort = parsed;
    }
    let filters: ItemFilter[] | undefined;
    if (query.filter !== undefined) {
      // Only the parsed, validated value is used — never the raw JSON, and never
      // a Zod message, which can quote the input.
      const parsed = parseItemFilters(query.filter);
      if (!parsed) throw app.httpErrors.badRequest("Invalid filter");
      filters = parsed;
    }
    try {
      // biome-ignore lint/suspicious/noExplicitAny: status narrowed by Fastify schema enum
      const items = await db.items.listByCollection(id, { status: query.status as any, q: query.q, sort, filters });
      return await withPrimaryMedia(db, items);
    } catch (err) {
      // InvalidItemQueryError messages are fixed text; anything else is a 500.
      if (err instanceof InvalidItemQueryError) throw app.httpErrors.badRequest(err.message);
      throw err;
    }
  });

  app.get(
    "/api/collections/:id/tag-values",
    { schema: { querystring: tagValuesQuerySchema } },
    async (request, _reply) => {
      const { id } = request.params as { id: string };
      const { field, q } = request.query as { field: string; q?: string };
      // getById hides a trashed collection, so its tags are not reachable here.
      const collection = await db.collections.getById(id);
      if (!collection) throw app.httpErrors.notFound("Collection not found");
      try {
        return await db.items.tagValues(id, field, { q });
      } catch (err) {
        if (err instanceof InvalidItemQueryError) throw app.httpErrors.badRequest(err.message);
        throw err;
      }
    },
  );

  /**
   * Custom-method endpoints (Google AIP-136): a tag is a value inside items,
   * not a resource with an id, so neither a PATCH on a tag nor JSON Patch fits.
   * Both answer `{ updated }` and nothing that echoes the tag.
   */
  async function changeTags(
    collectionId: string,
    change: () => Promise<{ updated: number }>,
  ): Promise<{ updated: number }> {
    // getById hides a trashed collection: its tags are not changed through here.
    const collection = await db.collections.getById(collectionId);
    if (!collection) throw app.httpErrors.notFound("Collection not found");
    try {
      return await change();
    } catch (err) {
      if (err instanceof InvalidItemQueryError) throw app.httpErrors.badRequest(err.message);
      throw err;
    }
  }

  app.post("/api/collections/:id/tags/rename", { schema: { body: renameTagBodySchema } }, async (request) => {
    const { id } = request.params as { id: string };
    const { field, from, to } = request.body as { field: string; from: string; to: string };
    return changeTags(id, () => db.items.renameTag(id, field, from, to));
  });

  app.post("/api/collections/:id/tags/remove", { schema: { body: removeTagBodySchema } }, async (request) => {
    const { id } = request.params as { id: string };
    const { field, value } = request.body as { field: string; value: string };
    return changeTags(id, () => db.items.removeTag(id, field, value));
  });

  /**
   * Refuses a create or edit whose values do not fit the collection's fields
   * (#465). Fixed text and a fixed word only: never a value or a field id, both
   * the user's data.
   */
  function sendWriteResult(reply: FastifyReply, result: CheckedItemWriteResult, code: 200 | 201) {
    if (result.ok) return oneWithPrimaryMedia(db, result.item).then((item) => reply.code(code).send(item));
    if (result.reason === "collection-not-found") throw app.httpErrors.notFound("Collection not found");
    if (result.reason === "item-not-found") throw app.httpErrors.notFound("Item not found");
    return reply
      .code(400)
      .send({ statusCode: 400, error: "Bad Request", message: "Invalid item", issue: result.issue });
  }

  app.post("/api/collections/:id/items", { schema: { body: createBodySchema } }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = request.body as { status?: ItemStatus; fields: Record<string, unknown> };
    let result: CheckedItemWriteResult;
    try {
      result = db.items.createChecked({ collectionId: id, status: body.status, fields: body.fields });
    } catch {
      // Never the thrown message: Zod's lists each issue's path, which holds the
      // field id, and can quote the value — both the user's data.
      throw app.httpErrors.badRequest("Invalid item");
    }
    return sendWriteResult(reply, result, 201);
  });

  /**
   * Adds rows the browser read from a CSV file and typed with core's rules (#44).
   * All or none: one transaction, every row re-checked against the collection's
   * fields. Refusals are fixed text — a row's index and a fixed word at most —
   * because the values are the user's and the keys are the file's.
   */
  app.post(
    "/api/collections/:id/items/import",
    { schema: { body: { type: "object" } }, bodyLimit: IMPORT_BODY_LIMIT },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = request.body as { items?: unknown };
      if (Array.isArray(body.items) && body.items.length > ITEM_IMPORT_MAX_ROWS) {
        throw app.httpErrors.payloadTooLarge("Import too large");
      }
      // Never Zod's message: it quotes unknown keys and bad values.
      const parsed = ItemImportRequestSchema.safeParse(body);
      if (!parsed.success) throw app.httpErrors.badRequest("Invalid import");
      const collection = await db.collections.getById(id);
      if (!collection) throw app.httpErrors.notFound("Collection not found");
      const result = db.items.importRows(id, parsed.data.items);
      if (result.ok) return reply.code(201).send({ created: result.created });
      // Trashed between the lookup above and the transaction.
      if (result.reason === "not-found") throw app.httpErrors.notFound("Collection not found");
      return reply
        .code(400)
        .send({ statusCode: 400, error: "Bad Request", message: "Invalid row", row: result.row, issue: result.issue });
    },
  );

  app.get("/api/collections/:id/items/:itemId", async (request, _reply) => {
    const { id, itemId } = request.params as { id: string; itemId: string };
    const collection = await db.collections.getById(id);
    if (!collection) throw app.httpErrors.notFound("Collection not found");
    const item = await db.items.getById(itemId);
    if (!item || item.collectionId !== id) throw app.httpErrors.notFound("Item not found");
    return oneWithPrimaryMedia(db, item);
  });

  app.patch("/api/collections/:id/items/:itemId", { schema: { body: updateBodySchema } }, async (request, reply) => {
    const { id, itemId } = request.params as { id: string; itemId: string };
    const body = request.body as { status?: ItemStatus; fields?: Record<string, unknown> };
    // The repository reads the collection and the item, checks ownership and the
    // values, and writes, all in one transaction: a 404 or a refusal writes nothing.
    let result: CheckedItemWriteResult;
    try {
      result = db.items.updateChecked(id, itemId, { status: body.status, fields: body.fields });
    } catch {
      throw app.httpErrors.badRequest("Invalid item");
    }
    return sendWriteResult(reply, result, 200);
  });

  app.post("/api/collections/:id/items/:itemId/restore", async (request, _reply) => {
    const { id, itemId } = request.params as { id: string; itemId: string };
    // A trashed collection is unreachable here, which is the cascade rule doing its
    // job: while the parent is in the trash its items come back with it, never one
    // at a time into a collection the user cannot see.
    const collection = await db.collections.getById(id);
    if (!collection) throw app.httpErrors.notFound("Collection not found");
    const existing = await db.items.getById(itemId, { includeDeleted: true });
    if (!existing || existing.collectionId !== id) throw app.httpErrors.notFound("Item not found");
    const restored = await db.items.restore(itemId);
    if (!restored) throw app.httpErrors.notFound("Item not found in trash");
    const item = await db.items.getById(itemId);
    if (!item) throw app.httpErrors.notFound("Item not found");
    return oneWithPrimaryMedia(db, item);
  });

  app.delete("/api/collections/:id/items/:itemId", async (request, reply) => {
    const { id, itemId } = request.params as { id: string; itemId: string };
    const collection = await db.collections.getById(id);
    if (!collection) throw app.httpErrors.notFound("Collection not found");
    const existing = await db.items.getById(itemId);
    if (!existing || existing.collectionId !== id) throw app.httpErrors.notFound("Item not found");
    await db.items.softDelete(itemId);
    return reply.code(204).send();
  });
}
