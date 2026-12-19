/**
 * Rich document → PDF. A small layout engine on pdf-lib:
 * word-wraps styled runs, embeds images (signatures), and paginates onto A4.
 *
 * Fonts: Latin text uses the built-in Helvetica faces (nothing to download).
 * Text in other supported scripts (see ./scripts.ts) is drawn with an embedded
 * Unicode font, loaded only when the document actually contains that script,
 * and shaped by fontkit so conjuncts and reordered vowel signs come out right.
 * Each word is split into same-script segments, because a Unicode font covers
 * one script — "हिन्दी," is drawn as Devanagari "हिन्दी" plus a Latin ",".
 * Scripts without a registered font still degrade to "?" rather than crash.
 */
import { PDFDocument, PDFFont, PDFImage, StandardFonts, rgb } from "pdf-lib";
import { bytesToPdfBlob } from "@/lib/pdf/blob";
import { DocBlock, Run, blockText } from "@/lib/doc/model";
import { ScriptId, Segment, fontForScript, scriptsUsed, splitByScript } from "./scripts";

const PAGE = { width: 595.28, height: 841.89 }; // A4 in points
const MARGIN = { top: 64, bottom: 64, left: 60, right: 60 };
const TEXT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const MAX_IMAGE_HEIGHT = 160; // signatures shouldn't dominate the page
const TEXT_COLOR = rgb(0.1, 0.1, 0.12);

/** Line height as a multiple of font size. Indic scripts stack vowel signs
 *  above and below the letter, so their lines need more room. */
const LATIN_LINE_HEIGHT = 1.45;
const INDIC_LINE_HEIGHT = 1.7;

interface BlockStyle {
  size: number;
  spaceBefore: number;
  spaceAfter: number;
  indent: number;
}

const HEADING_STYLES: Record<1 | 2 | 3, BlockStyle> = {
  1: { size: 22, spaceBefore: 14, spaceAfter: 8, indent: 0 },
  2: { size: 17, spaceBefore: 12, spaceAfter: 6, indent: 0 },
  3: { size: 14, spaceBefore: 10, spaceAfter: 5, indent: 0 },
};
const BODY: BlockStyle = { size: 11.5, spaceBefore: 0, spaceAfter: 7, indent: 0 };
const LIST: BlockStyle = { size: 11.5, spaceBefore: 0, spaceAfter: 4, indent: 16 };

/** Fetches a font file. Injectable so tests can read fonts from disk. */
export type FontLoader = (url: string) => Promise<ArrayBuffer>;

const fetchFont: FontLoader = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Couldn't load the font for this language — check your connection and try again.");
  }
  return response.arrayBuffer();
};

export interface DocToPdfOptions {
  loadFont?: FontLoader;
}

/**
 * Typographic characters outside Latin-1 that the built-in fonts' WinAnsi
 * encoding can still draw (curly quotes, dashes, ellipsis, €, ™ …).
 */
const WIN_ANSI_EXTRAS = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

/** Keeps everything the built-in Latin fonts can encode; anything else → "?". */
function sanitize(text: string): string {
  let result = "";
  for (const char of text) {
    const codePoint = char.codePointAt(0)!;
    const encodable =
      (codePoint >= 0x20 && codePoint <= 0x7e) || // ASCII
      (codePoint >= 0xa0 && codePoint <= 0xff) || // Latin-1
      WIN_ANSI_EXTRAS.has(char);
    result += encodable ? char : "?";
  }
  return result;
}

/** A word (or explicit line break) split into font segments, with its style. */
interface Token {
  segments: Segment[];
  bold: boolean;
  italic: boolean;
  underline: boolean;
  lineBreak?: boolean;
}

function runsToTokens(runs: Run[], forceBold: boolean): Token[] {
  const tokens: Token[] = [];
  for (const run of runs) {
    const style = {
      bold: forceBold || !!run.bold,
      italic: !!run.italic,
      underline: !!run.underline,
    };
    run.text.split("\n").forEach((part, index) => {
      // Every "\n" is a line break — including between identical lines.
      if (index > 0) tokens.push({ segments: [], ...style, lineBreak: true });
      for (const word of part.split(/\s+/).filter(Boolean)) {
        tokens.push({ segments: splitByScript(word), ...style });
      }
    });
  }
  return tokens;
}

interface ScriptFaces {
  regular: PDFFont;
  bold: PDFFont;
}

/** Embeds a regular + bold Unicode font for each script the document uses. */
async function embedScriptFonts(
  doc: PDFDocument,
  scripts: Set<ScriptId>,
  loadFont: FontLoader,
): Promise<Map<ScriptId, ScriptFaces>> {
  const faces = new Map<ScriptId, ScriptFaces>();
  if (scripts.size === 0) return faces;

  // fontkit's Indic shaper was compiled with generator helpers that expect a
  // global `regeneratorRuntime`; it must exist before the shaper loads.
  await import("regenerator-runtime/runtime");
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  doc.registerFontkit(fontkit);

  for (const id of scripts) {
    const font = fontForScript(id);
    const [regular, bold] = await Promise.all([
      loadFont(font.regularUrl),
      loadFont(font.boldUrl),
    ]);
    faces.set(id, {
      // Subsetting embeds only the glyphs the document uses.
      regular: await doc.embedFont(regular, { subset: true }),
      bold: await doc.embedFont(bold, { subset: true }),
    });
  }
  return faces;
}

