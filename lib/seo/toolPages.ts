/**
 * Registry powering the programmatic SEO landing pages at /tools/[slug].
 * Every page deep-links into the workspace with the right action (and preset)
 * pre-selected, so the landing page → task flow is one click.
 *
 * Growing this list is a content task, not a code task: add an entry here and
 * the page, sitemap entry, and metadata are generated automatically.
 *
 * Which pages exist is driven by measured Indian search demand (OpenSEO,
 * Dec 2026): e.g. "signature resize" 90.5K/mo, "pdf kaise banaye" 12.1K/mo.
 * Hindi speakers mostly search in Hinglish (Hindi in Latin script) — 38× more
 * than in Devanagari for "pdf kaise banaye" — so Hindi pages are Hinglish-first.
 * Near-identical intents share one page (e.g. "jpg to pdf" / "image to pdf")
 * so pages don't compete with each other.
 */
import { getPreset } from "@/lib/presets/examPresets";

/** Page language. "hi-Latn" = Hindi written in Latin script (Hinglish). */
export type PageLocale = "en" | "hi-Latn";

export interface Faq {
  q: string;
  a: string;
}

export interface ToolPage {
  slug: string;
  /** <title> / H1, matched to the search query. */
  title: string;
  metaDescription: string;
  /** Query string appended to "/" to preconfigure the workspace. */
  workspaceQuery: string;
  /** Landing page copy: intro paragraph + how-to steps. */
  intro: string;
  steps: string[];
  /** Defaults to "en". */
  locale?: PageLocale;
  /** Slug of the English page this one is the Hinglish counterpart of (hreflang). */
  translationOf?: string;
  /** Short answers to the exact questions people search for. */
  faqs?: Faq[];
}

/**
 * A preset's spec text, e.g. "JPEG, 4×3 cm, 10–20 KB". Page copy quotes the
 * preset registry so it can never contradict the tool; an unknown id throws,
 * failing the build instead of shipping a wrong number.
 */
function requirePreset(id: string) {
  const preset = getPreset(id);
  if (!preset) throw new Error(`toolPages: unknown preset "${id}"`);
  return preset;
}

function presetSpec(id: string): string {
  return requirePreset(id).spec;
}

/** "10–20 KB" or "≤ 20 KB", straight from a preset. */
function kbWindow(id: string): string {
  const { minKB, maxKB } = requirePreset(id);
  return minKB ? `${minKB}–${maxKB} KB` : `≤ ${maxKB} KB`;
}

/** Target sizes for the "compress PDF to …" family. */
const PDF_SIZE_TARGETS = [
  ...[50, 100, 200, 300, 500].map((kb) => ({ kb, label: `${kb} KB`, slug: `${kb}kb` })),
  { kb: 1024, label: "1 MB", slug: "1mb" },
];

/** Generates the "compress PDF to N KB" family from one template. */
const compressPdfPages: ToolPage[] = PDF_SIZE_TARGETS.map(({ kb, label, slug }) => ({
  slug: `compress-pdf-to-${slug}`,
  title: `Compress PDF to ${label} Online — Free, No Upload`,
  metaDescription: `Compress a PDF to under ${label} directly in your browser. Free, unlimited, no signup — your file never leaves your device.`,
  workspaceQuery: `?action=compress&maxkb=${kb}`,
  intro: `Many exam portals and government forms reject PDFs over ${label}. This tool compresses your PDF to fit under ${label} entirely in your browser — nothing is uploaded to any server.`,
  steps: [
    "Drop your PDF into the workspace below.",
    `The ${label} target is already selected — press Compress.`,
    "Download the compressed PDF and upload it to the portal.",
  ],
}));

const imageKbPages: ToolPage[] = [20, 50, 100, 200].map((kb) => ({
  slug: `resize-image-to-${kb}kb`,
  title: `Resize Image to ${kb} KB — Photo & JPG, Exact Size, Free`,
  metaDescription: `Reduce a photo, JPG or PNG to under ${kb} KB in your browser. Free and private — the image never leaves your device.`,
  workspaceQuery: `?action=compress&maxkb=${kb}`,
  intro: `Need an image under ${kb} KB for a form upload? This tool compresses it to fit — guaranteed under the limit, processed locally in your browser.`,
  steps: [
    "Drop your photo or scan into the workspace.",
    `The ${kb} KB target is preset — press Compress.`,
    "Download the resized image.",
  ],
}));

