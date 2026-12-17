import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Maximize2,
  Minimize2,
  Moon,
  Share2,
  Sun,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MAX_ZOOM, MIN_ZOOM } from '../utils/bookLogic';

interface FloatingToolbarProps {
  pageLabel: string;
  progressPercent: number;
  canGoPrev: boolean;
  canGoNext: boolean;
  zoom: number;
  soundEnabled: boolean;
  nightComfort: boolean;
  isFullscreen: boolean;
  canSwitchToPdf: boolean;
  onPrev: () => void;
  onNext: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onToggleSound: () => void;
  onToggleNightComfort: () => void;
  onExportFBook: () => void;
  onSwitchToPdf?: () => void;
  onToggleFullscreen: () => void;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  pageLabel,
  progressPercent,
  canGoPrev,
  canGoNext,
  zoom,
  soundEnabled,
  nightComfort,
  isFullscreen,
  canSwitchToPdf,
  onPrev,
  onNext,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onToggleSound,
  onToggleNightComfort,
  onExportFBook,
  onSwitchToPdf,
  onToggleFullscreen,
}) => {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <nav
      aria-label="Book reader controls"
      className="fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-0.5 overflow-hidden rounded-2xl border border-white/18 bg-[#181222]/92 px-2 py-1.5 text-[#F6F1E7] shadow-[0_16px_38px_-6px_rgba(6,2,14,0.62)] backdrop-blur-md sm:bottom-6 sm:gap-1 sm:px-3"
    >
      {/* Reading Progress Hairline */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/8">
        <div
          className="h-full bg-gradient-to-r from-[#C89F4B] to-[#F3DC9E] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Page Navigation */}
      <div className="flex items-center gap-0">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canGoPrev}
          aria-label="Previous page"
          title="Previous page (Left Arrow)"
          className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#F6F1E7] transition-colors hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span
          aria-live="polite"
          data-testid="page-counter"
          className="max-w-[124px] select-none truncate px-1 text-center font-mono text-[10.5px] font-medium tracking-tight text-[#EDE5D6] tabular-nums whitespace-nowrap sm:max-w-none sm:min-w-[132px] sm:px-2 sm:text-xs"
        >
          {pageLabel}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={!canGoNext}
          aria-label="Next page"
          title="Next page (Right Arrow)"
          className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#F6F1E7] transition-colors hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <span aria-hidden="true" className="mx-0.5 hidden h-5 w-[1px] shrink-0 bg-white/14 sm:block" />

      {/* Desktop Zoom */}
      <div className="hidden items-center gap-0.5 sm:flex">
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#EDE5D6] transition-colors hover:bg-white/12 disabled:opacity-35"
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onZoomReset}
          aria-label={`Zoom level ${zoomPercent} percent, click to reset`}
          className="inline-flex h-8 min-w-[44px] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] text-[#DED4C2] tabular-nums transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
        >
          {zoomPercent}%
        </button>

        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#EDE5D6] transition-colors hover:bg-white/12 disabled:opacity-35"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      </div>

      {/* Compact mobile zoom */}
      <div className="flex items-center gap-0 sm:hidden">
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#EDE5D6] transition-colors hover:bg-white/12 disabled:opacity-35"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-lg text-[#EDE5D6] transition-colors hover:bg-white/12 disabled:opacity-35"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
      </div>

      <span aria-hidden="true" className="mx-0.5 hidden h-5 w-[1px] shrink-0 bg-white/14 sm:block" />

      {/* Comfort, Sound, PDF Switch, Share .fbook & Fullscreen */}
      <div className="flex items-center gap-0 sm:gap-0.5">
        <button
          type="button"
          onClick={onToggleNightComfort}
          aria-pressed={nightComfort}
          aria-label={nightComfort ? 'Disable night reading dim' : 'Enable night reading dim'}
          title={nightComfort ? 'Night dim on' : 'Night reading dim'}
          className={`inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-9 sm:w-9 ${
            nightComfort ? 'bg-white/16 text-[#F4DC96]' : 'text-[#EDE5D6] hover:bg-white/12'
          }`}
        >
          {nightComfort ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute page flip sound' : 'Enable page flip sound'}
          title={soundEnabled ? 'Paper sound on' : 'Paper sound off'}
          className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#EDE5D6] transition-colors hover:bg-white/12 sm:h-9 sm:w-9"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-55" />}
        </button>

        {canSwitchToPdf && onSwitchToPdf && (
          <button
            type="button"
            onClick={onSwitchToPdf}
            aria-label="Switch to normal PDF view"
            title="Read as normal PDF"
            className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#EDE5D6] transition-colors hover:bg-white/12 sm:h-9 sm:w-9"
          >
            <FileText className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onExportFBook}
          aria-label="Send or save as .fbook"
          title="Save or send .fbook"
          className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#EAD08B] transition-colors hover:bg-white/12 sm:h-9 sm:w-9"
        >
          <Share2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          data-testid="fbook-fullscreen-btn"
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Read in fullscreen'}
          title={isFullscreen ? 'Exit fullscreen' : 'Read in fullscreen'}
          className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-xl text-[#EDE5D6] transition-colors hover:bg-white/12 sm:h-9 sm:w-9"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </nav>
  );
};
