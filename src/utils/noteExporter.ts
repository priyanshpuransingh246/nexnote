import { jsPDF } from 'jspdf';
import { exportFileNative } from './androidBridge';
import { buildFBookFilename, encodeFBook, FBOOK_MIME_TYPE } from './fbookFormat';
import { formatNoteDate, NOTE_TAG_LABELS, type NoteItem } from './notesStorage';

export type NoteExportFormat = 'pdf' | 'doc' | 'fbook' | 'txt';

export function sanitizeBaseFilename(title: string): string {
  const cleaned = title
    .replace(/[^a-zA-Z0-9() _-]+/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned || 'Note';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a real, multi-page A4 PDF binary directly offline in the browser/APK.
 */
export function generateNotePdfBytes(note: NoteItem): Uint8Array {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const maxWidth = pageWidth - marginX * 2;
  let cursorY = 68;

  // Title
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(34, 24, 48);
  const titleLines = doc.splitTextToSize(note.title || 'Untitled Note', maxWidth) as string[];
  for (const line of titleLines) {
    doc.text(line, marginX, cursorY);
    cursorY += 28;
  }

  // Metadata line
  cursorY += 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(105, 95, 118);
  const tagLabel = NOTE_TAG_LABELS[note.tag] ?? note.tag;
  const dateLabel = formatNoteDate(note.date);
  doc.text(`${tagLabel}${dateLabel ? `  •  ${dateLabel}` : ''}`, marginX, cursorY);

  cursorY += 14;
  doc.setDrawColor(195, 185, 210);
  doc.setLineWidth(0.75);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 26;

  // Body content across pages
  doc.setFont('times', 'normal');
  doc.setFontSize(12.5);
  doc.setTextColor(38, 32, 46);
  const lineHeight = 19;

  const paragraphs = (note.content || '').split(/\r?\n/);
  for (const paragraph of paragraphs) {
    const wrapped = paragraph.trim().length > 0
      ? (doc.splitTextToSize(paragraph, maxWidth) as string[])
      : [''];
    for (const line of wrapped) {
      if (cursorY > pageHeight - 60) {
        doc.addPage();
        cursorY = 60;
      }
      if (line) {
        doc.text(line, marginX, cursorY);
      }
      cursorY += lineHeight;
    }
    cursorY += 4;
  }

  const buffer = doc.output('arraybuffer');
  return new Uint8Array(buffer);
}

/**
 * Generates an .fbook 3D E-Book binary package from a Note.
 */
export function generateNoteFBookBytes(note: NoteItem, themeId: string): Uint8Array {
  const pdfBytes = generateNotePdfBytes(note);
  return encodeFBook(
    {
      id: `note-fbook-${note.id}-${Date.now()}`,
      title: note.title || 'Untitled Note',
      subtitle: `${NOTE_TAG_LABELS[note.tag] ?? 'Note'} · ${formatNoteDate(note.date)}`,
      author: 'Nexnote',
      theme: themeId,
      pageCount: 1,
      createdAt: note.date || new Date().toISOString(),
    },
    pdfBytes,
  );
}

/**
 * Generates a Word / Google Docs compatible .doc document from a Note.
 */
export function generateNoteDocString(note: NoteItem): string {
  const safeTitle = escapeHtml(note.title || 'Untitled Note');
  const safeMeta = escapeHtml(`${NOTE_TAG_LABELS[note.tag]} · ${formatNoteDate(note.date)}`);
  const paragraphsHtml = (note.content || '')
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p><br/></p>'))
    .join('\n');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${safeTitle}</title>
<style>
  body { font-family: Georgia, serif; color: #1f1b24; line-height: 1.65; margin: 40px; }
  h1 { font-size: 22pt; margin-bottom: 6px; color: #2a183b; }
  .meta { font-family: Arial, sans-serif; font-size: 10pt; color: #6b5e7a; margin-bottom: 20px; border-bottom: 1px solid #d8d0e2; padding-bottom: 10px; }
  p { font-size: 12pt; margin: 0 0 10px 0; }
</style>
</head>
<body>
  <h1>${safeTitle}</h1>
  <div class="meta">${safeMeta}</div>
  ${paragraphsHtml}
</body>
</html>`;
}

export function generateNoteTextString(note: NoteItem): string {
  const header = `${note.title || 'Untitled Note'}\n${NOTE_TAG_LABELS[note.tag]} · ${formatNoteDate(note.date)}\n${'─'.repeat(32)}\n\n`;
  return header + (note.content || '');
}

export function buildExportArtifact(
  note: NoteItem,
  format: NoteExportFormat,
  themeId: string,
): { bytes: Uint8Array; filename: string; mimeType: string } {
  const base = sanitizeBaseFilename(note.title);
  if (format === 'pdf') {
    return {
      bytes: generateNotePdfBytes(note),
      filename: `${base}.pdf`,
      mimeType: 'application/pdf',
    };
  }
  if (format === 'fbook') {
    return {
      bytes: generateNoteFBookBytes(note, themeId),
      filename: buildFBookFilename(note.title),
      mimeType: FBOOK_MIME_TYPE,
    };
  }
  if (format === 'doc') {
    const html = generateNoteDocString(note);
    return {
      bytes: new TextEncoder().encode(html),
      filename: `${base}.doc`,
      mimeType: 'application/msword',
    };
  }
  return {
    bytes: new TextEncoder().encode(generateNoteTextString(note)),
    filename: `${base}.txt`,
    mimeType: 'text/plain;charset=utf-8',
  };
}

/**
 * Triggers native Android Downloads + FileProvider Share inside APK, Web Share on mobile web, or download fallback.
 */
export async function shareOrDownloadBytes(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  shareTitle: string,
): Promise<'native-saved' | 'shared' | 'downloaded'> {
  const nativeResult = exportFileNative(bytes, filename, mimeType, shareTitle);
  if (nativeResult === 'saved_and_shared') {
    return 'native-saved';
  }
  if (nativeResult === 'shared') {
    return 'shared';
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  if (
    isTouchDevice &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File === 'function'
  ) {
    try {
      const file = new File([blob], filename, { type: mimeType });
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          title: shareTitle,
          files: [file],
        });
        return 'shared';
      }
    } catch {
      // Fall back to direct download when share sheet is dismissed or restricted
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  return 'downloaded';
}