const examPages: ToolPage[] = [
  {
    slug: "ssc-photo-resize",
    title: "SSC Photo & Signature Resizer — 20–50 KB Photo, 10–20 KB Signature",
    metaDescription:
      "Resize your photo and signature to SSC specifications (JPEG, exact dimensions and KB limits) free in your browser.",
    workspaceQuery: "?action=compress&preset=ssc-photo",
    intro:
      "SSC's One-Time Registration rejects photos and signatures that don't meet exact size limits. This tool outputs SSC-ready files in one click.",
    steps: [
      "Drop your photo (or signature) into the workspace.",
      "The SSC preset is already selected — switch to SSC Signature if needed.",
      "Press Compress and download the upload-ready file.",
    ],
  },
  {
    slug: "upsc-photo-resize",
    title: "UPSC Photo & Signature Resizer — 20–300 KB, Upload Ready",
    metaDescription:
      "Make your photo and signature UPSC upload-ready (JPEG, 20–300 KB) free in your browser. No upload, no signup.",
    workspaceQuery: "?action=compress&preset=upsc-photo",
    intro:
      "UPSC's online application enforces strict photo and signature size windows. Get a compliant file in one click, processed locally.",
    steps: [
      "Drop your photo or signature into the workspace.",
      "The UPSC preset is preselected.",
      "Press Compress and download.",
    ],
  },
  {
    slug: "neet-photo-resize",
    title: "NEET Photo Size & Signature Resizer — NTA Specs, Free",
    metaDescription:
      "Resize your NEET photo (10–200 KB) and signature (4–30 KB) to NTA specifications, free and in-browser.",
    workspaceQuery: "?action=compress&preset=neet-photo",
    intro:
      "NTA's NEET application rejects files outside its size windows. This tool produces compliant files instantly in your browser.",
    steps: [
      "Drop your photo or signature.",
      "Pick NEET Photo or NEET Signature.",
      "Compress and download.",
    ],
  },
  {
    slug: "resize-signature-to-20kb",
    title: "Resize Signature to 20 KB — SSC, Bank & Govt Forms",
    metaDescription:
      "Compress your signature image to under 20 KB (with a 10 KB minimum where required) directly in your browser. Free.",
    workspaceQuery: "?action=compress&preset=ssc-signature",
    intro:
      "Signature uploads for SSC, banking and other government forms usually require 10–20 KB JPEGs. Get one in a single click.",
    steps: [
      "Drop a photo or scan of your signature.",
      "The 10–20 KB signature preset is selected.",
      "Compress and download.",
    ],
  },
];

