import React from 'react';
import type { AppTheme } from '../data/themes';
import type { FlipbookPageItem } from '../utils/bookLogic';

interface PassportInteriorPageProps {
  item: FlipbookPageItem;
  bookPageIndex: number;
  storyTitle: string;
  storySubtitle: string;
  authorName: string;
  renderedImageUrl?: string;
  appTheme: AppTheme;
}

/**
 * Theme-adaptive interior e-book pages with fine archival paper grain,
 * filigree corner borders, realistic spine crease shadows, and page numbers.
 */
export const PassportInteriorPage = React.forwardRef<HTMLDivElement, PassportInteriorPageProps>(
  (
    { item, bookPageIndex, storyTitle, storySubtitle, authorName, renderedImageUrl, appTheme },
    ref,
  ) => {
    const isLeftPage = bookPageIndex % 2 === 1;
    const isEndpaper = item.type === 'inside-front' || item.type === 'inside-back';
    const isPdfPage = item.type === 'content' && item.content.kind === 'pdf';

    return (
      <div
        ref={ref}
        data-density="soft"
        data-testid={`passport-page-${bookPageIndex}`}
        className="h-full w-full select-none"
      >
        <div
          className="relative h-full w-full overflow-hidden"
          style={{
            background: appTheme.paperBgCss,
            color: appTheme.paperInkHex,
            boxShadow: isLeftPage
              ? 'inset 1px 0 0 rgba(255,255,255,0.75), inset 0 1px 0 rgba(255,255,255,0.6)'
              : 'inset -1px 0 0 rgba(255,255,255,0.75), inset 0 1px 0 rgba(255,255,255,0.6)',
          }}
        >
          {/* Fine archival cotton paper texture */}
          <div className="paper-grain pointer-events-none absolute inset-0 z-10 opacity-85" />

          {/* Subtle guilloché pattern on endpapers */}
          {isEndpaper && (
            <div className="endpaper-pattern pointer-events-none absolute inset-0 opacity-85" />
          )}

          {/* Subtle filigree inner page border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[10px] z-10 rounded-[3px] border"
            style={{
              borderColor: isEndpaper ? 'rgba(130, 105, 70, 0.28)' : 'rgba(130, 105, 70, 0.2)',
            }}
          >
            <svg
              viewBox="0 0 16 16"
              className="absolute -left-[5px] -top-[5px] h-2.5 w-2.5"
              style={{ color: appTheme.cover.foilPrimary }}
              fill="currentColor"
            >
              <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" />
            </svg>
            <svg
              viewBox="0 0 16 16"
              className="absolute -right-[5px] -top-[5px] h-2.5 w-2.5"
              style={{ color: appTheme.cover.foilPrimary }}
              fill="currentColor"
            >
              <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" />
            </svg>
            <svg
              viewBox="0 0 16 16"
              className="absolute -bottom-[5px] -left-[5px] h-2.5 w-2.5"
              style={{ color: appTheme.cover.foilPrimary }}
              fill="currentColor"
            >
              <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" />
            </svg>
            <svg
              viewBox="0 0 16 16"
              className="absolute -bottom-[5px] -right-[5px] h-2.5 w-2.5"
              style={{ color: appTheme.cover.foilPrimary }}
              fill="currentColor"
            >
              <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" />
            </svg>
          </div>

          {/* Main Page Body */}
          <div className="relative flex h-full w-full flex-col">
            {isEndpaper && (
              <div className="flex h-full w-full items-center justify-center">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 64 64"
                  className="h-10 w-10 opacity-35"
                  fill="none"
                >
                  <path
                    d="M32 14L35.2 28.8L50 32L35.2 35.2L32 50L28.8 35.2L14 32L28.8 28.8L32 14Z"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                </svg>
              </div>
            )}

            {item.type === 'stamps-colophon' && (
              <div className="flex h-full flex-col items-center justify-center px-8 py-10 text-center">
                <div className="flex flex-col items-center gap-3">
                  <span aria-hidden="true" className="text-sm opacity-75">
                    ✦
                  </span>
                  <p className="font-serif text-xl font-semibold tracking-wider">{storyTitle}</p>
                  {storySubtitle && (
                    <p className="font-serif text-sm italic opacity-75">{storySubtitle}</p>
                  )}
                  <div className="my-1 h-[1px] w-12 bg-current opacity-30" />
                  <p className="font-serif text-sm opacity-80">{authorName}</p>
                </div>
              </div>
            )}

            {isPdfPage && item.type === 'content' && item.content.kind === 'pdf' && (
              <div className="flex h-full w-full flex-col px-3.5 pb-7 pt-3.5 sm:px-4 sm:pb-8 sm:pt-4">
                <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
                  {renderedImageUrl ? (
                    <img
                      src={renderedImageUrl}
                      alt={`${storyTitle} — Page ${item.displayNumber}`}
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6">
                      <div className="h-2.5 w-2/3 animate-pulse rounded bg-current/15" />
                      <div className="h-2 w-4/5 animate-pulse rounded bg-current/10" />
                      <div className="h-2 w-3/4 animate-pulse rounded bg-current/10" />
                      <div className="h-2 w-5/6 animate-pulse rounded bg-current/10" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Crisp Small Page Number Footer */}
          {item.type === 'content' && (
            <div
              className={`pointer-events-none absolute inset-x-6 bottom-2.5 z-20 flex items-center ${
                isLeftPage ? 'justify-start' : 'justify-end'
              }`}
            >
              <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.12em] opacity-70 tabular-nums">
                <span aria-hidden="true" className="text-[8px]">
                  ✦
                </span>
                {String(item.displayNumber).padStart(2, '0')}
              </span>
            </div>
          )}

          {/* Realistic Spine Crease Shadow */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 z-20 w-10 sm:w-12 ${
              isLeftPage
                ? 'right-0 spine-shadow-left border-r border-black/15'
                : 'left-0 spine-shadow-right border-l border-black/12'
            }`}
          />
        </div>
      </div>
    );
  },
);

PassportInteriorPage.displayName = 'PassportInteriorPage';
