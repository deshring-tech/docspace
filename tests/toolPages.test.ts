import { describe, expect, it } from "vitest";
import { getPreset } from "@/lib/presets/examPresets";
import {
  TOOL_PAGES,
  pageAction,
  pageLocale,
  relatedPages,
  translationPair,
} from "@/lib/seo/toolPages";
import { isActionId } from "@/lib/types";

describe("SEO landing-page registry", () => {
  it("has unique, URL-safe slugs", () => {
    const slugs = TOOL_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("deep-links only to real tools and presets", () => {
    for (const page of TOOL_PAGES) {
      const action = pageAction(page);
      expect(action === "write" || isActionId(action), `${page.slug}: action "${action}"`).toBe(true);
      const preset = new URLSearchParams(page.workspaceQuery).get("preset");
      if (preset) expect(getPreset(preset), `${page.slug}: preset "${preset}"`).toBeDefined();
    }
  });

  it("keeps titles and descriptions within search-result lengths", () => {
    for (const page of TOOL_PAGES) {
      expect(page.title.length, page.slug).toBeLessThanOrEqual(70);
      expect(page.metaDescription.length, page.slug).toBeGreaterThanOrEqual(50);
      expect(page.metaDescription.length, page.slug).toBeLessThanOrEqual(170);
    }
  });

  it("pairs each Hinglish page with at most one existing English page, reciprocally", () => {
    const claimed = new Set<string>();
    for (const page of TOOL_PAGES.filter((p) => p.translationOf)) {
      expect(pageLocale(page)).toBe("hi-Latn");
      const pair = translationPair(page);
      expect(pair, `${page.slug} → ${page.translationOf}`).not.toBeNull();
      expect(pageLocale(pair!.en)).toBe("en");
      expect(translationPair(pair!.en)?.hi).toBe(page); // the English twin points back
      expect(claimed.has(page.translationOf!), `${page.translationOf} claimed twice`).toBe(false);
      claimed.add(page.translationOf!);
    }
  });

  it("has complete FAQ entries where present", () => {
    for (const faq of TOOL_PAGES.flatMap((page) => page.faqs ?? [])) {
      expect(faq.q.trim().length).toBeGreaterThan(5);
      expect(faq.a.trim().length).toBeGreaterThan(10);
    }
  });
});

describe("relatedPages (internal linking)", () => {
  it("never links a page to itself and respects the limit", () => {
    for (const page of TOOL_PAGES) {
      const related = relatedPages(page);
      expect(related).not.toContain(page);
      expect(related.length).toBeLessThanOrEqual(10);
    }
  });

  it("gives every page at least one inbound link from another page", () => {
    const linked = new Set(TOOL_PAGES.flatMap((page) => relatedPages(page).map((p) => p.slug)));
    const orphans = TOOL_PAGES.filter((page) => !linked.has(page.slug)).map((page) => page.slug);
    expect(orphans).toEqual([]);
  });

  it("prefers pages for the same tool", () => {
    const page = TOOL_PAGES.find((p) => p.slug === "signature-resize")!;
    expect(pageAction(relatedPages(page)[0])).toBe(pageAction(page));
  });
});