const utilityPages: ToolPage[] = [
  {
    slug: "merge-pdf",
    title: "Merge PDF Files Online — Free, Private, No Limits",
    metaDescription:
      "Combine multiple PDFs into one, in any order, directly in your browser. Free and unlimited — files never leave your device.",
    workspaceQuery: "?action=merge",
    intro:
      "Combine certificates, chapters or scans into a single PDF. Drag to reorder, merge, download — all locally in your browser.",
    steps: ["Drop two or more PDFs.", "Arrange the order.", "Press Merge and download."],
  },
  {
    slug: "split-pdf",
    title: "Split PDF Online — Extract Pages Free, No Upload",
    metaDescription:
      "Extract pages or split a PDF into separate files in your browser. Free, private, unlimited.",
    workspaceQuery: "?action=split",
    intro:
      "Pull out the pages you need — a range like 2-5, single pages, or every page as its own file.",
    steps: ["Drop your PDF.", "Type a page range like 1-3, 7.", "Extract and download."],
  },
  {
    slug: "jpg-to-pdf",
    // One page for both "jpg to pdf" (7.48M/mo) and "image to pdf" (2.74M/mo):
    // same intent, so a second page would only compete with this one.
    title: "JPG to PDF — Convert Images & Photos to PDF, Free",
    metaDescription:
      "Convert JPG, PNG or WebP images and phone photos into a single PDF in your browser. Free, private, no upload.",
    workspaceQuery: "?action=images-to-pdf",
    intro:
      "Turn photos and scans into a clean A4 PDF — one image per page, orientation handled automatically.",
    steps: ["Drop one or more images.", "Order them as needed.", "Convert and download the PDF."],
  },
  {
    slug: "pdf-to-jpg",
    title: "PDF to JPG Converter — Every Page as an Image, Free",
    metaDescription:
      "Convert PDF pages to high-quality JPG or PNG images in your browser. Free, no upload.",
    workspaceQuery: "?action=convert",
    intro: "Export every page of a PDF as a crisp image, bundled into a ZIP when there are many.",
    steps: ["Drop your PDF.", "Choose JPG or PNG.", "Convert and download."],
  },
  {
    slug: "rotate-pdf",
    title: "Rotate PDF Pages Online — Free & Private",
    metaDescription:
      "Rotate, reorder or delete PDF pages visually in your browser. Free, unlimited, no upload.",
    workspaceQuery: "?action=pages",
    intro:
      "Fix sideways scans in seconds: rotate individual pages, drag to reorder, remove blanks — then download.",
    steps: ["Drop your PDF.", "Rotate/reorder/delete pages on the thumbnails.", "Apply and download."],
  },
  {
    slug: "us-passport-photo",
    title: "US Passport Photo Tool — 2×2 inch, 600×600 px, Free Online",
    metaDescription:
      "Make a US passport photo online: 2×2 inch (600×600 px), under 240 KB, with head-position guides. Free and private — your photo never leaves your device.",
    workspaceQuery: "?action=photo&preset=us-passport-photo",
    intro:
      "Create a US passport photo to the official 2×2 inch (600×600 px) square format. Position your face using the built-in head guides, then export at the exact size and file size required — processed entirely in your browser.",
    steps: [
      "Drop your photo into the workspace.",
      "The US Passport size is already selected — drag and zoom to fit the guides.",
      "Create the photo and download it.",
    ],
  },
  {
    slug: "dv-lottery-photo",
    title: "DV Lottery Photo Tool — 600×600 px, Under 240 KB, Free",
    metaDescription:
      "Resize and crop your Green Card DV Lottery photo to 600×600 px under 240 KB, free and in your browser. Nothing uploaded.",
    workspaceQuery: "?action=photo&preset=us-dv-lottery-photo",
    intro:
      "The Diversity Visa entry form rejects photos that aren't a square 600×600 px under 240 KB. This tool crops to that spec exactly, with guides for head position — all locally in your browser.",
    steps: [
      "Drop your photo into the workspace.",
      "The DV Lottery spec is preselected — frame your face inside the guides.",
      "Create and download the compliant photo.",
    ],
  },
  {
    slug: "schengen-visa-photo",
    title: "Schengen Visa Photo — 35×45 mm Online, Free & Private",
    metaDescription:
      "Crop and resize your Schengen visa photo to 35×45 mm (413×531 px) under 300 KB. Free, in-browser, nothing uploaded.",
    workspaceQuery: "?action=photo&preset=schengen-visa-photo",
    intro:
      "Prepare a Schengen visa photo at the standard 35×45 mm European format, with head-position guides and an exact file-size target. Everything runs in your browser.",
    steps: [
      "Drop your photo into the workspace.",
      "The 35×45 mm Schengen size is preselected.",
      "Frame your face inside the guides, then create and download.",
    ],
  },
  {
    slug: "uk-passport-photo",
    title: "UK Passport Photo Tool — 600×750 px Digital Photo, Free",
    metaDescription:
      "Create a UK passport digital photo (minimum 600×750 px) with head guides, free and in your browser. Your photo is never uploaded.",
    workspaceQuery: "?action=photo&preset=uk-passport-photo",
    intro:
      "Prepare a UK passport digital photo at the required minimum 600×750 px, framed with head-position guides. Processed locally — nothing leaves your device.",
    steps: [
      "Drop your photo into the workspace.",
      "The UK Passport size is preselected.",
      "Adjust the framing, then create and download.",
    ],
  },
  {
    slug: "passport-photo-maker",
    title: "Passport Size Photo Maker — Exact Size & KB, Free Online",
    metaDescription:
      "Make a passport, visa or exam photo online: crop with head guides, whiten the background, and export at exact pixel size and KB. Free, nothing uploaded.",
    workspaceQuery: "?action=photo",
    intro:
      "Turn a normal photo into a compliant passport, visa or exam photo. Position the face using official head guides, optionally whiten a plain background, and export at the exact dimensions and file size the portal demands — all in your browser.",
    steps: [
      "Drop your photo into the workspace.",
      "Pick the size (Passport, UPSC, SSC, NEET, JEE, PAN or custom).",
      "Drag and zoom to fit the guides, then create and download.",
    ],
  },
  {
    slug: "ocr-pdf",
    title: "OCR PDF & Images Online — Scan to Text, Free & Private",
    metaDescription:
      "Extract text from scanned PDFs and photos, or make a scan searchable — free, in your browser. Supports English, Hindi and more. Nothing uploaded.",
    workspaceQuery: "?action=ocr",
    intro:
      "Turn a scanned document or photo into editable text, or add an invisible text layer so a scan becomes searchable. OCR runs entirely in your browser — your file is never uploaded.",
    steps: [
      "Drop a scanned PDF or image into the workspace.",
      "Choose your language(s) and output — text or searchable PDF.",
      "Run OCR and copy the text or download the result.",
    ],
  },
  {
    slug: "image-to-text",
    title: "Image to Text (OCR) — Free Online Photo to Text",
    metaDescription:
      "Extract text from a photo or screenshot in your browser. Free, private, supports many languages — nothing uploaded.",
    workspaceQuery: "?action=ocr",
    intro:
      "Pull the text out of a photo, screenshot or scan in seconds. Processed locally in your browser and downloadable as a .txt file.",
    steps: [
      "Drop an image into the workspace.",
      "Pick the language(s) in the OCR panel.",
      "Extract the text, then copy or download it.",
    ],
  },
  {
    slug: "watermark-pdf",
    title: "Add Watermark to PDF — Free, In-Browser, No Upload",
    metaDescription:
      "Stamp CONFIDENTIAL, DRAFT or any text diagonally across every PDF page — free, private, processed in your browser.",
    workspaceQuery: "?action=stamp",
    intro:
      "Protect your documents before sharing: add a diagonal text watermark to every page with adjustable opacity. Text stays selectable — pages are not rasterized.",
    steps: [
      "Drop your PDF into the workspace.",
      "Type the watermark text and set opacity.",
      "Apply and download.",
    ],
  },
  {
    slug: "add-page-numbers-to-pdf",
    title: "Add Page Numbers to PDF Online — Free & Private",
    metaDescription:
      "Add 1/N page numbers to any PDF in your browser. Free, unlimited, nothing uploaded.",
    workspaceQuery: "?action=stamp",
    intro:
      "Number every page of a PDF (1 / N, bottom center) in seconds — useful for reports, submissions and printed documents.",
    steps: [
      "Drop your PDF.",
      "Tick 'Add page numbers'.",
      "Apply and download.",
    ],
  },
  {
    slug: "signature-background-remover",
    title: "Signature Background Remover — Photo to Clean Signature, Free",
    metaDescription:
      "Turn a photo of your signature into a clean transparent PNG or white-background JPG in your browser. Free, private, no upload.",
    workspaceQuery: "?action=signature",
    intro:
      "Photograph your signature on plain paper and get a clean cutout — background removed, cropped, ready for documents and exam portals. Processed entirely in your browser.",
    steps: [
      "Drop a photo of your signature.",
      "Adjust sensitivity if needed; pick black or blue ink.",
      "Download as transparent PNG or white-background JPG.",
    ],
  },
  {
    slug: "text-to-pdf",
    title: "Write & Export to PDF — Free Online Writing Pad",
    metaDescription:
      "Type a document and export it as PDF, Word (DOCX), Markdown, HTML or TXT — free, in your browser.",
    workspaceQuery: "/write",
    intro:
      "Skip the word processor. Write in the pad (headings and lists supported) and export straight to PDF or DOCX.",
    steps: ["Open the writing pad.", "Type your document.", "Export as PDF, DOCX, HTML, Markdown or TXT."],
  },
];

