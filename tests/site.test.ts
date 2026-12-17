import { afterEach, describe, expect, it, vi } from "vitest";

/** SITE_URL is computed at import time, so each case re-imports the module. */
async function loadSiteUrl(env: Record<string, string>): Promise<string> {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.resetModules();
  return (await import("@/lib/site")).SITE_URL;
}

describe("SITE_URL resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("prefers an explicit NEXT_PUBLIC_SITE_URL and strips trailing slashes", async () => {
    const url = await loadSiteUrl({
      NEXT_PUBLIC_SITE_URL: "https://docspace.app/",
      VERCEL_PROJECT_PRODUCTION_URL: "docspace-eta.vercel.app",
    });
    expect(url).toBe("https://docspace.app");
  });

  it("falls back to Vercel's production domain, adding the https scheme", async () => {
    const url = await loadSiteUrl({
      NEXT_PUBLIC_SITE_URL: "",
      VERCEL_PROJECT_PRODUCTION_URL: "docspace-eta.vercel.app",
    });
    expect(url).toBe("https://docspace-eta.vercel.app");
  });

  it("falls back to the local origin when nothing is configured", async () => {
    const url = await loadSiteUrl({ NEXT_PUBLIC_SITE_URL: "", VERCEL_PROJECT_PRODUCTION_URL: "" });
    expect(url).toBe("http://localhost:4680");
  });
});
