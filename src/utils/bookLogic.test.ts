import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COVER_THEMES,
  DEFAULT_COVER_THEME,
  buildBookPages,
  clampZoom,
  computeBookDimensions,
  computeDeskCenterOffset,
  deriveTitleFromFilename,
  formatPageLabel,
  validatePdfFile,
  type PdfContentPage,
} from './bookLogic';

test('default cover theme is borahae and all themes define valid surfaces', () => {
  assert.equal(DEFAULT_COVER_THEME, 'borahae');
  assert.ok(COVER_THEMES.borahae.surface.startsWith('#'));
  assert.equal(Object.keys(COVER_THEMES).length, 5);
});

function makeDummyPdfPages(count: number): PdfContentPage[] {
  return Array.from({ length: count }, (_, idx) => ({
    kind: 'pdf',
    id: `pdf-${idx + 1}`,
    pageNumber: idx + 1,
    imageUrl: `data:image/png;base64,page${idx + 1}`,
    width: 600,
    height: 800,
  }));
}

test('buildBookPages always produces an even total page count with proper covers', () => {
  for (const count of [1, 2, 3, 4, 5, 6, 11, 24]) {
    const pages = buildBookPages(makeDummyPdfPages(count));
    assert.equal(pages.length % 2, 0, `Total pages should be even for ${count} PDF pages`);
    assert.equal(pages[0].type, 'front-cover');
    assert.equal(pages[1].type, 'inside-front');
    assert.equal(pages[pages.length - 2].type, 'inside-back');
    assert.equal(pages[pages.length - 1].type, 'back-cover');
  }
});

test('computeBookDimensions uses spread mode on desktop and portrait mode on mobile', () => {
  const desktop = computeBookDimensions(1440, 900, 0.72);
  assert.equal(desktop.isSpreadMode, true);
  assert.ok(desktop.pageWidth * 2 < 1440, 'Two-page spread must fit comfortably in desktop viewport');
  assert.ok(desktop.pageHeight < 900 - 150, 'Page height leaves vertical room for floating toolbar');

  const mobile = computeBookDimensions(390, 844, 0.72);
  assert.equal(mobile.isSpreadMode, false);
  assert.ok(mobile.pageWidth <= 354, 'Single page fits inside mobile viewport with margins');
  assert.ok(mobile.pageHeight <= 620, 'Single page fits vertically on mobile');

  const desktopFullscreen = computeBookDimensions(1440, 900, 0.72, true);
  assert.ok(desktopFullscreen.pageHeight > desktop.pageHeight, 'Fullscreen expands height on desktop');
  assert.ok(desktopFullscreen.pageWidth * 2 <= 1440 - 24, 'Fullscreen spread stays within viewport');

  const mobileFullscreen = computeBookDimensions(390, 844, 0.72, true);
  assert.ok(mobileFullscreen.pageWidth > mobile.pageWidth, 'Fullscreen expands width on mobile');
  assert.ok(mobileFullscreen.pageWidth <= 382, 'Fullscreen single page stays within mobile viewport');
});

test('computeDeskCenterOffset centers closed front and back covers on desktop only', () => {
  assert.equal(computeDeskCenterOffset(0, 10, 420, true), -210);
  assert.equal(computeDeskCenterOffset(1, 10, 420, true), 0);
  assert.equal(computeDeskCenterOffset(4, 10, 420, true), 0);
  assert.equal(computeDeskCenterOffset(9, 10, 420, true), 210);
  assert.equal(computeDeskCenterOffset(0, 10, 340, false), 0);
});

test('formatPageLabel handles covers, desktop spreads, and mobile single pages', () => {
  assert.equal(formatPageLabel(0, 10, true), 'Cover · 10 pages');
  assert.equal(formatPageLabel(1, 10, true), 'Pages 1–2 of 8');
  assert.equal(formatPageLabel(2, 10, true), 'Pages 1–2 of 8');
  assert.equal(formatPageLabel(3, 10, true), 'Pages 3–4 of 8');
  assert.equal(formatPageLabel(9, 10, true), 'Back Cover · 10 pages');

  assert.equal(formatPageLabel(1, 10, false), 'Page 1 of 8');
  assert.equal(formatPageLabel(4, 10, false), 'Page 4 of 8');
});

test('clampZoom bounds values cleanly', () => {
  assert.equal(clampZoom(0.2), 0.75);
  assert.equal(clampZoom(1.0), 1.0);
  assert.equal(clampZoom(1.15), 1.15);
  assert.equal(clampZoom(3.5), 1.65);
});

test('validatePdfFile accepts valid PDFs and rejects invalid types or empty files', () => {
  assert.equal(validatePdfFile({ name: 'story.pdf', type: 'application/pdf', size: 12000 }).valid, true);
  assert.equal(validatePdfFile({ name: 'STORY.PDF', type: '', size: 4000 }).valid, true);
  assert.equal(validatePdfFile({ name: 'notes.txt', type: 'text/plain', size: 1200 }).valid, false);
  assert.equal(validatePdfFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).valid, false);
});

test('deriveTitleFromFilename cleans slugs and preserves readable casing', () => {
  assert.equal(deriveTitleFromFilename('autumn_in_kyoto-2026.pdf'), 'Autumn In Kyoto 2026');
  assert.equal(deriveTitleFromFilename('My Travel Monograph.pdf'), 'My Travel Monograph');
  assert.equal(deriveTitleFromFilename('.pdf'), 'Untitled Story');
});