/** English pages for high-demand, low-difficulty queries (volume/mo, KD 0–100). */
const demandPages: ToolPage[] = [
  {
    // "compress pdf" 2.74M (KD 54), "pdf size reducer" 1.22M (KD 32), "reduce pdf size" 1.22M.
    slug: "compress-pdf",
    title: "Compress PDF — PDF Size Reducer Online, Free & Private",
    metaDescription:
      "Reduce PDF size to the exact limit a form or email accepts — 100 KB, 200 KB, 500 KB or 1 MB. Free, unlimited, in your browser, nothing uploaded.",
    workspaceQuery: "?action=compress",
    intro:
      "Shrink a PDF to the size a portal, form or email will accept. Pick a target and DocSpace compresses it page by page until it fits — entirely in your browser, so private documents never touch a server.",
    steps: [
      "Drop your PDF into the workspace.",
      "Choose a target size — such as Under 200 KB — or type your own.",
      "Press Compress and download the smaller PDF.",
    ],
    faqs: [
      {
        q: "Will the text stay selectable?",
        a: "To reach small sizes, pages are re-encoded as images, so text in the compressed copy can't be selected. Keep the original for editing and upload the compressed copy.",
      },
      {
        q: "What if my PDF is already small enough?",
        a: "It's returned untouched — DocSpace never degrades a file more than it needs to.",
      },
      {
        q: "Is it safe for confidential documents?",
        a: "Yes. The PDF is processed on your device and never uploaded; the site's security policy blocks sending files anywhere.",
      },
    ],
  },
  {
    // "signature resize" 90.5K/mo, KD 0.
    slug: "signature-resize",
    title: "Signature Resize Online — 10 KB, 20 KB & Exam Sizes, Free",
    metaDescription:
      "Resize your signature to the exact KB and size forms require — SSC, NEET, JEE, UPSC, PAN and more. Free, in your browser, no upload.",
    workspaceQuery: "?action=compress&preset=ssc-signature",
    intro:
      "Exam and government portals reject signatures that are too big, too small or the wrong shape. Pick your form's preset and DocSpace produces a JPEG inside the exact KB window. If your signature is a phone photo of paper, run Extract signature first to remove the background.",
    steps: [
      "Drop a photo or scan of your signature.",
      "Choose your form's signature preset (SSC is preselected) or type a custom KB size.",
      "Press Compress and download the upload-ready JPEG.",
    ],
    faqs: [
      {
        q: "What size should my signature be?",
        a: `It depends on the form. SSC: ${presetSpec("ssc-signature")}. UPSC: ${presetSpec("upsc-signature")}. NEET: ${presetSpec("neet-signature")}. JEE Main: ${presetSpec("jee-signature")}. PAN: ${presetSpec("pan-signature")}. Always check the current notice.`,
      },
      {
        q: "My signature photo has a grey background — is that a problem?",
        a: "Portals often reject it. Use Extract signature to remove the paper background, then compress the clean result to the required size.",
      },
    ],
  },
  {
    // "ssc signature resize" 6.6K/mo, KD 0 — searched more than "ssc photo resize".
    slug: "ssc-signature-resize",
    title: `SSC Signature Resize — ${kbWindow("ssc-signature")} JPEG, Free Online`,
    metaDescription: `Resize your signature for SSC (CGL, CHSL, MTS, GD): ${presetSpec("ssc-signature")}. Free, in your browser, nothing uploaded.`,
    workspaceQuery: "?action=compress&preset=ssc-signature",
    intro: `SSC's One-Time Registration accepts a signature only within its size window — ${presetSpec("ssc-signature")}. Drop a photo or scan of your signature and DocSpace outputs a file that fits, with a warning if the image is too plain to reach the minimum.`,
    steps: [
      "Drop a photo or scan of your signature.",
      "SSC Signature is preselected — press Compress.",
      "Download the JPEG and upload it to the SSC portal.",
    ],
    faqs: [
      {
        q: "What is the SSC signature size?",
        a: `${presetSpec("ssc-signature")}. Check the latest SSC notice before submitting.`,
      },
      {
        q: "What about the SSC photo?",
        a: `The SSC photo is ${presetSpec("ssc-photo")} — choose the SSC Photo preset in the same tool.`,
      },
    ],
  },
  {
    // "pan card photo size" 8.1K/mo, KD 0.
    slug: "pan-card-photo-size",
    title: "PAN Card Photo Size — Resize Photo & Signature for PAN, Free",
    metaDescription: `PAN card photo: ${presetSpec("pan-photo")}; signature: ${presetSpec("pan-signature")}. Resize both free in your browser.`,
    workspaceQuery: "?action=compress&preset=pan-photo",
    intro: `The online PAN application only accepts a photo and signature in exact sizes. DocSpace resizes both to fit — photo: ${presetSpec("pan-photo")}; signature: ${presetSpec("pan-signature")} — entirely in your browser.`,
    steps: [
      "Drop your photo (or signature) into the workspace.",
      "PAN Photo is preselected — switch to PAN Signature for the signature.",
      "Press Compress and download the files for your PAN application.",
    ],
    faqs: [
      {
        q: "What is the PAN card photo size?",
        a: `${presetSpec("pan-photo")}. Instructions can differ between Protean (NSDL) and UTIITSL — check the form you are using.`,
      },
      { q: "What is the PAN card signature size?", a: `${presetSpec("pan-signature")}.` },
    ],
  },
  {
    // "jee main photo size" 880/mo, KD 0.
    slug: "jee-main-photo-size",
    title: "JEE Main Photo Size & Signature — Resize to NTA Specs, Free",
    metaDescription: `JEE Main photo: ${presetSpec("jee-photo")}; signature: ${presetSpec("jee-signature")}. Crop and resize free in your browser.`,
    workspaceQuery: "?action=photo&preset=jee-photo",
    intro: `NTA's JEE Main form checks your photo and signature sizes on upload. Frame your photo with the head guides and export it at the JEE Main size (${presetSpec("jee-photo")}), then resize your signature (${presetSpec("jee-signature")}) with the compress tool.`,
    steps: [
      "Drop your photo into the workspace — JEE Photo is preselected.",
      "Drag and zoom so your face fits the guides, then create the photo.",
      "For the signature, open Compress / Resize and choose JEE Signature.",
    ],
    faqs: [
      {
        q: "What is the JEE Main photo size?",
        a: `${presetSpec("jee-photo")}. Always check NTA's current information bulletin before submitting.`,
      },
      { q: "What is the JEE Main signature size?", a: `${presetSpec("jee-signature")}.` },
    ],
  },
];

