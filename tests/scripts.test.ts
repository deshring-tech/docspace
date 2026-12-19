import { describe, expect, it } from "vitest";
import { scriptOf, scriptsUsed, splitByScript } from "@/lib/export/scripts";

describe("scriptOf", () => {
  it("recognises Devanagari letters, vowel signs and the virama", () => {
    for (const char of ["क", "ि", "्", "।"]) {
      expect(scriptOf(char.codePointAt(0)!)).toBe("devanagari");
    }
  });

  it("treats Latin letters, digits and punctuation as Latin (null)", () => {
    for (const char of ["A", "z", "7", ",", "-"]) {
      expect(scriptOf(char.codePointAt(0)!)).toBeNull();
    }
  });
});

describe("splitByScript", () => {
  it("keeps a whole Hindi word, conjuncts and vowel signs together", () => {
    expect(splitByScript("हिन्दी")).toEqual([{ text: "हिन्दी", script: "devanagari" }]);
    expect(splitByScript("क्षत्रिय")).toEqual([{ text: "क्षत्रिय", script: "devanagari" }]);
  });

  it("splits trailing punctuation and mixed words at the script boundary", () => {
    expect(splitByScript("हिन्दी,")).toEqual([
      { text: "हिन्दी", script: "devanagari" },
      { text: ",", script: null },
    ]);
    expect(splitByScript("भारत2026")).toEqual([
      { text: "भारत", script: "devanagari" },
      { text: "2026", script: null },
    ]);
  });

  it("keeps zero-width joiners inside the surrounding Devanagari run", () => {
    const withJoiner = "क्‍ष"; // ka + virama + ZWJ + ssa
    expect(splitByScript(withJoiner)).toEqual([{ text: withJoiner, script: "devanagari" }]);
  });

  it("returns a single Latin segment for English", () => {
    expect(splitByScript("Delhi")).toEqual([{ text: "Delhi", script: null }]);
  });
});

describe("scriptsUsed", () => {
  it("finds Devanagari anywhere, and nothing for English-only text", () => {
    expect([...scriptsUsed(["Report", "नई दिल्ली"])]).toEqual(["devanagari"]);
    expect(scriptsUsed(["Only English here."]).size).toBe(0);
  });
});
