/**
 * Central site configuration — the single source of truth for anything that
 * needs the brand name or canonical URL (metadata, sitemap, robots, JSON-LD,
 * OG images).
 *
 * Resolution order, so a deploy is correct with zero manual configuration:
 *   1. NEXT_PUBLIC_SITE_URL — explicit override, if set.
 *   2. VERCEL_PROJECT_PRODUCTION_URL — set automatically by Vercel at build
 *      and runtime: the project's shortest production domain (a custom domain
 *      once one is added, otherwise the vercel.app one). It has no scheme.
 *   3. The local dev origin, so `npm run build` works anywhere.
 *
 * Preview deployments deliberately also resolve to production: canonical tags
 * must always point at the real site, never at a throwaway preview URL.
 */

const LOCAL_ORIGIN = "http://localhost:4680";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit;
  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) return `https://${vercelProduction}`;
  return LOCAL_ORIGIN;
}

/** Canonical origin with any trailing slash removed. */
export const SITE_URL = resolveSiteUrl().replace(/\/+$/, "");

export const SITE = {
  name: "DocSpace",
  tagline: "Finish any document task. Fast.",
  description:
    "A privacy-first document workspace. Compress to exact KB for exam and form uploads, merge, split, convert and edit PDFs, extract signatures, and write documents that export to PDF or Word — all in your browser, nothing uploaded.",
  url: SITE_URL,
  /** Twitter/X handle, without the @, or empty if none yet. */
  twitter: "",
  locale: "en_IN",
} as const;

/** Builds an absolute URL from a site-relative path. */
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
