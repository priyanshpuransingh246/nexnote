import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Share2, ZoomIn, ZoomOut } from 'lucide-react';
import type { ThemeSurfaceTokens } from '../data/themes';
import { renderPdfSinglePage, type OpenedBookHandle } from '../utils/pdfRenderer';

interface NormalPdfViewerProps {
  handle: OpenedBookHandle;
  tokens: ThemeSurfaceTokens;
  onBack: () => void;
  onSwitchToFBook: () => void;
  onExportFBook: () => void;
}

/**
 * Clean vertical scroll PDF reader so users can choose to read any PDF normally
 * or switch anytime into the 3D Page-Flip FBook mode.
 */
export const NormalPdfViewer: React.FC<NormalPdfViewerProps> = ({
  handle,
  tokens,
  onBack,
  onSwitchToFBook,
  onExportFBook,
}) => {
  const [renderedPages, setRenderedPages] = useState<Record<number, string>>({});
  const [zoomPercent, setZoomPercent] = useState(100);

  useEffect(() => {
    let cancelled = false;
    setRenderedPages({});

    const renderAllSequentially = async () => {
      for (let pageNum = 1; pageNum <= handle.totalPages; pageNum++) {
        if (cancelled) return;
        try {
          const url = await renderPdfSinglePage(handle.pdf, pageNum, { isCover: false });
          if (cancelled) return;
          setRenderedPages((prev) => ({ ...prev, [pageNum]: url }));
        } catch {
          // Ignore transient unmount cancellation
        }
      }
    };

    void renderAllSequentially();
    return () => {
      cancelled = true;
    };
  }, [handle]);

  const pageNumbers = Array.from({ length: handle.totalPages }, (_, i) => i + 1);

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      {/* Sticky Top Reader Bar */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 backdrop-blur-md sm:px-6"
        style={{
          backgroundColor: tokens.surfaceBg,
          borderBottom: `1px solid ${tokens.borderSubtle}`,
          color: tokens.textPrimary,
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to workspace"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
            style={{ backgroundColor: tokens.surfaceMutedBg, color: tokens.textPrimary }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold sm:text-base">
              {handle.metadata.title}
            </h2>
            <p className="text-[11px]" style={{ color: tokens.textMuted }}>
              PDF View · {handle.totalPages} {handle.totalPages === 1 ? 'page' : 'pages'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            className="hidden items-center gap-1 rounded-xl px-1.5 py-1 sm:flex"
            style={{ backgroundColor: tokens.surfaceMutedBg }}
          >
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.max(70, z - 15))}
              aria-label="Zoom out PDF"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:opacity-75"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-xs tabular-nums">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.min(160, z + 15))}
              aria-label="Zoom in PDF"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:opacity-75"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onExportFBook}
            aria-label="Export or share as .fbook"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tokens.surfaceMutedBg,
              color: tokens.textPrimary,
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Send .fbook</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToFBook}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tokens.accentBg,
              color: tokens.accentOnAccent,
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Open as FBook</span>
          </button>
        </div>
      </header>

      {/* Scrollable High-DPI Pages */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-5 px-4 py-6 pb-20">
        {pageNumbers.map((pageNum) => (
          <div
            key={pageNum}
            className="w-full overflow-hidden rounded-xl shadow-lg"
            style={{
              maxWidth: `${Math.round((720 * zoomPercent) / 100)}px`,
              backgroundColor: '#FFFFFF',
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            {renderedPages[pageNum] ? (
              <img
                src={renderedPages[pageNum]}
                alt={`${handle.metadata.title} page ${pageNum}`}
                className="block h-auto w-full"
              />
            ) : (
              <div className="flex aspect-[3/4] w-full items-center justify-center bg-stone-100 text-xs text-stone-500">
                Rendering page {pageNum}...
              </div>
            )}
          </div>
        ))}
      </main>
    </div>
  );
};
