export type CoverThemeId = 'borahae' | 'proof' | 'rose' | 'navy' | 'golden';

export interface CoverTheme {
  id: CoverThemeId;
  label: string;
  surface: string;
  surfaceHighlight: string;
  surfaceDeep: string;
  spineGroove: string;
  foilPrimary: string;
  foilMuted: string;
  swatch: string;
}

export const DEFAULT_COVER_THEME: CoverThemeId = 'borahae';

export const COVER_THEMES: Record<CoverThemeId, CoverTheme> = {
  borahae: {
    id: 'borahae',
    label: 'Borahae',
    surface: '#2C164C',
    surfaceHighlight: '#3E216B',
    surfaceDeep: '#1B0D31',
    spineGroove: '#120822',
    foilPrimary: '#EAD08B',
    foilMuted: 'rgba(234, 208, 139, 0.6)',
    swatch: '#3A1E66',
  },
  proof: {
    id: 'proof',
    label: 'Proof',
    surface: '#1D1A26',
    surfaceHighlight: '#2B2638',
    surfaceDeep: '#110F17',
    spineGroove: '#0A090F',
    foilPrimary: '#E4CA86',
    foilMuted: 'rgba(228, 202, 134, 0.58)',
    swatch: '#1D1A26',
  },
  rose: {
    id: 'rose',
    label: 'Seoul Rose',
    surface: '#51203B',
    surfaceHighlight: '#6A2B4E',
    surfaceDeep: '#361326',
    spineGroove: '#260C1B',
    foilPrimary: '#F0D594',
    foilMuted: 'rgba(240, 213, 148, 0.58)',
    swatch: '#51203B',
  },
  navy: {
    id: 'navy',
    label: 'Indigo',
    surface: '#14233C',
    surfaceHighlight: '#1D3254',
    surfaceDeep: '#0D182A',
    spineGroove: '#0A1322',
    foilPrimary: '#DFBD72',
    foilMuted: 'rgba(223, 189, 114, 0.55)',
    swatch: '#14233C',
  },
  golden: {
    id: 'golden',
    label: 'Golden',
    surface: '#4B341E',
    surfaceHighlight: '#634528',
    surfaceDeep: '#322212',
    spineGroove: '#24170C',
    foilPrimary: '#F2D896',
    foilMuted: 'rgba(242, 216, 150, 0.62)',
    swatch: '#4B341E',
  },
};

export interface EditorialContentPage {
  kind: 'editorial';
  id: string;
  chapter: string;
  title: string;
  location: string;
  date: string;
  body: string;
  pullQuote?: string;
  imageUrl?: string;
  imageCaption?: string;
  stampCode?: string;
}

export interface PdfContentPage {
  kind: 'pdf';
  id: string;
  pageNumber: number;
  imageUrl: string;
  width: number;
  height: number;
}

export type DocumentContentPage = EditorialContentPage | PdfContentPage;

export type FlipbookPageItem =
  | { type: 'front-cover'; id: string }
  | { type: 'inside-front'; id: string }
  | { type: 'content'; id: string; displayNumber: number; content: DocumentContentPage }
  | { type: 'stamps-colophon'; id: string }
  | { type: 'inside-back'; id: string }
  | { type: 'back-cover'; id: string };

export interface BookDimensions {
  pageWidth: number;
  pageHeight: number;
  isSpreadMode: boolean;
}

export const MIN_ZOOM = 0.75;
export const MAX_ZOOM = 1.65;
export const ZOOM_STEP = 0.15;
export const MOBILE_BREAKPOINT = 768;
export const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

export function clampZoom(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, rounded));
}

export function clampAspectRatio(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return 0.72; // Classic passport/monograph portrait ratio
  }
  return Math.max(0.58, Math.min(1.15, ratio));
}

/**
 * Calculates single-page dimensions so the open spread (desktop) or single page (mobile)
 * always sits generously framed above the floating bottom toolbar with zero clipping.
 */
export function computeBookDimensions(
  viewportWidth: number,
  viewportHeight: number,
  pageAspectRatio: number,
  isFullscreen = false,
): BookDimensions {
  const safeWidth = Math.max(320, viewportWidth);
  const safeHeight = Math.max(480, viewportHeight);
  const ratio = clampAspectRatio(pageAspectRatio);
  const isSpreadMode = safeWidth >= MOBILE_BREAKPOINT;

  // In fullscreen mode, expand cleanly to fill the viewport; otherwise reserve desk header/toolbar space
  const horizontalMargin = isFullscreen ? (isSpreadMode ? 24 : 8) : (isSpreadMode ? 112 : 36);
  const verticalReserve = isFullscreen ? (isSpreadMode ? 24 : 16) : (isSpreadMode ? 176 : 168);

  const availableWidth = Math.max(240, safeWidth - horizontalMargin);
  const availableHeight = Math.max(300, safeHeight - verticalReserve);

  const maxSingleWidth = isFullscreen
    ? (isSpreadMode ? availableWidth / 2 : availableWidth)
    : isSpreadMode
      ? Math.min(availableWidth / 2, 520)
      : Math.min(availableWidth, 430);
  const maxSingleHeight = isFullscreen
    ? availableHeight
    : Math.min(availableHeight, isSpreadMode ? 680 : 620);

  // Fit aspect ratio (width / height = ratio) inside maxSingleWidth x maxSingleHeight
  let pageHeight = maxSingleHeight;
  let pageWidth = pageHeight * ratio;

  if (pageWidth > maxSingleWidth) {
    pageWidth = maxSingleWidth;
    pageHeight = pageWidth / ratio;
  }

  return {
    pageWidth: Math.round(pageWidth),
    pageHeight: Math.round(pageHeight),
    isSpreadMode,
  };
}