/**
 * Hinglish pages — how most Indian users search ("pdf kaise banaye" 12.1K/mo
 * vs 320 in Devanagari). The passport page is bilingual because
 * "पासपोर्ट साइज फोटो" itself has 4.4K/mo.
 */
const hinglishPages: ToolPage[] = [
  {
    // "photo ka size kaise kam kare" 1.3K + "photo ka kb kaise kam kare" 480.
    slug: "photo-ka-size-kaise-kam-kare",
    locale: "hi-Latn",
    translationOf: "resize-image-to-50kb",
    title: "Photo Ka Size Kaise Kam Kare — 20 KB, 50 KB, Free Online",
    metaDescription:
      "Exam form ke liye photo ka size (KB) kam karein — 20 KB, 50 KB ya SSC, UPSC, NEET preset. Free, bina signup, photo upload nahi hoti.",
    workspaceQuery: "?action=compress&maxkb=50",
    intro:
      "Form bharte waqt ‘file size bahut bada hai’ ya ‘photo 50 KB se kam honi chahiye’ jaisi error aa rahi hai? Photo drop karein, KB target chunein (ya SSC, UPSC, NEET jaisa exam preset), aur sahi size ki JPG download karein. Sab kuch aapke browser mein hota hai.",
    steps: [
      "Workspace kholein aur apni photo drop karein.",
      "50 KB pehle se chuna hai — chahein to exam preset ya apna KB size chunein.",
      "‘Compress’ dabayein aur photo download karein.",
    ],
    faqs: [
      {
        q: "Photo ka KB kaise kam kare?",
        a: "Upar diye tool mein photo daalein aur target KB chunein. DocSpace quality ko tab tak adjust karta hai jab tak photo limit ke andar na aa jaye — aur limit ke andar sabse achhi quality rakhta hai.",
      },
      {
        q: "Kya photo ki quality kharab hogi?",
        a: "Utni hi kam hogi jitna zaroori hai. Limit jitni badi, quality utni behtar — badi resolution wali original photo se shuru karein.",
      },
      {
        q: "Exam mein minimum KB bhi maanga hai to?",
        a: "SSC, UPSC, NEET jaise presets mein minimum aur maximum dono set hain. Agar photo minimum se chhoti ban jaye to DocSpace warning dikhata hai.",
      },
    ],
  },
  {
    // "pdf ka size kaise kam kare" 1.3K/mo.
    slug: "pdf-ka-size-kaise-kam-kare",
    locale: "hi-Latn",
    translationOf: "compress-pdf",
    title: "PDF Ka Size Kaise Kam Kare — 100 KB, 200 KB Tak, Free",
    metaDescription:
      "Form ya portal ke liye PDF ka size kam karein — 100 KB, 200 KB, 500 KB ya 1 MB. Free, bina signup, PDF kahin upload nahi hoti.",
    workspaceQuery: "?action=compress&maxkb=200",
    intro:
      "Portal ‘file size too large’ bol raha hai? Target size chunein — jaise 100 KB ya 200 KB — aur DocSpace aapki PDF ko us size ke andar le aayega. Seedha aapke browser mein, bina upload ke.",
    steps: [
      "Workspace kholein aur apni PDF drop karein.",
      "200 KB pehle se chuna hai — zaroorat ho to ‘Under 100 KB’ ya apna size chunein.",
      "‘Compress’ dabayein aur chhoti PDF download karein.",
    ],
    faqs: [
      {
        q: "Kya PDF ka text select ho payega?",
        a: "Bahut chhote size tak le jaane ke liye pages ko image mein badla jata hai, isliye compressed copy ka text select nahi hota. Editing ke liye original rakhein, upload ke liye compressed copy use karein.",
      },
      {
        q: "Agar PDF pehle se chhoti hai to?",
        a: "Use bina badle wapas de diya jata hai — DocSpace file ko zaroorat se zyada kharab nahi karta.",
      },
      {
        q: "Kya meri PDF safe hai?",
        a: "Haan. PDF aapke device par hi process hoti hai, kahin upload nahi hoti.",
      },
    ],
  },
  {
    // "pdf kaise banaye" 12.1K/mo, KD 2.
    slug: "pdf-kaise-banaye",
    locale: "hi-Latn",
    title: "PDF Kaise Banaye — Photo Se Ya Likhkar, Free Online",
    metaDescription:
      "Mobile ya computer par PDF banayein: photos ko ek PDF mein jodein ya likhkar PDF download karein. Free, bina signup, file upload nahi hoti.",
    workspaceQuery: "?action=images-to-pdf",
    intro:
      "PDF banane ke do aasaan tareeke hain: apni photos ya scan kiye documents ko ek PDF mein jodein, ya Write page par likhein (Hindi mein bhi) aur seedha PDF download karein. Sab kuch aapke browser mein hota hai — koi app install nahi, koi upload nahi.",
    steps: [
      "Workspace kholein aur photos drop karein (ya ‘click to browse’ dabayein).",
      "‘Images → one PDF’ mein photos ka order set karein.",
      "‘Create PDF’ dabayein aur PDF download karein.",
    ],
    faqs: [
      {
        q: "Likh kar PDF kaise banaye?",
        a: "Write page kholein, apna text likhein (Hindi aur English dono), aur ‘PDF’ par click karein. Resume, application aur letter ke templates bhi hain.",
      },
      {
        q: "Mobile par PDF kaise banaye?",
        a: "Chrome ya kisi bhi browser mein yeh page kholein, photo kheenchein ya gallery se chunein, aur PDF bana lein. Koi app install karne ki zaroorat nahi.",
      },
      {
        q: "Kya PDF banane ke paise lagte hain?",
        a: "Nahi — bilkul free, bina limit aur bina watermark.",
      },
    ],
  },
  {
    // "photo ko pdf kaise banaye" 4.4K/mo.
    slug: "photo-ko-pdf-kaise-banaye",
    locale: "hi-Latn",
    translationOf: "jpg-to-pdf",
    title: "Photo Ko PDF Kaise Banaye — JPG Se PDF, Free Online",
    metaDescription:
      "Ek ya kai photos ko ek PDF mein badlein — mobile ya computer par. Free, bina signup, photos upload nahi hoti.",
    workspaceQuery: "?action=images-to-pdf",
    intro:
      "Marksheet, Aadhaar ya kisi document ki photo ko PDF mein badalna hai? Photos drop karein, order set karein, aur ek saaf A4 PDF download karein — har photo ek page par, seedha aapke browser mein.",
    steps: [
      "Workspace kholein aur apni photos drop karein.",
      "Photos ka order arrows se set karein.",
      "‘Create PDF’ dabayein aur PDF download karein.",
    ],
    faqs: [
      {
        q: "Kai photos ko ek PDF mein kaise jodein?",
        a: "Saari photos ek saath drop karein — har photo ek A4 page ban jaati hai. Order arrows se badal sakte hain.",
      },
      {
        q: "PDF ka size bhi kam karna ho to?",
        a: "Bani hui PDF ko workspace mein dobara daalein aur ‘Compress / Resize’ se use 100 KB, 200 KB ya kisi bhi limit tak chhota karein.",
      },
    ],
  },
  {
    // "passport size photo kaise banaye" 1K + "पासपोर्ट साइज फोटो" 4.4K/mo (KD 0).
    slug: "passport-size-photo-kaise-banaye",
    locale: "hi-Latn",
    translationOf: "passport-photo-maker",
    title: "Passport Size Photo Kaise Banaye — पासपोर्ट साइज फोटो Online",
    metaDescription:
      "Ghar par li photo se passport size photo banayein — guides ke saath crop, background safed, sahi KB. पासपोर्ट साइज फोटो free, bina upload.",
    workspaceQuery: "?action=photo&preset=passport-photo",
    intro:
      "Mobile se li gayi photo se passport size photo banayein: guides ke saath chehra set karein, saadi deewar wala background safed karein, aur passport ya exam form ke liye sahi size (pixels aur KB) mein download karein. पासपोर्ट साइज फोटो — free, bina upload.",
    steps: [
      "Apni photo drop karein — Passport size pehle se chuna hai.",
      "Zaroorat ho to SSC, UPSC, NEET, JEE ya PAN size chunein.",
      "Photo ko drag aur zoom karke guides mein fit karein, phir ‘Create photo’ dabayein.",
    ],
    faqs: [
      {
        q: "Passport size photo ka size kya hota hai?",
        a: `India mein aam taur par 3.5 × 4.5 cm. Har form ki apni pixel aur KB limit hoti hai — jaise Passport Seva: ${presetSpec("passport-photo")}. DocSpace ke presets mein yeh pehle se set hai.`,
      },
      {
        q: "Kya background safed karna zaroori hai?",
        a: "Zyada tar forms mein haan. ‘Whiten background’ saadi deewar ke saamne li gayi photo par sabse achha kaam karta hai — bheed wale background par dobara photo lein.",
      },
    ],
  },
];

