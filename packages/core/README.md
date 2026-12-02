# @mycollections/core

Domain types, Zod schemas, and plugin host contracts shared by every workspace in the monorepo.

This is a private, pure-TypeScript package — no runtime concerns beyond [Zod](https://zod.dev) for validation. Other packages depend on it for type definitions and for boundary validation of data that crosses trust boundaries (HTTP request bodies, plugin output, persisted JSON).

## What's exported

### Domain models

| Export                                               | Purpose                                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `CollectionSchema` / `Collection`                    | A user-defined collection (records, LEGO sets, audio gear, …) and its field schema                                         |
| `TARGET_COUNT_MAX`                                   | The largest `targetCount` a finite set may declare (`100_000`)                                                             |
| `ItemViewSchema` / `ItemView` / `ITEM_VIEWS`         | `"list" \| "grid"` — how a collection's page lays out its items; see below                                                 |
| `COLLECTION_NAME_MAX` / `COLLECTION_DESCRIPTION_MAX` | The longest collection name (`120`) and description (`2000`); the API's body schema and the web forms cap at these         |
| `CollectionWithItemCount`                            | A collection as the dashboard lists it, with `itemCount` (live items) and `ownedCount` (live owned items)                  |
| `ItemCountsSchema` / `ItemCounts`                    | `{ total, owned, wanted, ordered }` — a collection's live items, counted per status                                        |
| `collectionProgress()` / `CollectionProgress`        | A finite set's progress toward its target, or `null` when there is nothing to measure — see below                          |
| `ItemSchema` / `Item`                                | A single item inside a collection                                                                                          |
| `MediaSchema` / `Media`                              | Media (currently images) attached to an item                                                                               |
| `ItemStatusSchema` / `ItemStatus` / `ITEM_STATUSES`  | `"owned" \| "wanted" \| "ordered"`                                                                                         |
| `FieldDefinitionSchema` / `FieldDefinition`          | Per-collection user-defined field schema                                                                                   |
| `BUILT_IN_FIELD_TYPES` / `BuiltInFieldType`          | The 12 built-in field types: `text, number, boolean, date, url, email, select, multiselect, rating, currency, image, tags` |

### Finite sets and their target (#42)

A collection with `isFiniteSet: true` is a set with a known end — the 50 state quarters, a LEGO wave. `targetCount` is how many items complete it: an integer from 1 to `TARGET_COUNT_MAX`, or `null` when the size is not known yet. It defaults to `null`, so documents written before the field existed (version 1 backups among them) still parse. Only a finite set may carry a target: `targetCount` set on a collection with `isFiniteSet: false` fails validation with the fixed message `targetCount requires isFiniteSet` at the `targetCount` path. The schema never coerces — `"5"`, `true` and `2.5` are all rejected.

### A collection's view (#38)

`itemView` is how the collection's page lays out its items: `"list"` (compact rows) or `"grid"` (cards led by each item's cover). It belongs to the collection, not to a browser, so the choice is the same on every device and travels in a backup. It defaults to `"list"` — the layout every collection had before the choice existed — so documents written before the field existed still parse, and `EXPORT_VERSION` stays 1. Any other value, `null` included, fails validation; the schema never coerces.

`collectionProgress(collection, ownedCount)` is the one place progress is worked out. It returns `null` unless the collection is a finite set with a target — no target means no bar, never "0 of ?". Otherwise it returns `{ owned, target, fraction, complete }`:

| Owned / target | `owned` | `fraction` | `complete` |
| -------------- | ------- | ---------- | ---------- |
| 0 of 5         | `0`     | `0`        | `false`    |
| 3 of 5         | `3`     | `0.6`      | `false`    |
| 5 of 5         | `5`     | `1`        | `true`     |
| 6 of 5         | `6`     | `1`        | `true`     |

Only owned items count toward the target ("collected"); wanted and ordered ones are what remains. `owned` is never capped, so a set holding more than its target (duplicates, variants) reports the honest "6 of 5" — only `fraction`, the share of a bar to fill, stops at 1. `complete` means owned has reached the target even while wanted items remain. Counts come from live items only: trashed items count toward nothing.

### Item list queries (#41, #42)

`item-query.ts` holds the vocabulary the API parses and the web writes into its URL. `parseItemSort()` reads one sort key, JSON:API style (`-` prefix for descending), into an `ItemSort`; `formatItemSort()` is its inverse; anything else parses to `null`.

| Key               | Ascending                                                                    | Descending (`-`)                           |
| ----------------- | ---------------------------------------------------------------------------- | ------------------------------------------ |
| `createdAt`       | Oldest first                                                                 | Newest first                               |
| `updatedAt`       | Least recently updated first                                                 | Most recently updated first                |
| `name`            | The item's display name, A to Z                                              | Z to A                                     |
| `status`          | Collected first: owned, ordered, wanted                                      | Still to get first: wanted, ordered, owned |
| `field:<fieldId>` | One schema field's value (`isSortableFieldType()` says which types can sort) | Reversed                                   |

