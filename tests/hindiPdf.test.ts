import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { docToPdf } from "@/lib/export/docToPdf";
import { DocBlock } from "@/lib/doc/model";

const FONT_DIR = join(process.cwd(), "public");

/** Reads the bundled fonts from disk instead of fetching them over HTTP. */
const loadFontFromDisk = vi.fn(async (url: string) => {
  const bytes = await readFile(join(FONT_DIR, url));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
});

/** BaseFont names used on the first page of a PDF. */
async function fontNamesOf(pdf: Blob): Promise<string[]> {
  const doc = await PDFDocument.load(await pdf.arrayBuffer());
  const fonts = doc.getPage(0).node.Resources()!.lookup(PDFName.of("Font"), PDFDict);
  return fonts.entries().map(([, ref]) =>
    String(doc.context.lookup(ref, PDFDict).get(PDFName.of("BaseFont"))),
  );
}

describe("Devanagari shaping (regression guard)", () => {
  it("reorders the i-matra and forms conjuncts", async () => {
    await import("regenerator-runtime/runtime");
    const fontkit = (await import("@pdf-lib/fontkit")).default;
    const font = fontkit.create(
      await readFile(join(FONT_DIR, "fonts/NotoSansDevanagari-Regular.ttf")),
    );
    const glyphCodePoints = (text: string) => font.layout(text).glyphs.map((g) => g.codePoints);

    // कि: the vowel sign (U+093F) is typed after क but must be drawn first.
    expect(glyphCodePoints("कि")).toEqual([[0x093f], [0x0915]]);
    // क्ष: ka + virama + ssa fuse into one conjunct glyph.
    expect(glyphCodePoints("क्ष")).toEqual([[0x0915, 0x094d, 0x0937]]);
  });
});

describe("docToPdf with Hindi", () => {
  const block = (text: string, level?: 1): DocBlock =>
    level
      ? { type: "heading", level, runs: [{ text }] }
      : { type: "paragraph", runs: [{ text }] };

  it("embeds the Devanagari fonts alongside Helvetica for mixed text", async () => {
    loadFontFromDisk.mockClear();
    const pdf = await docToPdf(
      [block("आवेदन पत्र", 1), block("मेरा नाम Rahul है और मैं Delhi से हूँ।")],
      { loadFont: loadFontFromDisk },
    );
    const fonts = await fontNamesOf(pdf);
    expect(fonts.some((name) => name.includes("NotoSansDevanagari-Bold"))).toBe(true);
    expect(fonts.some((name) => name.includes("NotoSansDevanagari-Regular"))).toBe(true);
    expect(fonts.some((name) => name.includes("Helvetica"))).toBe(true);
  });

  it("draws typographic punctuation instead of downgrading it (pdf-lib throws on unencodable)", async () => {
    // Every character in the WinAnsi allow-list, in normal and bold text.
    const typography = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ café — “quoted” … 10€";
    await expect(
      docToPdf([block(typography), block(typography, 1)], { loadFont: loadFontFromDisk }),
    ).resolves.toBeInstanceOf(Blob);
  });

  it("downloads no fonts for an English-only document", async () => {
    loadFontFromDisk.mockClear();
    await docToPdf([block("Report"), block("Only English here.")], { loadFont: loadFontFromDisk });
    expect(loadFontFromDisk).not.toHaveBeenCalled();
  });
});
