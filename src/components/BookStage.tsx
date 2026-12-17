import React, { useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import HTMLFlipBook from 'react-pageflip';
import type { AppTheme } from '../data/themes';
import {
  canTriggerTurn,
  resolveBookDoubleTapDirection,
  resolveHorizontalSwipe,
  resolveShakeDirection,
  type TurnDirection,
} from '../utils/bookGestures';
import {
  computeDeskCenterOffset,
  type BookDimensions,
  type FlipbookPageItem,
} from '../utils/bookLogic';
import { PassportBackCover, PassportFrontCover } from './PassportCover';
import { PassportInteriorPage } from './PassportPage';

export interface BookStageHandle {
  flipNext: () => void;
  flipPrev: () => void;
  turnToPage: (pageIndex: number) => void;
}

interface PageFlipInstance {
  flipNext: (corner?: 'top' | 'bottom') => void;
  flipPrev: (corner?: 'top' | 'bottom') => void;
  turnToPage: (pageNum: number) => void;
  getCurrentPageIndex: () => number;
  getRender?: () => { getRect?: () => { left: number; height: number; pageWidth: number } };
  getFlipController?: () => { flip?: (point: { x: number; y: number }) => void };
}

interface FlipBookRefShape {
  pageFlip: () => PageFlipInstance | undefined;
}

interface BookStageProps {
  bookKey: string;
  pages: FlipbookPageItem[];
  dimensions: BookDimensions;
  currentPage: number;
  zoom: number;
  nightComfort?: boolean;
  isFullscreen?: boolean;
  storyTitle: string;
  storySubtitle: string;
  authorName: string;
  coverImageUrl: string;
  renderedPages: Record<number, string>;
  appTheme: AppTheme;
  onPageChange: (nextPageIndex: number) => void;
}

export const BookStage = React.forwardRef<BookStageHandle, BookStageProps>(
  (
    {
      bookKey,
      pages,
      dimensions,
      currentPage,
      zoom,
      nightComfort = false,
      isFullscreen = false,
      storyTitle,
      storySubtitle,
      authorName,
      coverImageUrl,
      renderedPages,
      appTheme,
      onPageChange,
    },
    ref,
  ) => {
    const flipBookRef = useRef<FlipBookRefShape | null>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const lastFlipAtRef = useRef<number>(0);
    const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const lastTapRef = useRef<{ time: number; x: number } | null>(null);
    const currentPageRef = useRef<number>(currentPage);
    currentPageRef.current = currentPage;

    const { pageWidth, pageHeight, isSpreadMode } = dimensions;

    const performTurn = useCallback(
      (direction: TurnDirection) => {
        const api = flipBookRef.current?.pageFlip();
        if (!api) return;
        lastFlipAtRef.current = Date.now();
        if (direction === 'next') {
          api.flipNext('bottom');
          return;
        }
        // In StPageFlip portrait mode, rect.left is -pageWidth while flipPrev('bottom') hardcodes x: 10.
        // Passing { x: rect.left + 10, y: rect.height - 4 } triggers the identical 3D curl animation cleanly.
        const rect = api.getRender?.()?.getRect?.();
        const flipController = api.getFlipController?.();
        if (!isSpreadMode && rect && flipController?.flip) {
          flipController.flip({
            x: rect.left + 10,
            y: Math.max(4, rect.height - 4),
          });
        } else {
          api.flipPrev('bottom');
        }
      },
      [isSpreadMode],
    );

    useImperativeHandle(ref, () => ({
      flipNext: () => performTurn('next'),
      flipPrev: () => performTurn('prev'),
      turnToPage: (pageIndex: number) => {
        flipBookRef.current?.pageFlip()?.turnToPage(pageIndex);
      },
    }));

    useEffect(() => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const timer = window.setTimeout(() => {
          flipBookRef.current?.pageFlip()?.turnToPage(1);
        }, 120);
        return () => window.clearTimeout(timer);
      }
    }, [bookKey]);

    // Phone lateral shake / flick gesture via DeviceMotionEvent
    // Right-to-left shake -> next page; Left-to-right shake -> previous page
    useEffect(() => {
      if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;

      let gravityX = 0;
      let gravityY = 0;
      let baselineInitialized = false;

      const handleMotion = (event: DeviceMotionEvent) => {
        const now = Date.now();
        if (!canTriggerTurn(now, lastFlipAtRef.current, 800)) return;

        let ax = event.acceleration?.x ?? null;
        let ay = event.acceleration?.y ?? null;

        if (ax === null && event.accelerationIncludingGravity) {
          const rawX = event.accelerationIncludingGravity.x ?? 0;
          const rawY = event.accelerationIncludingGravity.y ?? 0;
          if (!baselineInitialized) {
            gravityX = rawX;
            gravityY = rawY;
            baselineInitialized = true;
            return;
          }
          gravityX = 0.8 * gravityX + 0.2 * rawX;
          gravityY = 0.8 * gravityY + 0.2 * rawY;
          ax = rawX - gravityX;
          ay = rawY - gravityY;
        }

        const dir = resolveShakeDirection(ax, ay, 11);
        if (dir) {
          performTurn(dir);
        }
      };

      window.addEventListener('devicemotion', handleMotion);
      return () => {
        window.removeEventListener('devicemotion', handleMotion);
      };
    }, [performTurn]);

    // Unified Pointer / Touch handler for finger swipe AND double-tap turns
    const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    }, []);

    const handlePointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const start = pointerStartRef.current;
        pointerStartRef.current = null;
        if (!start) return;

        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const now = Date.now();

        // 1. Finger / pointer horizontal swipe fallback when react-pageflip didn't already turn
        const swipeDir = resolveHorizontalSwipe(dx, dy, 42);
        if (swipeDir) {
          lastTapRef.current = null;
          if (canTriggerTurn(now, lastFlipAtRef.current, 320)) {
            performTurn(swipeDir);
          }
          return;
        }

        // 2. Quick stationary tap -> check for double-tap (works on both touch & mouse)
        if (Math.abs(dx) <= 16 && Math.abs(dy) <= 16) {
          const prevTap = lastTapRef.current;
          if (
            prevTap &&
            now - prevTap.time <= 380 &&
            Math.abs(e.clientX - prevTap.x) <= 48
          ) {
            lastTapRef.current = null;
            if (canTriggerTurn(now, lastFlipAtRef.current, 260)) {
              const rect = stageRef.current?.getBoundingClientRect();
              const dir = resolveBookDoubleTapDirection(
                e.clientX,
                rect?.left ?? 0,
                rect?.width ?? window.innerWidth,
                currentPageRef.current,
              );
              performTurn(dir);
            }
          } else {
            lastTapRef.current = { time: now, x: e.clientX };
          }
        }
      },
      [performTurn],
    );

    const deskOffsetX = computeDeskCenterOffset(
      currentPage,
      pages.length,
      pageWidth,
      isSpreadMode,
    );

    const isClosedFront = currentPage === 0;
    const isClosedBack = currentPage >= pages.length - 1;

    return (
      <div
        ref={stageRef}
        data-testid="book-stage"
        data-current-page={currentPage}
        data-spread-mode={isSpreadMode ? 'spread' : 'single'}
        data-fullscreen={isFullscreen ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className={`relative flex flex-1 touch-pan-y select-none items-center justify-center overflow-hidden ${
          isFullscreen ? 'px-1 py-1' : 'px-4 pb-20 pt-14'
        }`}
      >
        <div
          className={`relative transition-all duration-300 ease-out will-change-transform ${
            nightComfort ? 'brightness-[0.82] contrast-[0.95]' : ''
          }`}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-[14px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width:
                isSpreadMode && !isClosedFront && !isClosedBack
                  ? `${pageWidth * 2 - 4}px`
                  : `${pageWidth - 2}px`,
              height: `${pageHeight - 4}px`,
              boxShadow:
                '0 28px 54px -12px rgba(10, 4, 22, 0.56), 0 10px 22px -6px rgba(10, 4, 22, 0.36)',
            }}
          />

          <div
            className="relative transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{
              transform: `translateX(${deskOffsetX}px)`,
            }}
          >
            <div>
              {React.createElement(
                HTMLFlipBook as unknown as React.ComponentType<Record<string, unknown>>,
                {
                  key: `${bookKey}-${isSpreadMode ? 'spread' : 'single'}-${pageWidth}x${pageHeight}`,
                  ref: flipBookRef,
                  width: pageWidth,
                  height: pageHeight,
                  size: 'fixed',
                  minWidth: pageWidth,
                  maxWidth: pageWidth,
                  minHeight: pageHeight,
                  maxHeight: pageHeight,
                  drawShadow: true,
                  flippingTime: 560,
                  usePortrait: !isSpreadMode,
                  startZIndex: 0,
                  autoSize: false,
                  maxShadowOpacity: 0.38,
                  showCover: true,
                  mobileScrollSupport: true,
                  clickEventForward: true,
                  useMouseEvents: true,
                  swipeDistance: 24,
                  showPageCorners: true,
                  disableFlipByClick: currentPage > 0,
                  startPage: Math.min(currentPage, pages.length - 1),
                  className: 'story-passport-flipbook',
                  onFlip: (e: { data: number }) => {
                    const now = Date.now();
                    if (now - lastFlipAtRef.current > 600) {
                      lastFlipAtRef.current = now;
                    }
                    onPageChange(e.data);
                  },
                },
                pages.map((item, idx) => {
                  if (item.type === 'front-cover') {
                    return (
                      <PassportFrontCover
                        key={item.id}
                        title={storyTitle}
                        author={authorName}
                        coverImageUrl={coverImageUrl}
                        theme={appTheme.cover}
                        onOpenHintClick={() => performTurn('next')}
                      />
                    );
                  }
                  if (item.type === 'back-cover') {
                    return (
                      <PassportBackCover
                        key={item.id}
                        title={storyTitle}
                        subtitle={storySubtitle}
                        author={authorName}
                        theme={appTheme.cover}
                      />
                    );
                  }

                  const pdfPageNum =
                    item.type === 'content' && item.content.kind === 'pdf'
                      ? item.content.pageNumber
                      : undefined;

                  return (
                    <PassportInteriorPage
                      key={item.id}
                      item={item}
                      bookPageIndex={idx}
                      storyTitle={storyTitle}
                      storySubtitle={storySubtitle}
                      authorName={authorName}
                      renderedImageUrl={pdfPageNum ? renderedPages[pdfPageNum] : undefined}
                      appTheme={appTheme}
                    />
                  );
                }),
              )}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

BookStage.displayName = 'BookStage';