Items that compare equal keep insertion order in the sort's own direction, so a descending key reverses ties too. Empty values sort last in both directions, which makes a descending `name` or field sort the exact reverse of its ascending one only when no value is empty; `status`, `createdAt` and `updatedAt` are never empty. So `-status` lists wanted items newest first, not merely wanted before owned.

`tag-fold.ts` says how tags compare (#403). `trimTag()` is `String.prototype.trim`, the trim Zod applies to a filter value. `foldTag()` trims, lowercases regardless of locale, and NFC-normalizes, so "CAFÉ", "café" and a decomposed "café" are one tag, while "ﬁ" and "fi", or "ß" and "SS", stay apart. The database runs these same functions from SQL, and the web's tag manager uses `foldTag`, so every layer agrees on which tags are the same.

### Importing items from a table (#44)

`item-import.ts` holds the one set of rules the CSV import uses in two places: the browser turns each cell into a typed value for its preview with `coerceCell()`, and the API re-checks the typed rows it receives with `checkImportedFields()`. The server never re-reads strings, so the preview and the import cannot disagree. `checkItemFields()` is the same check for a single create or edit (#465); given the item's stored fields, it keeps any value an edit sends back unchanged, so an item saved under older fields stays editable.

| Field type      | A cell is read as                                                                                                     | Empty cell |
| --------------- | --------------------------------------------------------------------------------------------------------------------- | ---------- |
| `text`          | The text, trimmed                                                                                                     | `""`       |
| `number`        | A plain decimal (`42`, `-3.25`, `.5`); no `1e3`, `0x10`, `Infinity`, thousands commas, or a number too large to store | `null`     |
| `currency`      | An optional minus, one currency symbol, digits grouped by commas in threes or not at all (`$1,234.56`)                | `null`     |
| `rating`        | A whole number from 0 to the field's `max`                                                                            | `null`     |
| `boolean`       | `true`/`yes`/`y`/`1` or `false`/`no`/`n`/`0`, any case                                                                | `false`    |
| `date`          | A real calendar date as `YYYY-MM-DD`                                                                                  | `""`       |
| `url` / `email` | An `http(s)` URL / an email address                                                                                   | `""`       |
| `select`        | An option exactly, else the one option equal ignoring case                                                            | `""`       |
| `multiselect`   | Options separated by `;` (`MULTISELECT_SEPARATOR`), each matched as for `select`, duplicates dropped                  | `[]`       |
| `tags`          | Split on commas, trimmed, empties dropped (as the item form does)                                                     | `[]`       |
| `image`         | Never imported: images arrive with their files                                                                        | `""`       |

An empty cell stores what the item form stores for an untouched field (`emptyFieldValue()`), so imported items filter and sort like hand-made ones. A required field refuses an empty cell, except a yes/no field, where an unchecked box is an answer. `coerceStatus()` reads a status key or the current language's label, passed in by the caller since core holds no translations. A refusal is a fixed word (`invalid`, `required`, `too-long`), never the value. `ItemImportRequestSchema` caps a request at `ITEM_IMPORT_MAX_ROWS` (10,000) rows, and every text value at `ITEM_IMPORT_MAX_CELL_LENGTH` (10,000) characters.

### Provider contracts

| Export                                                    | Purpose                                                                                                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthProvider` / `Session` / `AuthUser` / `SignInOptions` | Pluggable auth backend ([`@mycollections/auth`](../auth/) implements this). Tokens never appear on this surface — they are vended via `getAccessToken()` |
| `FeatureFlagProvider`                                     | Feature-flag lookup                                                                                                                                      |
| `ErrorReporter`                                           | Error-capture sink                                                                                                                                       |

### Plugin API

| Export               | Purpose                                                        |
| -------------------- | -------------------------------------------------------------- |
| `PLUGIN_API_VERSION` | Semver string for the plugin host contract (currently `1.0.0`) |

## Deferred surface

To keep the initial PR focused on what phase-1 consumers actually need, several types listed in [issue #18](https://github.com/solve4it/mycollections/issues/18) are intentionally not yet exported. They will be added when the consuming work lands:

| Deferred                                         | Phase               | Tracking issue | Consumers     |
| ------------------------------------------------ | ------------------- | -------------- | ------------- |
| `StorageProvider`                                | 4 (cloud sync)      | #154           | #51, #50, #65 |
| `LookupProvider` / `LookupResult` / `ScanResult` | 2 (lookup pipeline) | #155           | #40, #39      |
| `ShareLink`                                      | 3 (sharing)         | #156           | #48           |
| `PluginData` / `License`                         | 5 (plugin system)   | #157           | #54, #57      |
| `Mutation` / `SyncState`                         | 4 (sync)            | #158           | #49           |
| `UserProfile`                                    | —                   | #159           | —             |

## Testing

Schemas are unit-tested with Vitest. Run from the repo root:

```bash
pnpm --filter @mycollections/core test
```

Tests live alongside source as `*.test.ts` and validate both happy paths and rejection cases for every schema.
