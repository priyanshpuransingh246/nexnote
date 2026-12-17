import React from 'react';
import type { CoverTheme } from '../utils/bookLogic';

interface PassportFrontCoverProps {
  title: string;
  author: string;
  coverImageUrl: string;
  theme: CoverTheme;
  onOpenHintClick?: () => void;
}

/**
 * Hardcover front of the published e-book displaying the real illustrated cover artwork
 * with a realistic pressed spine hinge, studio lighting sheen, stacked page edges,
 * and a subtle Open affordance — with zero extra placeholder text.
 */
export const PassportFrontCover = React.forwardRef<HTMLDivElement, PassportFrontCoverProps>(
  ({ title, author, coverImageUrl, theme, onOpenHintClick }, ref) => {
    const stopFlipPropagation = (
      e: React.SyntheticEvent | React.MouseEvent | React.PointerEvent | React.TouchEvent,
    ) => {
      e.stopPropagation();
    };

    return (
      <div
        ref={ref}
        data-density="hard"
        data-testid="passport-front-cover"
        className="h-full w-full select-none"
      >
        <div
          className="relative h-full w-full overflow-hidden rounded-r-[14px] rounded-l-[3px]"
          style={{
            background: `linear-gradient(142deg, ${theme.surfaceHighlight} 0%, ${theme.surface} 48%, ${theme.surfaceDeep} 100%)`,
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.18), inset -3px 0 6px rgba(0,0,0,0.32), 2px 0 0 #ebe4f4, 4px 0 0 #d5c8e6, 5px 0 0 #f2ecfa',
          }}
        >
          {/* Full-bleed illustrated book cover from Page 1 of the embedded PDF */}
          {coverImageUrl ? (
            <img
              src={coverImageUrl}
              alt={`${title} by ${author}`}
              draggable={false}
              className="h-full w-full scale-[1.12] object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
              <span className="font-serif text-3xl font-semibold tracking-wide text-[#f0d693]">
                {title}
              </span>
              <span className="mt-2 font-serif text-base italic text-[#edd59a]/80">{author}</span>
            </div>
          )}

          {/* Subtle directional studio sheen across top-left corner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 60% at 18% 12%, rgba(255, 252, 245, 0.16) 0%, rgba(255, 252, 245, 0) 65%)',
            }}
          />

          {/* Pressed hardcover spine hinge groove on left edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[18px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,8,28,0.52) 0%, rgba(255,255,255,0.16) 34%, rgba(0,0,0,0.36) 56%, rgba(255,255,255,0.12) 74%, transparent 100%)',
            }}
          />

          {/* Subtle interactive Open button on bottom-right corner */}
          {onOpenHintClick && (
            <button
              type="button"
              aria-label={`Open ${title}`}
              onMouseDown={stopFlipPropagation}
              onPointerDown={stopFlipPropagation}
              onClick={(e) => {
                e.stopPropagation();
                onOpenHintClick();
              }}
              className="absolute bottom-3.5 right-3.5 z-20 rounded-lg border border-[#f5e3b0]/40 bg-[#1B0E30]/75 px-2.5 py-1 font-sans text-[11px] font-medium tracking-wide text-[#F7E7BD] shadow-md backdrop-blur-sm transition-colors hover:bg-[#2C164C]/90 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfbd72]"
            >
              Open →
            </button>
          )}
        </div>
      </div>
    );
  },
);

PassportFrontCover.displayName = 'PassportFrontCover';

interface PassportBackCoverProps {
  title: string;
  subtitle: string;
  author: string;
  theme: CoverTheme;
}

/**
 * Clean Borahae deep-violet hardcover back for the published book.
 */
export const PassportBackCover = React.forwardRef<HTMLDivElement, PassportBackCoverProps>(
  ({ title, subtitle, author, theme }, ref) => {
    return (
      <div
        ref={ref}
        data-density="hard"
        data-testid="passport-back-cover"
        className="h-full w-full select-none"
      >
        <div
          className="relative h-full w-full overflow-hidden rounded-l-[14px] rounded-r-[3px]"
          style={{
            background: `linear-gradient(220deg, ${theme.surfaceHighlight} 0%, ${theme.surface} 48%, ${theme.surfaceDeep} 100%)`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), inset 3px 0 6px rgba(0,0,0,0.32)',
          }}
        >
          <div className="leather-grain pointer-events-none absolute inset-0 opacity-95" />

          {/* Pressed spine groove along the right edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-[18px]"
            style={{
              background: `linear-gradient(270deg, ${theme.spineGroove} 0%, rgba(255,255,255,0.1) 36%, rgba(0,0,0,0.48) 56%, rgba(255,255,255,0.06) 74%, transparent 100%)`,
            }}
          />

          {/* Debossed inner border */}
          <div className="pointer-events-none absolute inset-y-[18px] left-[18px] right-[28px] rounded-[7px] border border-[#e3c379]/34">
            <div className="absolute inset-[4px] rounded-[4px] border border-[#e3c379]/18" />
          </div>

          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-4 px-10 py-12 pr-12 text-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 64 64"
              className="h-12 w-12 text-[#e3c379]/75"
              fill="none"
            >
              <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="1.15" />
              <path
                d="M32 16L34.8 29.2L48 32L34.8 34.8L32 48L29.2 34.8L16 32L29.2 29.2L32 16Z"
                stroke="currentColor"
                strokeWidth="1.15"
              />
            </svg>

            <div>
              <p className="font-serif text-2xl font-semibold tracking-wider text-[#f0d693]">
                {title}
              </p>
              <p className="mt-1 font-serif text-sm italic text-[#edd59a]/80">{subtitle}</p>
            </div>

            <div className="mt-2 h-[1px] w-14 bg-[#e3c379]/40" />

            <p className="font-serif text-base tracking-wide text-[#ecd394]/90">{author}</p>
          </div>
        </div>
      </div>
    );
  },
);

PassportBackCover.displayName = 'PassportBackCover';
