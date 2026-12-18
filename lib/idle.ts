/**
 * Runs work once the browser is idle, after the page has painted.
 *
 * Used to warm lazily-loaded tool code in the background: the first paint
 * stays light, yet every tool is fetched (and cached by the service worker for
 * offline use) shortly after. Skipped when the user has asked the browser to
 * save data. Returns a cancel function for effect cleanup.
 */
export function whenIdle(work: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  if (connection?.saveData) return () => {};

  if ("requestIdleCallback" in window) {
    const handle = window.requestIdleCallback(work, { timeout: 4000 });
    return () => window.cancelIdleCallback(handle);
  }
  const handle = setTimeout(work, 1500);
  return () => clearTimeout(handle);
}
