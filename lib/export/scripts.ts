/**
 * Script detection for PDF export.
 *
 * pdf-lib's built-in fonts only cover Latin. Other writing systems need an
 * embedded font, and each Unicode font covers one script — Noto Sans
 * Devanagari, for example, has no Latin letters. So text is split into runs
 * by script and each run is drawn with the font that can render it.
 *
 * Adding a script (Bengali, Tamil, …) is one registry entry plus its fonts in
 * public/fonts; the shaping engine already handles all Indic scripts.
 */

export type ScriptId = "devanagari";

export interface ScriptFont {
  id: ScriptId;
  /** Human name, for messages. */
  label: string;
  /** Code point ranges (inclusive) belonging to the script. */
  ranges: [number, number][];
  regularUrl: string;
  boldUrl: string;
}

export const SCRIPT_FONTS: ScriptFont[] = [
  {
    id: "devanagari",
    label: "Hindi, Marathi, Nepali, Sanskrit (Devanagari)",
    ranges: [
      [0x0900, 0x097f], // Devanagari
      [0xa8e0, 0xa8ff], // Devanagari Extended
      [0x1cd0, 0x1cff], // Vedic Extensions
    ],
    regularUrl: "/fonts/NotoSansDevanagari-Regular.ttf",
    boldUrl: "/fonts/NotoSansDevanagari-Bold.ttf",
  },
];

/** Zero-width (non-)joiners steer Indic shaping and belong to the run they sit in. */
const JOINERS = new Set([0x200c, 0x200d]);

/** A piece of text drawn with one font: a known script, or null for Latin. */
export interface Segment {
  text: string;
  script: ScriptId | null;
}

/** The script a code point belongs to, or null for Latin / neutral text. */
export function scriptOf(codePoint: number): ScriptId | null {
  for (const font of SCRIPT_FONTS) {
    if (font.ranges.some(([start, end]) => codePoint >= start && codePoint <= end)) {
      return font.id;
    }
  }
  return null;
}

/**
 * Splits text into maximal same-script segments. Joiners stay in the
 * surrounding segment so shaping sequences are never broken apart.
 * Example: "हिन्दी," → [{ "हिन्दी", devanagari }, { ",", null }]
 */
export function splitByScript(text: string): Segment[] {
  const segments: Segment[] = [];
  for (const char of text) {
    const codePoint = char.codePointAt(0)!;
    const previous = segments[segments.length - 1];
    const script =
      JOINERS.has(codePoint) && previous ? previous.script : scriptOf(codePoint);
    if (previous && previous.script === script) {
      previous.text += char;
    } else {
      segments.push({ text: char, script });
    }
  }
  return segments;
}

/** Every non-Latin script that appears in the given texts. */
export function scriptsUsed(texts: string[]): Set<ScriptId> {
  const used = new Set<ScriptId>();
  for (const text of texts) {
    for (const char of text) {
      const script = scriptOf(char.codePointAt(0)!);
      if (script) used.add(script);
    }
  }
  return used;
}

export function fontForScript(id: ScriptId): ScriptFont {
  return SCRIPT_FONTS.find((font) => font.id === id)!;
}
