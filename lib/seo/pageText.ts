/**
 * Fixed wording of the /tools/[slug] landing-page template, per page language.
 * Page-specific copy lives in toolPages.ts; this is only the shared chrome.
 */
import type { PageLocale } from "./toolPages";

interface PageText {
  openWorkspace: string;
  howItWorks: string;
  questions: string;
  moreTools: string;
  /** [heading, body] trust cards. */
  promises: [string, string][];
  /** Open Graph locale. */
  ogLocale: string;
}

export const PAGE_TEXT: Record<PageLocale, PageText> = {
  en: {
    openWorkspace: "Open in the workspace →",
    howItWorks: "How it works",
    questions: "Questions",
    moreTools: "More tools",
    promises: [
      ["🔒 Private", "Files are processed in your browser and never uploaded."],
      ["♾️ Unlimited", "No daily limits, no signup, no watermarks."],
      ["⚡ Instant", "No queue, no server round-trip — it just runs."],
    ],
    ogLocale: "en_IN",
  },
  "hi-Latn": {
    openWorkspace: "Workspace mein kholein →",
    howItWorks: "Kaise kaam karta hai",
    questions: "Aksar pooche jaane wale sawal",
    moreTools: "Aur tools",
    promises: [
      ["🔒 Private", "Files aapke browser mein hi process hoti hain, kabhi upload nahi hoti."],
      ["♾️ Unlimited", "Na daily limit, na signup, na watermark."],
      ["⚡ Turant", "Na queue, na server — bas chalta hai."],
    ],
    ogLocale: "hi_IN",
  },
};