export const TOOL_PAGES: ToolPage[] = [
  ...compressPdfPages,
  ...imageKbPages,
  ...examPages,
  ...utilityPages,
  ...demandPages,
  ...hinglishPages,
];

export function getToolPage(slug: string): ToolPage | undefined {
  return TOOL_PAGES.find((page) => page.slug === slug);
}

export function pageLocale(page: ToolPage): PageLocale {
  return page.locale ?? "en";
}

/** A page and its other-language twin, found from either side (drives hreflang). */
export function translationPair(page: ToolPage): { en: ToolPage; hi: ToolPage } | null {
  if (page.translationOf) {
    const en = getToolPage(page.translationOf);
    return en ? { en, hi: page } : null;
  }
  const hi = TOOL_PAGES.find((candidate) => candidate.translationOf === page.slug);
  return hi ? { en: page, hi } : null;
}

/** The tool a page opens ("compress", "photo", "write"…), used to group pages. */
export function pageAction(page: ToolPage): string {
  if (page.workspaceQuery.startsWith("/")) return page.workspaceQuery.slice(1);
  return new URLSearchParams(page.workspaceQuery).get("action") ?? "";
}

/** Of a page's related links, how many go to pages for the same tool. */
const SAME_TOOL_LINKS = 6;

/**
 * Pages to link from a page's "More tools" list: up to SAME_TOOL_LINKS pages
 * for the same tool, the rest "explore" links to other tools (topped up with
 * more same-tool pages if there aren't enough others). Within each group the
 * same language comes first, then the pages that follow this one in the
 * registry, wrapping around.
 *
 * The explore slots are what guarantee SEO coverage: a tool with a single
 * page (e.g. merge) would otherwise never be linked, because pages in big
 * groups fill every slot with their own tool. A test asserts no orphans.
 */
export function relatedPages(page: ToolPage, limit = 10): ToolPage[] {
  const total = TOOL_PAGES.length;
  const index = TOOL_PAGES.indexOf(page);
  const ranked = TOOL_PAGES.filter((candidate) => candidate !== page)
    .map((candidate) => ({
      candidate,
      sameTool: pageAction(candidate) === pageAction(page),
      sameLocale: pageLocale(candidate) === pageLocale(page),
      distance: (TOOL_PAGES.indexOf(candidate) - index + total) % total,
    }))
    .sort((a, b) => Number(b.sameLocale) - Number(a.sameLocale) || a.distance - b.distance);

  const sameTool = ranked.filter((entry) => entry.sameTool);
  const explore = ranked.filter((entry) => !entry.sameTool);
  return [...sameTool.slice(0, SAME_TOOL_LINKS), ...explore, ...sameTool.slice(SAME_TOOL_LINKS)]
    .slice(0, limit)
    .map((entry) => entry.candidate);
}
