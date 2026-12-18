/**
 * HTTP security headers, including the Content-Security-Policy.
 *
 * The CSP's main job here is to *enforce* the product promise that files never
 * leave the device: `connect-src` limits where the page may send data to this
 * site plus the public CDN that serves the open-source OCR engine and language
 * models (fetched, never posted to). Anything else is blocked by the browser.
 *
 * Trade-off, stated honestly: scripts allow 'unsafe-inline' because Next.js
 * inlines its hydration data, and a nonce-based policy would force every page
 * to render dynamically (losing static generation and CDN caching). The policy
 * therefore targets exfiltration, framing and plugin abuse rather than inline
 * script injection — the app renders no untrusted HTML.
 *
 * Kept free of "@/..." imports: next.config.ts loads this module directly.
 */

type Env = Record<string, string | undefined>;

/** Public CDN serving the OCR worker, WebAssembly core and language models. */
export const OCR_CDN_ORIGIN = "https://cdn.jsdelivr.net";
const DEFAULT_ANALYTICS_SRC = "https://plausible.io/js/script.js";

/** Returns the origin of an absolute http(s) URL, or null for relative paths. */
function originOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null; // relative path (self-hosted) — already covered by 'self'
  }
}

function unique(values: (string | null)[]): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

export function buildContentSecurityPolicy(env: Env = process.env): string {
  const isDev = env.NODE_ENV === "development";

  // OCR assets: the default CDN, plus any absolute self-hosting overrides.
  const ocrOrigins = unique([
    OCR_CDN_ORIGIN,
    originOf(env.NEXT_PUBLIC_TESSERACT_WORKER_PATH),
    originOf(env.NEXT_PUBLIC_TESSERACT_CORE_PATH),
    originOf(env.NEXT_PUBLIC_TESSDATA_URL),
  ]);

  // Analytics only when it is switched on for this deployment.
  const analyticsOrigins = env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim()
    ? unique([originOf(env.NEXT_PUBLIC_ANALYTICS_SRC?.trim() || DEFAULT_ANALYTICS_SRC)])
    : [];

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'", // Next.js inline hydration data (see trade-off above)
      "'wasm-unsafe-eval'", // OCR engine compiles WebAssembly
      ...(isDev ? ["'unsafe-eval'"] : []), // dev-only: webpack eval source maps
      ...ocrOrigins,
      ...analyticsOrigins,
    ],
    "worker-src": ["'self'", "blob:"], // pdf.js worker (self) + OCR worker (blob)
    "connect-src": [
      "'self'",
      "blob:",
      "data:",
      ...ocrOrigins,
      ...analyticsOrigins,
      ...(isDev ? ["ws:"] : []), // dev-only: hot reload socket
    ],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'", "data:"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}

/** Every security header the site sends, in Next.js `headers()` format. */
export function securityHeaders(env: Env = process.env): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(env) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  ];
}