export async function docToPdf(blocks: DocBlock[], options: DocToPdfOptions = {}): Promise<Blob> {
  const doc = await PDFDocument.create();
  const latin = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  };
  const scriptFaces = await embedScriptFonts(
    doc,
    scriptsUsed(blocks.map(blockText)),
    options.loadFont ?? fetchFont,
  );

  /** Font for one segment. Indic fonts have no italic: they use upright. */
  const fontFor = (token: Token, script: ScriptId | null): PDFFont => {
    const faces = script ? scriptFaces.get(script) : undefined;
    if (faces) return token.bold ? faces.bold : faces.regular;
    if (token.bold && token.italic) return latin.boldItalic;
    if (token.bold) return latin.bold;
    if (token.italic) return latin.italic;
    return latin.regular;
  };

  /** Text actually drawn for a segment (Latin text is made encodable). */
  const drawable = (segment: Segment): string =>
    segment.script && scriptFaces.has(segment.script) ? segment.text : sanitize(segment.text);

  const tokenWidth = (token: Token, size: number): number =>
    token.segments.reduce(
      (sum, segment) => sum + fontFor(token, segment.script).widthOfTextAtSize(drawable(segment), size),
      0,
    );

  let page = doc.addPage([PAGE.width, PAGE.height]);
  let cursorY = PAGE.height - MARGIN.top;

  const ensureRoom = (needed: number): void => {
    if (cursorY - needed < MARGIN.bottom) {
      page = doc.addPage([PAGE.width, PAGE.height]);
      cursorY = PAGE.height - MARGIN.top;
    }
  };

  const drawTokenLine = (line: Token[], x: number, size: number, lineHeight: number): void => {
    ensureRoom(lineHeight);
    let cursorX = x;
    const spaceWidth = latin.regular.widthOfTextAtSize(" ", size);
    for (const token of line) {
      const startX = cursorX;
      for (const segment of token.segments) {
        const font = fontFor(token, segment.script);
        const text = drawable(segment);
        page.drawText(text, { x: cursorX, y: cursorY - size, size, font, color: TEXT_COLOR });
        cursorX += font.widthOfTextAtSize(text, size);
      }
      if (token.underline) {
        page.drawLine({
          start: { x: startX, y: cursorY - size - 1.5 },
          end: { x: cursorX, y: cursorY - size - 1.5 },
          thickness: 0.75,
          color: TEXT_COLOR,
        });
      }
      cursorX += spaceWidth;
    }
    cursorY -= lineHeight;
  };

  /** Wraps tokens into lines of maxWidth and draws them. */
  const drawWrapped = (tokens: Token[], style: BlockStyle, prefix: string): void => {
    const size = style.size;
    const hasIndic = tokens.some((token) => token.segments.some((segment) => segment.script));
    const lineHeight = size * (hasIndic ? INDIC_LINE_HEIGHT : LATIN_LINE_HEIGHT);
    const startX = MARGIN.left + style.indent;
    const prefixWidth = prefix ? latin.regular.widthOfTextAtSize(prefix, size) : 0;
    const spaceWidth = latin.regular.widthOfTextAtSize(" ", size);
    const maxWidth = TEXT_WIDTH - style.indent - prefixWidth;

    cursorY -= style.spaceBefore;

    // Empty block = blank line.
    if (tokens.length === 0) {
      cursorY -= lineHeight * 0.5 + style.spaceAfter;
      return;
    }

    let line: Token[] = [];
    let lineWidth = 0;
    let firstLine = true;

    const flush = () => {
      if (firstLine && prefix) {
        ensureRoom(lineHeight);
        page.drawText(prefix, { x: startX, y: cursorY - size, size, font: latin.regular, color: TEXT_COLOR });
      }
      drawTokenLine(line, startX + prefixWidth, size, lineHeight);
      firstLine = false;
      line = [];
      lineWidth = 0;
    };

    for (const token of tokens) {
      if (token.lineBreak) {
        flush();
        continue;
      }
      const width = tokenWidth(token, size);
      if (line.length > 0 && lineWidth + width > maxWidth) flush();
      line.push(token);
      lineWidth += width + spaceWidth;
    }
    if (line.length > 0) flush();
    cursorY -= style.spaceAfter;
  };

  const imageCache = new Map<string, PDFImage>();
  let numberedIndex = 0;

  for (const block of blocks) {
    if (block.type !== "numbered") numberedIndex = 0;
    switch (block.type) {
      case "heading":
        drawWrapped(runsToTokens(block.runs, true), HEADING_STYLES[block.level], "");
        break;
      case "bullet":
        drawWrapped(runsToTokens(block.runs, false), LIST, "•  ");
        break;
      case "numbered":
        drawWrapped(runsToTokens(block.runs, false), LIST, `${++numberedIndex}.  `);
        break;
      case "image": {
        let image = imageCache.get(block.dataUrl);
        if (!image) {
          image = block.dataUrl.startsWith("data:image/png")
            ? await doc.embedPng(block.dataUrl)
            : await doc.embedJpg(block.dataUrl);
          imageCache.set(block.dataUrl, image);
        }
        // Fit within text width and a sane height; never upscale.
        const scale = Math.min(TEXT_WIDTH / image.width, MAX_IMAGE_HEIGHT / image.height, 0.75);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;
        ensureRoom(drawHeight + 10);
        page.drawImage(image, { x: MARGIN.left, y: cursorY - drawHeight, width: drawWidth, height: drawHeight });
        cursorY -= drawHeight + 10;
        break;
      }
      default:
        drawWrapped(runsToTokens(block.runs, false), BODY, "");
    }
  }

  return bytesToPdfBlob(await doc.save());
}
