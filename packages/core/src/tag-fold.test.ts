import { describe, expect, it } from "vitest";
import { ItemFilterValueSchema } from "./item-filter.js";
import { foldTag, trimTag } from "./tag-fold.js";

const decomposed = "café"; // "café" as e + combining acute
const composed = "café";

describe("trimTag (#403)", () => {
  it("trims the whitespace the filter schema trims, NBSP and ideographic space included", () => {
    expect(trimTag("signed ")).toBe("signed");
    expect(trimTag("　Signed  ")).toBe("Signed");
    expect(trimTag("﻿signed")).toBe("signed");
  });

  it("agrees with the filter schema's trim, so a stored value meets the needle a filter sends", () => {
    for (const raw of ["signed ", "  first press ", " CAFÉ"]) {
      expect(trimTag(raw)).toBe(ItemFilterValueSchema.parse(raw));
    }
  });

  it("keeps case and inner spaces", () => {
    expect(trimTag("  First Press ")).toBe("First Press");
  });
});

describe("foldTag (#403)", () => {
  it("folds non-ASCII capitals, so CAFÉ and café are one tag", () => {
    expect(foldTag("CAFÉ")).toBe(foldTag("café"));
    expect(foldTag("ÆON Σ")).toBe("æon σ");
  });

  it("joins the composed and decomposed spellings of one letter", () => {
    expect(decomposed).not.toBe(composed);
    expect(foldTag(decomposed)).toBe(composed);
    expect(foldTag("CAFÉ")).toBe(composed);
  });

  it("trims as trimTag does before folding", () => {
    expect(foldTag(" Signed　")).toBe("signed");
  });

  it("does not depend on the host's locale for the dotted capital I", () => {
    expect(foldTag("İ")).toBe("i̇");
  });

  it("keeps apart tags that only look alike after a compatibility or full case fold", () => {
    expect(foldTag("ﬁne")).not.toBe(foldTag("fine"));
    expect(foldTag("SS")).not.toBe(foldTag("\u00df"));
    expect(foldTag("Unsigned")).not.toBe(foldTag("signed"));
  });

  it("leaves an empty string and a NUL inside a tag alone", () => {
    expect(foldTag("")).toBe("");
    expect(foldTag("A\u0000B")).toBe("a\u0000b");
  });
});

describe("tag and choice values a filter accepts (#403 review)", () => {
  it("refuses a lone surrogate or a replacement character, which SQLite and JavaScript read differently", () => {
    for (const broken of ["a\ud800b", "\udc00", "a�b"]) {
      expect(ItemFilterValueSchema.safeParse(broken).success).toBe(false);
    }
  });

  it("still accepts a whole character outside the basic plane", () => {
    expect(ItemFilterValueSchema.parse("\u{1F3B5} jazz")).toBe("\u{1F3B5} jazz");
  });
});