/**
 * Builds an even-length flipbook page sequence compatible with react-pageflip's
 * showCover={true} hardcover mode:
 * [Front Cover, Inside Front, ...Content Pages, (optional Stamps/Colophon if odd), Inside Back, Back Cover]
 */
export function buildBookPages(contentPages: DocumentContentPage[]): FlipbookPageItem[] {
  const pages: FlipbookPageItem[] = [
    { type: 'front-cover', id: 'front-cover' },
    { type: 'inside-front', id: 'inside-front' },
  ];

  contentPages.forEach((content, index) => {
    pages.push({
      type: 'content',
      id: content.id,
      displayNumber: index + 1,
      content,
    });
  });

  // Ensure total flipbook page count is always even so Back Cover closes cleanly alone
  if (contentPages.length % 2 === 1) {
    pages.push({ type: 'stamps-colophon', id: 'stamps-colophon' });
  }

  pages.push({ type: 'inside-back', id: 'inside-back' });
  pages.push({ type: 'back-cover', id: 'back-cover' });

  return pages;
}

/**
 * Returns horizontal offset (px) to keep closed Front/Back covers optically centered
 * on desktop two-page mode while open spreads sit naturally centered.
 */
export function computeDeskCenterOffset(
  currentPageIndex: number,
  totalBookPages: number,
  pageWidth: number,
  isSpreadMode: boolean,
): number {
  if (!isSpreadMode || totalBookPages < 2) {
    return 0;
  }
  if (currentPageIndex === 0) {
    return -Math.round(pageWidth / 2);
  }
  if (currentPageIndex >= totalBookPages - 1) {
    return Math.round(pageWidth / 2);
  }
  return 0;
}

/**
 * Formats human-readable page status for the floating toolbar (e.g., "Front Cover",
 * "Page 4 of 24", "Pages 2–3 of 10", "Back Cover").
 */
export function formatPageLabel(
  currentPageIndex: number,
  totalBookPages: number,
  isSpreadMode: boolean,
): string {
  if (totalBookPages <= 0) {
    return 'Page 0 of 0';
  }
  const safeIndex = Math.max(0, Math.min(totalBookPages - 1, currentPageIndex));
  if (safeIndex === 0) {
    return `Cover · ${totalBookPages} pages`;
  }
  if (safeIndex === totalBookPages - 1) {
    return `Back Cover · ${totalBookPages} pages`;
  }

  const interiorTotal = Math.max(1, totalBookPages - 2);
  if (!isSpreadMode) {
    return `Page ${safeIndex} of ${interiorTotal}`;
  }

  // In desktop spread mode with showCover=true, interior spreads pair (1,2), (3,4), ...
  const leftIndex = safeIndex % 2 === 1 ? safeIndex : Math.max(1, safeIndex - 1);
  const rightIndex = Math.min(interiorTotal, leftIndex + 1);
  if (leftIndex === rightIndex) {
    return `Page ${leftIndex} of ${interiorTotal}`;
  }
  return `Pages ${leftIndex}–${rightIndex} of ${interiorTotal}`;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePdfFile(file: { name: string; type: string; size: number }): FileValidationResult {
  const lowerName = file.name.trim().toLowerCase();
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = lowerName.endsWith('.pdf');

  if (!isPdfMime && !isPdfExt) {
    return {
      valid: false,
      error: 'Please select a PDF document (.pdf). Other file formats cannot be bound into the passport.',
    };
  }
  if (file.size === 0) {
    return {
      valid: false,
      error: 'This PDF file appears to be empty (0 bytes). Please choose another document.',
    };
  }
  if (file.size > MAX_PDF_BYTES) {
    return {
      valid: false,
      error: 'PDF files over 50 MB are too large for browser rendering. Please try a smaller document.',
    };
  }
  return { valid: true };
}

export function deriveTitleFromFilename(filename: string): string {
  const stripped = filename
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) {
    return 'Untitled Story';
  }
  // Title-case only if fully lowercase or fully uppercase
  if (stripped === stripped.toLowerCase() || stripped === stripped.toUpperCase()) {
    return stripped
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .slice(0, 48);
  }
  return stripped.slice(0, 48);
}
