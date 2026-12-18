"use client";

/**
 * Lazily-loaded workspace panels.
 *
 * The panels pull in the heavy document libraries (pdf-lib, JSZip, the OCR
 * engine), which most visitors don't need until they drop a file. Splitting
 * them keeps the homepage's first load small. `preloadPanels` warms every
 * chunk once the page is idle, so tools still open instantly and stay
 * available offline.
 *
 * Panels never render on the server (they only appear after a file is added),
 * hence `ssr: false`.
 */
import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/Spinner";

const loaders = {
  compress: () => import("./CompressPanel").then((m) => m.CompressPanel),
  convert: () => import("./ConvertPanel").then((m) => m.ConvertPanel),
  imagesToPdf: () => import("./ImagesToPdfPanel").then((m) => m.ImagesToPdfPanel),
  merge: () => import("./MergePanel").then((m) => m.MergePanel),
  ocr: () => import("./OcrPanel").then((m) => m.OcrPanel),
  pages: () => import("./PagesPanel").then((m) => m.PagesPanel),
  photo: () => import("./PhotoPanel").then((m) => m.PhotoPanel),
  signature: () => import("./SignaturePanel").then((m) => m.SignaturePanel),
  split: () => import("./SplitPanel").then((m) => m.SplitPanel),
  stamp: () => import("./StampPanel").then((m) => m.StampPanel),
};

// Next.js rewrites each dynamic() call at compile time, so its options must be
// an object literal in every call (a shared options variable fails the build).
const PanelLoading = () => <Spinner label="Loading tool…" />;

export const CompressPanel = dynamic(loaders.compress, { ssr: false, loading: PanelLoading });
export const ConvertPanel = dynamic(loaders.convert, { ssr: false, loading: PanelLoading });
export const ImagesToPdfPanel = dynamic(loaders.imagesToPdf, { ssr: false, loading: PanelLoading });
export const MergePanel = dynamic(loaders.merge, { ssr: false, loading: PanelLoading });
export const OcrPanel = dynamic(loaders.ocr, { ssr: false, loading: PanelLoading });
export const PagesPanel = dynamic(loaders.pages, { ssr: false, loading: PanelLoading });
export const PhotoPanel = dynamic(loaders.photo, { ssr: false, loading: PanelLoading });
export const SignaturePanel = dynamic(loaders.signature, { ssr: false, loading: PanelLoading });
export const SplitPanel = dynamic(loaders.split, { ssr: false, loading: PanelLoading });
export const StampPanel = dynamic(loaders.stamp, { ssr: false, loading: PanelLoading });

/** Fetches every panel chunk in the background (deduplicated by the bundler). */
export function preloadPanels(): void {
  for (const load of Object.values(loaders)) void load().catch(() => {});
}
