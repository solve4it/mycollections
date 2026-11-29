export {
  exportBackup,
  exportCollection,
  IMPORT_MODES,
  type ImportMode,
  type ImportOutcome,
  type ImportPlan,
  type ImportSummary,
  importBackup,
  importDocument,
  importPlanned,
  type PlanOptions,
  planImport,
  TooManyImagesError,
} from "./backup.js";
export { type EmptyTrashResult, emptyTrash } from "./empty-trash.js";
export { type DatabaseHandle, type OpenDatabaseOptions, openDatabase } from "./open-database.js";
export {
  CollectionsRepository,
  type CreateCollectionInput,
  type ReadOptions,
  type UpdateCollectionInput,
} from "./repositories/collections.js";
export {
  type CheckedItemWriteResult,
  type CollectionItemTally,
  type CreateItemInput,
  type ImportRowInput,
  type ImportRowsResult,
  InvalidItemQueryError,
  ItemsRepository,
  type ListItemsOptions,
  TAG_VALUES_LIMIT,
  type TagChange,
  type TagValue,
  type UpdateItemInput,
} from "./repositories/items.js";
export { type CreateMediaInput, type MediaFileRef, MediaRepository } from "./repositories/media.js";
export {
  type UpsertUserProfileInput,
  type UserProfile,
  UserProfileRepository,
} from "./repositories/user-profile.js";
export * as schema from "./schema.js";
