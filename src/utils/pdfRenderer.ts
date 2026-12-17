import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { decodeFBook, type FBookMetadata } from './fbookFormat';

// Vite-bundled local worker asset so PDF & FBook rendering works 100% offline
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface OpenedBookHandle {
  sourceKind: 'fbook' | 'pdf' | 'note';
  metadata: FBookMetadata;
  rawBytes: Uint8Array;
  pdf: pdfjsLib.PDFDocumentProxy;
  loadingTask: pdfjsLib.PDFDocumentLoadingTask;
  totalPages: number;
  /** True when PDF page 1 serves as full-bleed cover; false for 1-page docs/notes where page 1 sits inside */
  usePage1AsCover: boolean;
  aspectRatio: number;
  coverImageUrl: string;
}

/**
 * Renders a single PDF page to a crisp JPEG data URL.
 * When tintHex is supplied (e.g. active theme paper tone for 3D FBook reading),
 * applies a subtle multiply tint so pages blend into the theme parchment seamlessly.
 */
export async function renderPdfSinglePage(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  options: { isCover?: boolean; tintHex?: string } = {},
): Promise<string> {
  const { isCover = false, tintHex } = options;
  const page = await pdf.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });

  const targetHeight = isCover ? 1280 : 1160;
  const scale = Math.min(2.2, Math.max(1.2, targetHeight / Math.max(1, baseViewport.height)));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Browser 2D canvas context is unavailable for rendering.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  if (!isCover && tintHex) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tintHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  const imageUrl = canvas.toDataURL('image/jpeg', isCover ? 0.92 : 0.9);

  canvas.width = 0;
  canvas.height = 0;

  return imageUrl;
}

async function openPdfPayload(
  sourceKind: 'fbook' | 'pdf' | 'note',
  metadata: FBookMetadata,
  pdfBytes: Uint8Array,
  rawSourceBytes: Uint8Array,
  options: { paperTintHex?: string; forceLeatherCover?: boolean } = {},
): Promise<OpenedBookHandle> {
  const payloadCopy = new Uint8Array(pdfBytes.byteLength);
  payloadCopy.set(pdfBytes);

  const loadingTask = pdfjsLib.getDocument({
    data: payloadCopy,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  if (totalPages === 0) {
    throw new Error('This document contains no renderable pages.');
  }

  const page1 = await pdf.getPage(1);
  const baseViewport = page1.getViewport({ scale: 1 });
  const aspectRatio =
    baseViewport.height > 0 ? baseViewport.width / baseViewport.height : 0.72;

  // Single-page notes/PDFs keep page 1 inside the book so opening the embossed cover reveals the text
  const usePage1AsCover = !options.forceLeatherCover && totalPages >= 2;
  const coverImageUrl = usePage1AsCover
    ? await renderPdfSinglePage(pdf, 1, { isCover: true })
    : '';

  return {
    sourceKind,
    metadata: {
      ...metadata,
      pageCount: totalPages,
    },
    rawBytes: rawSourceBytes,
    pdf,
    loadingTask,
    totalPages,
    usePage1AsCover,
    aspectRatio,
    coverImageUrl,
  };
}

export async function openFBookFromBytes(
  fbookBytes: Uint8Array,
  paperTintHex?: string,
  forceLeatherCover = false,
): Promise<OpenedBookHandle> {
  const decoded = decodeFBook(fbookBytes);
  return openPdfPayload('fbook', decoded.metadata, decoded.payload, fbookBytes, {
    paperTintHex,
    forceLeatherCover,
  });
}

export async function openRawPdfFromBytes(
  pdfBytes: Uint8Array,
  meta: Omit<FBookMetadata, 'version' | 'pageCount'>,
  options: {
    sourceKind?: 'pdf' | 'note';
    paperTintHex?: string;
    forceLeatherCover?: boolean;
  } = {},
): Promise<OpenedBookHandle> {
  return openPdfPayload(
    options.sourceKind ?? 'pdf',
    {
      version: 1,
      ...meta,
      pageCount: 0,
    },
    pdfBytes,
    pdfBytes,
    {
      paperTintHex: options.paperTintHex,
      forceLeatherCover: options.forceLeatherCover,
    },
  );
}

export async function inspectPdfPageCount(pdfBytes: Uint8Array): Promise<number> {
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const task = pdfjsLib.getDocument({ data: copy, useSystemFonts: true });
  const pdf = await task.promise;
  const count = pdf.numPages;
  await pdf.cleanup();
  await task.destroy();
  return count;
}

export async function closeOpenedBook(
  handle: Pick<OpenedBookHandle, 'pdf' | 'loadingTask'> | null,
): Promise<void> {
  if (!handle) return;
  try {
    await handle.pdf.cleanup();
    await handle.loadingTask.destroy();
  } catch {
    // Ignore cleanup errors on unmount
  }
}
