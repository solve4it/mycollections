/**
 * How a tag is compared (#403), shared by the database — which registers these
 * as SQL functions, so filters, suggestions and tag management all match the
 * same tags — and by the web client.
 *
 * `trimTag` is `String.prototype.trim`, the trim Zod's `.trim()` applies to a
 * filter value, so a value stored with a stray NBSP meets the needle a filter
 * sends. Select and multiselect values use it alone: they are the schema's
 * options and compare with their case.
 */
export function trimTag(value: string): string {
  return value.trim();
}

/**
 * A tag's identity: trimmed as {@link trimTag}, lowercased without regard to
 * the host's locale, then NFC-normalized (last, because lowercasing can emit
 * combining marks), so "CAFÉ", "café" and a decomposed "café" are one tag.
 * Not NFKC, which would merge "ﬁ" into "fi" and full-width letters into
 * ASCII, and not a full case fold, so "SS" and "ß" stay two tags.
 */
export function foldTag(value: string): string {
  return trimTag(value).toLowerCase().normalize("NFC");
}
