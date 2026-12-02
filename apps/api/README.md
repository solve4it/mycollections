# @mycollections/api

Local Fastify API server for MyCollections. Runs on `localhost` only and is intended to be embedded in the Tauri desktop wrapper (#63).

## Security

- **Bearer token auth**: Every request (except `GET /api/health`) requires `Authorization: Bearer <token>`. The token is `API_TOKEN` when set. Otherwise, in development, it is a 256-bit token created once and kept in a `0600` file `api-token` beside the database, so it survives restarts (#241). On every start the file must be a regular file (not a symlink), owned by the server's user, with no group/other permission bits, and well-formed, or the server refuses to start, so a token planted in a shared directory is never adopted. An in-memory database gets a token for that run only. Comparison is constant-time via [`@fastify/bearer-auth`](https://github.com/fastify/fastify-bearer-auth), and the scheme name is matched case-insensitively per RFC 7235.
- **Auth by scope, not by path**: the collection, item and export routes are registered inside an encapsulated Fastify scope that owns the bearer guard, so a new route is protected by where it is registered rather than by matching an exemption list. Only `GET /api/health`, plus the Swagger UI and `POST /api/pair` in development, are registered outside it. Path-matching exemptions previously let a query string (`/api/health?probe=1`) turn a public route into a 401 and left the whole `/api/docs` prefix unauthenticated in production (#242). A request to an unknown path answers 404 without authenticating, since no handler is reachable.
- **OWASP headers**: `@fastify/helmet` applies `X-Content-Type-Options`, `Strict-Transport-Security`, `X-Frame-Options`, `X-XSS-Protection`, and a strict `Content-Security-Policy` in production.
- **CORS**: Restricted to `http://localhost:<port>` in dev mode; disabled in production (same-origin only).
- **Localhost binding**: The server binds to `127.0.0.1` by default — never exposed to the network.

## Routes

All routes require `Authorization: Bearer <token>` except `GET /api/health` and `POST /api/pair`.

| Method   | Path                                                             | Description                                                                                                                                                            |
| -------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/health`                                                    | Health check (no auth required)                                                                                                                                        |
| `POST`   | `/api/pair`                                                      | Trade a one-time pairing code for the token (no auth; development on loopback only, see [Pairing a browser](#pairing-a-browser-241))                                   |
| `GET`    | `/api/collections`                                               | List all collections, each with `itemCount` and `ownedCount` (see [Counts and progress](#counts-and-progress-42))                                                      |
| `POST`   | `/api/collections`                                               | Create a collection — a finite set may carry a target (see [A finite set's target](#a-finite-sets-target-42))                                                          |
| `GET`    | `/api/collections/:id`                                           | Get a collection                                                                                                                                                       |
| `GET`    | `/api/collections/:id/counts`                                    | A collection's live items per status: `{ total, owned, wanted, ordered }`                                                                                              |
| `PATCH`  | `/api/collections/:id`                                           | Update a collection, its field schema included (see [Editing a field schema](#editing-a-field-schema))                                                                 |
| `DELETE` | `/api/collections/:id`                                           | Soft-delete a collection                                                                                                                                               |
| `POST`   | `/api/collections/:id/restore`                                   | Restore a soft-deleted collection                                                                                                                                      |
| `GET`    | `/api/collections/:id/items`                                     | List items (`?status=owned\|wanted\|ordered`, `?q=` search, `?sort=` — see below), each with `primaryMedia`                                                            |
| `POST`   | `/api/collections/:id/items`                                     | Create an item                                                                                                                                                         |
| `POST`   | `/api/collections/:id/items/import`                              | Add up to 10,000 typed rows from a CSV import, all or none (see [Importing items from a CSV file](#importing-items-from-a-csv-file-44))                                |
| `POST`   | `/api/collections/:id/tags/rename`                               | Rename or merge a tag across the collection's items (see below)                                                                                                        |
| `POST`   | `/api/collections/:id/tags/remove`                               | Remove a tag from the collection's items                                                                                                                               |
| `GET`    | `/api/collections/:id/tag-values`                                | Tags in use in a tags field (`?field=`), for suggestions                                                                                                               |
| `GET`    | `/api/collections/:id/items/:itemId`                             | Get an item                                                                                                                                                            |
| `PATCH`  | `/api/collections/:id/items/:itemId`                             | Update an item                                                                                                                                                         |
| `DELETE` | `/api/collections/:id/items/:itemId`                             | Soft-delete an item                                                                                                                                                    |
| `POST`   | `/api/collections/:id/items/:itemId/restore`                     | Restore a soft-deleted item                                                                                                                                            |
| `GET`    | `/api/collections/:id/items/:itemId/media`                       | An item's live images in order; the first is its primary (see [Images](#images-37))                                                                                    |
| `POST`   | `/api/collections/:id/items/:itemId/media?source=`               | Upload one image as multipart field `file`; `source` is `user-attached` or `user-camera`. 201 with the image; 415, 413, 409 (50 per item) or 503 (busy, `Retry-After`) |
| `GET`    | `/api/collections/:id/items/:itemId/media/:mediaId/display`      | The display image (WebP, sandboxed CSP, `no-store`)                                                                                                                    |
| `GET`    | `/api/collections/:id/items/:itemId/media/:mediaId/thumb`        | The 480 px thumbnail, same headers                                                                                                                                     |
| `PUT`    | `/api/collections/:id/items/:itemId/media/order`                 | `{ ids }` — every live image exactly once, or 409; returns the list                                                                                                    |
| `POST`   | `/api/collections/:id/items/:itemId/media/:mediaId/make-primary` | Move an image to the front; returns the list                                                                                                                           |
| `DELETE` | `/api/collections/:id/items/:itemId/media/:mediaId`              | Soft-delete an image (files kept for Undo)                                                                                                                             |
| `POST`   | `/api/collections/:id/items/:itemId/media/:mediaId/restore`      | Put a soft-deleted image back in its slot                                                                                                                              |
| `GET`    | `/api/trash`                                                     | List what soft delete has hidden: `{ collections, items }`                                                                                                             |
| `DELETE` | `/api/trash`                                                     | Empty the trash — permanently delete everything in it; returns `{ items, collections }` counts                                                                         |
| `DELETE` | `/api/trash/items/:itemId`                                       | Permanently delete a trashed item                                                                                                                                      |
| `DELETE` | `/api/trash/collections/:id`                                     | Permanently delete a trashed collection and its items                                                                                                                  |
| `GET`    | `/api/export`                                                    | Download an export archive (`.zip`) of every collection, item and image                                                                                                |
| `GET`    | `/api/collections/:id/export`                                    | Download one live collection's archive, same format (404 if missing or trashed)                                                                                        |
| `POST`   | `/api/import`                                                    | Restore a backup (`?mode=skip` or `attach-media`); JSON answers `200` with counts, an archive `202` with its job                                                       |
| `GET`    | `/api/import/current`                                            | The running import job, or the last one to finish: `{ job }`, `null` before any                                                                                        |
| `GET`    | `/api/import/:jobId`                                             | One import job: phase, images done/total, and its summary or failure (404 once superseded or lost to a restart)                                                        |

### Searching and sorting items (#41, #42)

`GET /api/collections/:id/items` takes, all optional and combinable:

| Param    | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status` | `owned`, `wanted` or `ordered`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `q`      | Search text, at most 200 characters. Each word must prefix-match a text, select, multiselect, tags or number value (case- and accent-insensitive). Results are ranked by relevance unless `sort` is given.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `filter` | Structured filters, a JSON array (at most 2048 characters and 10 filters), ANDed — see below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sort`   | One key, JSON:API style — `-` prefix for descending: `createdAt`, `updatedAt`, `name`, `status` (#42: `status` is collected first — owned, ordered, wanted; `-status` is remaining first — wanted, ordered, owned), or `field:<fieldId>`. Empty values sort last in both directions. Ties keep the order items were added, reversed with `-` — so a descending sort is the exact reverse of its ascending one only when no value is empty (always true of `status`, `createdAt` and `updatedAt`). Without `sort`, items come in the order they were added, or by relevance when `q` has terms. Tags, multiselect and image fields cannot be sorted; that is a `400`. |

**Filters** follow the vocabulary in `packages/core/src/item-filter.ts`. Each one names a field of the collection's schema and an operator that suits its type:

| `op`    | Field types                    | `value`                   | Matches                                  |
| ------- | ------------------------------ | ------------------------- | ---------------------------------------- |
| `in`    | select, multiselect, tags      | 1–20 strings              | any of them (tags ignore case)           |
| `all`   | multiselect, tags              | 1–20 strings              | every one of them                        |
| `gte`   | number, rating, currency, date | a number, or `YYYY-MM-DD` | at or above, inclusive (dates by day)    |
| `lte`   | number, rating, currency, date | a number, or `YYYY-MM-DD` | at or below, inclusive                   |
| `eq`    | boolean                        | `true` or `false`         | exactly that — not an item with no value |
| `empty` | all of the above               | —                         | missing, `null`, `""` or `[]`            |

Text, url, email and image fields take no filters; search covers text. Stored values are compared trimmed of any Unicode whitespace, as the filter value itself is (so a value stored with a no-break space still matches); tags also ignore case, accented capitals included, and a letter's composed and decomposed spellings ("é" as one character or as "e" plus an accent) are one tag — core's `foldTag` (#403), a lowercase rather than a full case fold, so "ß" and "SS", or a dotted "İ" and "i", stay apart; a value holding a lone surrogate or a replacement character (U+FFFD) is refused, since SQLite and JavaScript read it differently; select and multiselect values keep their case; a date bound matches only stored text that starts `YYYY-MM-DD`. The 2048-character cap counts characters, not bytes: a filter full of non-ASCII text can exceed Node's 16 KB request-header limit first and be refused with a `431` before the API sees it, so the web client checks the encoded length itself. Each operator checks the stored type, so a number stored as text never passes a numeric bound. An invalid filter is a `400` "Invalid filter" (or "Unknown filter field" / "This filter does not suit this field"), never quoting the request.

`GET /api/collections/:id/tag-values?field=<id>` lists the tags in use in one tags field — `{ values: [{ value, count }], truncated }`, live items only, most used first, at most 50.

**Tag management** (#41) — a tag is a value inside items, not a resource with an id, so these are custom-method endpoints (Google AIP-136) with the tag in the body (tags run to 200 characters; Fastify's path parameters stop at 100):

| Method | Path                               | Body                  | Does                                                                                 |
| ------ | ---------------------------------- | --------------------- | ------------------------------------------------------------------------------------ |
| `POST` | `/api/collections/:id/tags/rename` | `{ field, from, to }` | Renames the tag on every item, trashed ones too; into an existing tag, the two merge |
| `POST` | `/api/collections/:id/tags/remove` | `{ field, value }`    | Takes the tag off every item, trashed ones too                                       |

Both answer `{ updated, trashed }` — live and trashed items actually changed, counted apart because the screen asks about live ones — and rename adds `merged`, whether the new name was already a tag on some item; and match tags as filters do (core's `foldTag`: Unicode whitespace trimmed, case ignored). A new name cannot contain a comma, which the item form would split into two tags. A trashed collection is a `404`; a field that is not tags, or an invalid tag, a fixed-text `400`. Renaming 50,000 items runs in one transaction of about a second, almost all of it the search index updating each row. `tag-values` also takes `q`, a part of the name, to reach tags beyond the most used fifty.

A repeated `q`, `sort` or `filter` is a `400`, never one value silently winning. Error messages are fixed text and never echo the query, and the request log records the path without its query string — search text is collection data, held to the same rule as request bodies. That includes the 404 for an unknown route, whose log line and response message name the path only.

In dev mode, OpenAPI docs are available at `GET /api/docs`.

### Creating and editing an item (#465)

`POST /api/collections/:id/items` and `PATCH /api/collections/:id/items/:itemId` check `fields` against the collection's current fields with core's `checkItemFields()` — the rules a CSV import row meets. Every key must be one of the collection's fields, every value must have its field's shape (an image field holds an `http(s)` web address, as a url field does), and every required field must be filled. Fields left out get their empty value, so a stored item has one key per field. A PATCH that sends `fields` replaces them whole; one that sends only `status` checks nothing.

An edit keeps any value it sends back exactly as stored, even one today's fields would refuse: an option since removed, a rating over a lowered maximum, a field made required later, a deleted field's key. The item form sends every field, so refusing those would leave old items impossible to edit. A multiselect may keep its old choices while the edit ticks current ones. A value the edit changes is checked.

A refusal is `400 { message: "Invalid item", issue }`, where `issue` is `invalid`, `required`, `too-long` or `unknown-field` — never a value or a field id. The collection, the item and the write share one transaction, so a refusal or a 404 writes nothing, and the fields cannot change between the check and the write.

### Importing items from a CSV file (#44)

The browser reads the CSV file, maps its columns and types each cell with core's `coerceCell()`, then sends the rows that converted: `{ items: [{ status?, fields }] }`, at most 10,000 rows in a body of at most 32 MiB. The server never re-reads strings. In one transaction, it reads the collection and re-checks every row against the collection's current fields with core's `checkImportedFields()`. Every key must be one of the collection's fields, every value must have its field's shape, and every required field must be filled. Then it adds them all, or none. Fields a row leaves out get the empty value the item form stores. A missing status is `owned`.

| Answer | When                                                                                                                                                                   |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `201`  | `{ created }`                                                                                                                                                          |
| `400`  | `Invalid import`: the body is not that shape. `Invalid row` with `row` (0-based) and `issue` (`invalid`, `required`, `too-long` or `unknown-field`): nothing was added |
| `404`  | The collection is missing or trashed                                                                                                                                   |
| `413`  | `Import too large`: more than 10,000 rows, or a body over 32 MiB                                                                                                       |

Like every other refusal, these are fixed text. They never quote a value, a field id or a key from the file. Unlike the backup import, this route does not take the one-import lock, because its rows get fresh ids just as single creates do.

### Editing a field schema

`PATCH /api/collections/:id` accepts `fields`, replacing the whole array — send the
schema you want, not a delta. Item values are stored in a JSON object keyed by field
id and are never coerced against the collection's definitions, which decides what each
edit costs:

| Edit                                                                              | Effect on existing items                                                                                                              |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Add a field                                                                       | None. Items have no value for it and render blank. `required` starts applying the next time an item is edited; nothing is backfilled. |
| Relabel, change help text, edit `select` options, `rating` max, or `currencyCode` | None.                                                                                                                                 |
| Reorder                                                                           | None — display order only.                                                                                                            |
| Remove a field                                                                    | Values stored under that id are **kept**, unrendered. They survive in `GET /api/export`.                                              |
| Change a field's type                                                             | Rejected with `400` while the collection holds any items.                                                                             |

Retyping is the one edit that would strand data — a text value under a field that
became `number` is unreadable by the new control — so it is allowed only while the
collection is empty. That count includes trashed items, because restoring one would
bring back values the new schema cannot read.

Removal keeps values rather than purging them, so a schema edit is never a mass delete.
The kept values are reachable through a JSON export, not through the UI: re-adding a
field mints a new id, so it does not re-attach to the old values.

The route reads the collection before it writes, so a rejected patch leaves nothing
behind — a `400` or `404` never persists the rest of the body.

### A finite set's target (#42)

A collection with `isFiniteSet: true` may carry `targetCount`, how many items complete
the set — a whole number from 1 to 100,000, or `null` when the size is not known yet.
Every collection in a response has the key; it is `null` unless set.

| Request                                                   | Result                                                               |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `POST` with `isFiniteSet: true, targetCount: 50`          | `201`, `targetCount: 50`                                             |
| `POST` or `PATCH` without `targetCount`                   | No target on create; on update the stored one is kept                |
| `PATCH { "targetCount": null }`                           | Clears the target; the collection stays a finite set                 |
| `PATCH { "isFiniteSet": false }`                          | Clears the target with the flag                                      |
| A target on a collection that is not, or stops being, one | `400` "targetCount requires isFiniteSet"; nothing is written         |
| `"5"`, `""`, `true`, `false`, `[5]`, `0`, `2.5`, `100001` | `400`; nothing is written — the value is never coerced into a number |

The body schema declares `targetCount` with an empty schema on purpose: Fastify's Ajv
coerces types, so `{ "type": "integer" }` would quietly turn `"5"` into 5 and `""` into
0. Zod decides it instead, in the repository, before any write.

### A collection's view (#38)

Every collection in a response carries `itemView`: `"list"` or `"grid"`, how the
collection's page lays out its items. It is `"list"` unless set. The web client switches
it with `PATCH { "itemView": "grid" }`, which changes nothing else.

| Request                                               | Result                                                 |
| ----------------------------------------------------- | ------------------------------------------------------ |
| `POST` without `itemView`                             | `201`, `itemView: "list"`                              |
| `POST` or `PATCH` with `itemView: "grid"` or `"list"` | Stored and returned                                    |
| `PATCH` without `itemView`                            | The stored view is kept                                |
| `"table"`, `"Grid"`, `""`, `null`, `true`, `["grid"]` | `400`; nothing is written — the value is never coerced |

Declared with an empty schema for the same reason as `targetCount`. It is part of the
collection, so it is in exports and restored by imports; a backup written before it
existed imports in the list view.

### Counts and progress (#42)

Counts cover live items only: a trashed item counts toward nothing, and neither does any item of a trashed collection.

`GET /api/collections` gives every collection two numbers beside its fields, both from one `GROUP BY` over all collections:

```json
{
  "id": "…",
  "name": "State quarters",
  "isFiniteSet": true,
  "targetCount": 50,
  "itemCount": 6,
  "ownedCount": 3,
  "…": "…"
}
```

| Key          | Meaning                                                               |
| ------------ | --------------------------------------------------------------------- |
| `itemCount`  | Live items, whatever their status                                     |
| `ownedCount` | Live items with `status: "owned"` — a finite set's progress numerator |

`GET /api/collections/:id/counts` answers one collection's live items per status — exactly these four keys, `total` always `owned + wanted + ordered`:

```json
{ "total": 6, "owned": 3, "wanted": 2, "ordered": 1 }
```

It answers for every live collection, finite set or not, and with zeros when nothing is live. An unknown id and a trashed collection are both a `404` "Collection not found" — the collection is looked up before anything is counted.

The API sends counts, not progress. Core's `collectionProgress(collection, ownedCount)` turns them into `{ owned, target, fraction, complete }` for a finite set with a target, and `null` otherwise: owned items are collected, wanted and ordered ones remain, `owned` is never capped ("6 of 5") and only `fraction` stops at 1.

### Trash and soft delete

`DELETE` on a collection or an item stamps `deletedAt` instead of removing the row.
Permanent deletion is a separate request to a separate path (`/api/trash/...`), so
destroying data is never one query parameter away from an everyday delete. Both purge
routes carry the "is it actually in the trash?" test inside the `DELETE` statement, so a
restore racing a purge cannot destroy a row the user has just recovered, and a live
resource answers `404` without being touched.

Nothing is purged on a timer: the trash keeps what it holds until the user empties it,
either one entry at a time or all at once with `DELETE /api/trash`. Emptying is the one
action in the app that nothing can undo, so it runs in a single transaction (it either
happens or does not) and answers with what it removed rather than a bare `204`.

**Deleting a collection does not touch its items.** No child row is stamped: a trashed
collection simply takes its contents down with it, and restoring the collection brings
back everything it held. Consequently:

- `GET /api/trash` lists a trashed collection, and lists trashed items only while their
  collection is live. Items inside a trashed collection are not offered individually —
  restoring one could only put it back somewhere the user cannot see.
- `POST /api/collections/:id/items/:itemId/restore` answers `404` while the parent
  collection is in the trash. Restore the collection instead.
- Purging a collection removes its items too, via the foreign key cascade. Emptying the
  trash removes trashed collections first for the same reason, so an item that was deleted
  individually _and_ whose collection was later deleted is removed once, not counted twice.

### Backup format

`GET /api/export`, and `GET /api/collections/:id/export` for one live collection, return an **archive** (`application/zip`, `Cache-Control: no-store`):

- `export.json`, deflated: the document below.
- `media/<itemId>/<mediaId>.webp`, stored: each image's display file. Thumbnails are rebuilt on import.

The images are read one at a time as the zip streams, so a large collection neither sits in memory nor holds many files open. A row whose file is missing on disk is left out of the archive and logged by id, so an archive never names a file it does not hold. The download name is an RFC 6266 `Content-Disposition`: an ASCII `filename` plus the collection's real name in `filename*` (RFC 5987), with control characters, quotes and path separators stripped.

`export.json` is a versioned, human-readable JSON document:

```json
{
  "version": 2,
  "exportedAt": "2026-06-14T12:00:00.000Z",
  "collections": [ /* full Collection records, incl. soft-deleted */ ],
  "items": [ /* full Item records, each carrying its collectionId */ ],
  "media": [ /* full Media records, each carrying its itemId, incl. soft-deleted */ ]
}
```

**Version 2** (#45) adds `media`, one row per image, soft-deleted ones included. The image files travel beside the document in the export archive; the document never embeds them. A version 1 document (no `media` key) is still read, as version 2 with no images. Version 2 refuses a repeated image id, and an image whose item is not in the document. Images are a version bump rather than an additive field because the top level is strict: an older app refuses an unknown top-level key instead of ignoring it.

`POST /api/import` accepts either version, and answers with counts: `collectionsImported`, `collectionsSkipped`, `itemsImported`, `itemsSkipped`, `mediaImported`, `mediaAttached`, `mediaSkipped` and `mediaOverLimit`. Every image row in the document is counted in exactly one of the four media counts. (An archive's counts arrive in its job's `summary`; see [Importing an archive](#importing-an-archive-45).) The import plans which images to bring in before anything is written: only images of items it adds, never those of an item already here, and never an id already in use. An added item holding more live images than one item may (50) refuses the whole file. The whole import runs in a single
transaction, so an invalid payload is rejected with `400` and leaves the database
untouched (no partial writes). Every refusal has the same body, `{"statusCode":400,
"error":"Bad Request","message":"Invalid import file"}`. The thrown error's message is
never sent: Zod quotes unknown key names and SQLite quotes table and constraint names,
and both come from a file someone else may have written (#45). In both modes, a
collection or item whose id already exists is left as-is, making imports idempotent and
non-destructive:

- `skip` (the default): an existing item's images are skipped along with it.
- `attach-media` (#453): an existing item also gets the archive's live images whose ids
  are free, appended after its own images (fresh positions after every row it has,
  trashed ones included), so nothing already there is reordered. Its own live images
  count against the 50-image cap; the excess is left out and counted in
  `mediaOverLimit`, not refused. Trashed archive images are not attached. The cap is
  checked again inside the transaction, so an upload that lands while the files are
  being written cannot push an item over it. A JSON body has no images, so the mode
  changes nothing there.

`replace` / `merge` modes are reserved for the future.

The document embeds full collection records, so it carries each finite set's
`targetCount`. Adding that field did not change `version`: a version 1 backup written
before it existed imports with `targetCount: null`, and an older app reading a newer
backup ignores the key. A backup in which any collection has a target but is not a
finite set is rejected whole with `400`.

## Usage

```ts
import { buildApp } from "@mycollections/api";
import { openDatabase } from "@mycollections/db";
import { randomUUID } from "node:crypto";

const db = await openDatabase({ path: "app.db" });
const token = randomUUID();
const app = await buildApp({ db, token, isDev: true });
await app.listen({ port: 3001, host: "127.0.0.1" });
```

## Pairing a browser (#241)

In development on a loopback bind with a database on disk, startup prints a one-time link:

```
Pair a browser (link valid 15 minutes): http://localhost:5173/setup#pair=<code>
```

The web app's setup screen sends the code to `POST /api/pair` as `{"code": "<code>"}` and gets `{"token": "…"}` back. The code is a 256-bit base64url string, held only in memory. It is single-use: it is retired before the response is sent, so a replay fails. It expires after 15 minutes, and only one is live at a time; after each successful pairing a fresh link is printed for the next browser. Restarting the API also mints a fresh one.

- **The code is in the fragment** (`#pair=`), which browsers never send to a server, so it reaches no access log and no `Referer`. The request log records the path, never the body.
- **Every failure is `401 {"error":"Unauthorized"}`.** A wrong, used or expired code all look the same. A wrong guess never retires the real code, so nobody can block pairing by guessing.
- **Failures share the authentication-failure throttle** ([below](#network-exposure)): a wrong, used or expired code is counted with wrong bearer tokens and delayed past the first ten. A correct code is never delayed, and a malformed request (`400`) is not counted. The code's security rests on its 256 bits, not on the throttle (#247).
- **JSON bodies only.** A `text/plain` POST, which another origin can send without a preflight, is refused with `400`. The success response carries `Cache-Control: no-store`.
- **First run opens the browser.** On the start that creates the token file (a fresh install, or the first start after upgrading), the API waits up to a minute for the web origin to answer, then opens the link with the platform opener (`open`, `xdg-open` or `explorer.exe`, spawned without a shell). The opener is handed a `0600` redirect page, `pair-<random>.html` in the data directory, never the link itself: a browser launched cold keeps its URL arguments in argv, where `ps` shows them to other users (Jupyter's `jpserver-*-open.html` does the same). The page is deleted when the browser pairs, when the code expires, or at the next start. Nothing opens on an ordinary restart, under `CI`, or with `BROWSER=none`. A missing opener or a web app that never answers just leaves the printed link to use.
- **The route does not exist** (`404`) outside development, on a non-loopback bind, or with an in-memory database. A rebinding page is refused by Host pinning before it reaches the route.

## Importing an archive (#45)

`POST /api/import` takes two kinds of body:

- **`application/json`**: a version 1 or version 2 document, up to 32 MiB, 50,000 items and 1,000 collections. A JSON body may not carry image rows, because it cannot carry their files, so a document with any is refused.
- **`application/zip`** (or `application/x-zip-compressed`, which Windows browsers use for `.zip`): an export archive, `export.json` plus `media/<itemId>/<mediaId>.webp`. Send the file itself as the body. The zip's own first bytes are checked, not the label.

The archive is treated as untrusted input:

- **Received** into `<MEDIA_DIR>/.import/` (owner-only, on the same disk as the images, emptied at every start), with bytes counted as they arrive. Over 2 GiB answers `413 {"message":"Import too large"}`. The rest of the body is read and discarded so the client sees the 413, but only up to 8 MiB past the cap; beyond that the connection is cut. An upload that sends nothing for a minute is dropped. A refused archive is removed before the response; an accepted one stays until its job ends.
- **Read** with [yauzl](https://github.com/thejoshwolfe/yauzl), trusting only the central directory, with these caps:

  | Limit          | Value          |
  | -------------- | -------------- |
  | Entries        | 2,100          |
  | Image rows     | 2,000          |
  | `export.json`  | 32 MiB         |
  | Items          | 50,000         |
  | Collections    | 1,000          |
  | Each image     | 25 MiB         |
  | Total inflated | 2 GiB + 64 MiB |

  Each size cap is checked on the declared size first and counted again while inflating. The item and collection counts are checked before the schema validates anything. Validating and inserting cost per record, so a small zip holding a huge document must not get that far: 170,000 items once blocked the server for 12 seconds and used 2.8 GB. Also refused: a deflated image inflating more than 20:1, encrypted entries, compression other than stored or deflate, and any repeated name. Images are found by the path their validated row implies, never by an entry's own name.
- **Planned before anything is written.** Images come in only with items the import adds (or, with `?mode=attach-media`, onto items already here, as above), and never under an id already in use. An added item with more than 50 live images refuses the whole archive.
- **Re-processed.** Every image goes through the same pipeline as an upload: sniff, pixel cap, re-encode, metadata stripped. Its width, height, size and type are what that produced, not what the archive claimed. Imports share the upload limiter but wait for a turn rather than get a 503.
- **Written without overwriting.** Files go first, each created exclusively, so an existing file is never replaced. Files under an id that no row names, left by a purge whose delete failed, are cleared first. Then all the rows go in one transaction. Any failure removes exactly the files this import wrote.
- **One import at a time, JSON or archive.** A second one answers `409 {"message":"Another import is in progress"}`, from the upload until the background job ends. The plan holds only while nothing else adds the items it chose to attach images to. The lock is released however the import ends.
- **Refused with fixed text.** Every refusal of the file in the request is `400 {"message":"Invalid import file"}`. A server-side failure, such as a full disk, is a generic 500.

### Background jobs (#452)

Receiving, checking, reading and planning happen inside the request, so a bad file is still refused with the answers above. The images and the transaction then run in the background: an accepted archive answers `202` with `Location: /api/import/<jobId>` and `Retry-After: 1`, and a body of the job's state:

```json
{ "id": "…", "phase": "images", "imagesDone": 0, "imagesTotal": 32, "summary": null, "failure": null }
```

- `phase` is `images` (processing and writing files), `saving` (the one transaction), then `done` with `summary` set, or `failed` with `failure` set to `invalid` (the file's fault: an image the pipeline refused, a row the database refused) or `server` (a full disk, a permission, a shutdown). A fixed word, never a message; system errors are logged with no request data.
- Poll `GET /api/import/:jobId`; running answers carry `Retry-After: 1`. Both job routes log at `warn` only, so polling adds no lines to the info log. `GET /api/import/current` answers `{ "job": … }`, the running job or the last to finish, so a reloaded page can find an import still under way.
- Job state is in memory, one slot, the latest job only. A restart forgets it (and `GET /api/import/:jobId` then answers 404): it already clears `.import/`, so a job could never resume.
- Hanging up no longer stops an import. Closing the server does: SIGTERM or SIGINT closes the app, which stops the job at its next image, removes the files it wrote, and waits for that before the database closes. A second signal exits at once. Files from a server killed outright are swept at the next start, which runs with no grace period since nothing is in flight then.

## Images (#37)

`src/media/` turns an upload into what is stored and keeps the files; `src/routes/media.ts` puts it behind the routes above.

- **Every media route** checks the collection is live, the item is live and in it, and the image belongs to that item, before it reads the upload, touches the disk or writes a row. Ids in media paths are validated as UUIDs by the route schema.
- **The upload** is the only route with a multipart parser, registered in its own scope with every limit bounded: one file part, no fields, 25 MiB. The client's file name and declared type are never read or logged. `source` rides in the query string, because a streamed form field only counts when it precedes the file.
- **Files first, then the row**, so a row never names a missing file; if the row cannot be written (the item was purged meanwhile) the files are removed.
- **Item responses** — list, get, create, PATCH, restore — carry `primaryMedia: { id, width, height } | null`, added in one helper (`routes/item-response.ts`) so no route can answer without it. It is not part of `Item`, so the JSON export is unchanged.
- **Purges** remove the files of exactly the image rows they took — diffed before and after, so an upload landing meanwhile is untouched — after the commit. Emptying the trash also takes images trashed on their own; the counts it returns are unchanged, since the trash lists items and collections only. A file that will not go is logged and left for the startup sweep.
- **In export archives** (#45): `GET /api/export` carries every image's display file; see [Backup format](#backup-format) and [Importing an archive](#importing-an-archive-45). Automated backups (#47) don't carry them yet.

- **Accepted formats** are decided by the file's own first bytes, before sharp parses anything: JPEG, PNG, GIF, WebP and AVIF. The decoded format must agree. Everything else is refused, including SVG and TIFF, which the bundled libvips _can_ read: "sharp could decode it" is not an allowlist.
- **Limits:** an upload may declare at most 50 megapixels (`MAX_INPUT_PIXELS`), which sharp checks from the header before decoding. libvips runs one thread with no operation cache, and `createJobLimiter` caps how many images are processed at once, refusing the rest with `QueueFullError` (a 503) instead of queueing without bound.
- **Output:** a WebP display image of at most 2560 px on the long edge and a 480 px thumbnail, never enlarged, with the EXIF orientation applied. Only the first frame of an animation is kept. **The upload itself is never stored.** Re-encoding is what strips EXIF (including GPS), XMP, IPTC and ICC, and `process-image.test.ts` proves it on a fixture carrying all four. Never add `keepMetadata`, `withMetadata`, `keepExif` or `keepIccProfile` to that pipeline.
- **Errors** are fixed text (`UnsupportedImageError`, `ImageTooLargeError`). sharp's own messages are never passed on, because they can quote the input.
- **Files** (`MediaStore`) are written to a temporary name in the item's own folder and renamed into place, both files or neither. Paths are built only from UUIDs and checked again at the store. The startup sweep and its 10-minute grace period are described under `MEDIA_DIR` above.
- **sharp is pinned exactly** (`0.35.5`), because it carries its own libvips, libwebp and libheif. Bump it when one of those has a CVE; libwebp's CVE-2023-4863 is the precedent.

## Configuration

| Env var       | Default                                                                                            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DB_PATH`     | `apps/api/data/app.db`                                                                             | SQLite database file path. The default is anchored to the app directory (not the current working directory), so it's the same file no matter where you launch from. The resolved path is printed on startup.                                                                                                                                                                                                                                                                       |
| `MEDIA_DIR`   | `media/` beside the database                                                                       | Where image files live (#37): `<MEDIA_DIR>/<itemId>/<mediaId>.webp` and `.thumb.webp`, owner-only (`0700`/`0600`). Relative paths are resolved against the working directory at startup, and the resolved path is printed (`Media: …`). With `DB_PATH=:memory:` and no `MEDIA_DIR`, a temporary folder is used for the run. On startup, image files the database no longer references are removed; only names the server itself creates are ever touched.                          |
| `PORT`        | `3001`                                                                                             | HTTP port. Must be an integer 0–65535; `0` asks the OS for a free port.                                                                                                                                                                                                                                                                                                                                                                                                            |
| `HOST`        | `127.0.0.1`                                                                                        | Bind address. Anything other than loopback publishes the API to the network and is refused unless `API_TOKEN` is set explicitly and is at least 32 characters.                                                                                                                                                                                                                                                                                                                     |
| `API_TOKEN`   | token file beside the database (development only)                                                  | Bearer token. Unset in development, it is read from `api-token` beside the database, which is created on first start at `0600`. Startup prints the file's path, never the token (an in-memory database's per-run token is printed). Delete the file to rotate. **Required outside development**: the token file is development-only, so nobody would know the token and every authenticated request would 401. The server refuses to start rather than bind something unusable.    |
| `NODE_ENV`    | —                                                                                                  | Set to `production` to disable Swagger UI and harden CSP                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DEV_ORIGINS` | `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:4173`, `http://127.0.0.1:4173` | **Development only.** Comma-separated browser origins the dev CORS allowlist accepts, for a web dev server on another port (a parallel worktree, two branches at once). Replaces the defaults rather than extending them; loopback origins only; empty keeps the defaults and anything else refuses to start. Never read when `NODE_ENV=production`, where CORS is off entirely. Overriding it is reported as a startup warning, since a changed allowlist is otherwise invisible. |
| `BROWSER`     | —                                                                                                  | **Development only.** `none` stops the first-run pairing link from opening a browser (the convention create-react-app uses). `CI` set to anything true does the same.                                                                                                                                                                                                                                                                                                              |

An empty value counts as unset, not as a value: `HOST=""` used to reach `app.listen()` verbatim and bind _every_ interface. Invalid configuration prints a one-line reason and exits non-zero rather than starting.

## Network exposure

The server is meant to be reachable only from the machine it runs on, and three checks keep it that way (#242). A fourth slows repeated authentication failures (#247):

- **Bind guard** — a non-loopback `HOST` refuses to start without a deliberate, long `API_TOKEN`. A token generated at startup would be printed to a console nobody is watching.
- **Host pinning** — requests whose `Host` header is not loopback are refused with `403`, which is what a DNS-rebinding page (an attacker domain resolving to `127.0.0.1`) presents; such a request is same-origin to the browser, so CORS never sees it. Reads the raw `Host` header, not `request.hostname`, which is derived from the client-supplied `X-Forwarded-Host` when `trustProxy` is on. Binding non-loopback deliberately turns this off — there is no way to know which name a LAN client will use — and logs a warning at startup.
- **CORS** — an exact-origin allowlist in development (`http://localhost:5173` / `:4173` and their `127.0.0.1` equivalents), disabled entirely in production. The previous `/^http:\/\/localhost(:\d+)?$/` trusted every port on localhost; any local process can bind a high port, and with `credentials: true` that becomes a CSRF hole the moment a cookie session replaces the bearer header. `apps/web/vite.config.ts` sets `strictPort` so the dev server cannot drift off the allowlist. The development list is configurable through `DEV_ORIGINS` (comma-separated) for a second instance on another port — a parallel worktree, two branches verified at once — which is what the hardcoded list made impossible (#327). It replaces the defaults rather than extending them, and every entry is parsed as a URL and accepted only if it is `http`/`https` on a **loopback** host with no credentials, path, query or fragment, so `http://localhost:5173.evil.example.com` and `http://evil.example.com#localhost:5173` are rejected rather than matched. Unset or empty keeps the defaults; anything else refuses to start, naming the entry. It is read only when `isDev`, and `origin` is `false` outside development regardless, so nothing here can reach production.
- **Authentication failures (#247)** — every `401` from the authenticated routes (missing header, wrong scheme, wrong length or wrong token) and from `POST /api/pair` (wrong, used or expired code) is counted in **one counter for the whole server**; on loopback every client shares an address, so a per-address counter would be one bucket anyway. The first 10 failures are answered at once, which covers typos and a stale tab's bounce to `/setup`. After that each `401` is held for 250 ms, doubling on every further failure up to 5 s (250, 500, 1000, 2000, 4000, then 5000 each). The count starts over after 15 minutes with no failure.
  - **The response is the same `401 {"error":"Unauthorized"}`, only later.** It is never `429` and carries no `Retry-After` or `X-RateLimit-*` header: the web client signs out and offers re-pairing only on a `401` (`apps/web/src/lib/api-client.ts`), so a `429` would strand a stale tab.
  - **A correct token or code is never delayed**, even mid-burst, and a success does not reset the count. `GET /api/health`, unknown paths (`404`), malformed requests (`400`) and Host-pinning refusals (`403`) are not counted.
  - **At most 32 replies are held at once**; past that a `401` goes out with no delay, so the throttle itself cannot pile up open sockets (a flood's own connections are another matter). Shutting the server down sends every held reply at once.
  - **Logging**: one warn line when failure 11 crosses the threshold, then at most one a minute while failures continue: `{"level":40,"failures":11,"delayMs":250,"method":"GET","route":"/api/collections","msg":"repeated authentication failures; delaying 401 responses"}` plus pino's `reqId`. It never includes headers, the url or the body. A browser tab still holding an old token is the usual cause. `@fastify/bearer-auth`'s own per-`401` line is logged at `debug`, so it is off at the default `info` level.
  - **This is back-pressure and a signal, not brute-force protection.** A client that gives up on a slow reply can send its next guess at once, since only failures are held. What makes guessing hopeless is the secrets: a generated device token and the pairing code are 256 bits each. An `API_TOKEN` you set yourself is only as strong as you make it — startup warns when it is shorter than 32 characters — and against a weak one the throttle is easy to get around (time out early, or keep more than 32 failures in flight).

### Refusing to start vs. warning

`resolveServerConfig()` **throws** for configuration that cannot work — an invalid `PORT`, a non-loopback `HOST` without a strong explicit token, or a missing `API_TOKEN` outside development. The entrypoint prints `Configuration error: <reason>` and exits non-zero without binding, so a broken configuration is never a server that looks healthy and answers 401 to everything (#241).

`startupWarnings()` covers the other case: configuration that is legal but likely to surprise, printed once after the server binds. Today that is a non-loopback bind, which is network-reachable and has Host pinning off, and, outside development, an `API_TOKEN` shorter than 32 characters on a loopback bind (a non-loopback bind refuses one outright). Warnings never include the token, since these lines go to stdout and to whatever collects it.
