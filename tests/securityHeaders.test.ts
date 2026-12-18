import { describe, expect, it } from "vitest";
import { OCR_CDN_ORIGIN, buildContentSecurityPolicy, securityHeaders } from "@/lib/security/headers";

/** Parses a CSP string into { directive: sources[] }. */
function parse(csp: string): Record<string, string[]> {
  return Object.fromEntries(
    csp.split(";").map((part) => {
      const [name, ...sources] = part.trim().split(/\s+/);
      return [name, sources];
    }),
  );
}

describe("Content-Security-Policy", () => {
  const prod = parse(buildContentSecurityPolicy({ NODE_ENV: "production" }));

  it("only lets the page send data to itself and the OCR CDN", () => {
    expect(prod["connect-src"]).toEqual(["'self'", "blob:", "data:", OCR_CDN_ORIGIN]);
  });

  it("allows WebAssembly for OCR but never eval in production", () => {
    expect(prod["script-src"]).toContain("'wasm-unsafe-eval'");
    expect(prod["script-src"]).not.toContain("'unsafe-eval'");
  });

  it("forbids framing, plugins and foreign form targets", () => {
    expect(prod["frame-ancestors"]).toEqual(["'none'"]);
    expect(prod["object-src"]).toEqual(["'none'"]);
    expect(prod["form-action"]).toEqual(["'self'"]);
  });

  it("relaxes only what Next.js dev mode needs", () => {
    const dev = parse(buildContentSecurityPolicy({ NODE_ENV: "development" }));
    expect(dev["script-src"]).toContain("'unsafe-eval'");
    expect(dev["connect-src"]).toContain("ws:");
  });

  it("adds the analytics origin only when analytics is enabled", () => {
    const off = buildContentSecurityPolicy({ NODE_ENV: "production" });
    expect(off).not.toContain("plausible.io");
    const on = parse(
      buildContentSecurityPolicy({ NODE_ENV: "production", NEXT_PUBLIC_ANALYTICS_DOMAIN: "docspace.app" }),
    );
    expect(on["connect-src"]).toContain("https://plausible.io");
    expect(on["script-src"]).toContain("https://plausible.io");
  });

  it("follows self-hosted OCR overrides, ignoring relative paths", () => {
    const csp = parse(
      buildContentSecurityPolicy({
        NODE_ENV: "production",
        NEXT_PUBLIC_TESSDATA_URL: "https://models.example.com/tessdata",
        NEXT_PUBLIC_TESSERACT_WORKER_PATH: "/tesseract/worker.min.js",
      }),
    );
    expect(csp["connect-src"]).toContain("https://models.example.com");
    expect(csp["connect-src"].some((s) => s.startsWith("/"))).toBe(false);
  });
});

describe("securityHeaders", () => {
  it("sends the privacy-relevant headers", () => {
    const keys = securityHeaders({ NODE_ENV: "production" }).map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "X-Frame-Options",
        "Permissions-Policy",
      ]),
    );
  });
});
