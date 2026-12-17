import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeFBook } from './fbookFormat';
import { buildExportArtifact, shareOrDownloadBytes } from './noteExporter';
import type { NoteItem } from './notesStorage';

const SAMPLE_NOTE: NoteItem = {
  id: 'n-1',
  title: 'My Quiet Idea',
  content: 'First line of thought.\nSecond line with memories.',
  tag: 'ideas',
  date: '2026-12-16T10:00:00.000Z',
};

test('buildExportArtifact converts note into valid PDF, Word DOC, FBOOK, and TXT', () => {
  const pdf = buildExportArtifact(SAMPLE_NOTE, 'pdf', 'bts');
  assert.equal(pdf.filename, 'My_Quiet_Idea.pdf');
  const pdfHeader = new TextDecoder().decode(pdf.bytes.subarray(0, 5));
  assert.equal(pdfHeader, '%PDF-');

  const fbook = buildExportArtifact(SAMPLE_NOTE, 'fbook', 'harry-potter');
  assert.equal(fbook.filename, 'My_Quiet_Idea.fbook');
  const decoded = decodeFBook(fbook.bytes);
  assert.equal(decoded.metadata.title, 'My Quiet Idea');
  assert.equal(decoded.metadata.theme, 'harry-potter');
  assert.equal(new TextDecoder().decode(decoded.payload.subarray(0, 5)), '%PDF-');

  const doc = buildExportArtifact(SAMPLE_NOTE, 'doc', 'shayar');
  assert.equal(doc.filename, 'My_Quiet_Idea.doc');
  const docHtml = new TextDecoder().decode(doc.bytes);
  assert.ok(docHtml.includes('My Quiet Idea'));
  assert.ok(docHtml.includes('First line of thought.'));

  const txt = buildExportArtifact(SAMPLE_NOTE, 'txt', 'anime');
  assert.equal(txt.filename, 'My_Quiet_Idea.txt');
});

test('shareOrDownloadBytes uses native Android export bridge for PDF, DOC, and FBOOK inside APK', async () => {
  const g = globalThis as unknown as { window?: { SmartNotesAndroid?: Record<string, unknown> } };
  const prevWindow = g.window;
  const exported: Array<{ filename: string; mime: string }> = [];
  g.window = {
    SmartNotesAndroid: {
      exportFileBase64: (filename: string, mime: string) => {
        exported.push({ filename, mime });
        return 'saved_and_shared';
      },
    },
  };
  try {
    for (const fmt of ['pdf', 'doc', 'fbook'] as const) {
      const artifact = buildExportArtifact(SAMPLE_NOTE, fmt, 'bts');
      const status = await shareOrDownloadBytes(
        artifact.bytes,
        artifact.filename,
        artifact.mimeType,
        SAMPLE_NOTE.title,
      );
      assert.equal(status, 'native-saved');
    }
    assert.deepEqual(
      exported.map((e) => e.filename),
      ['My_Quiet_Idea.pdf', 'My_Quiet_Idea.doc', 'My_Quiet_Idea.fbook'],
    );
  } finally {
    g.window = prevWindow;
  }
});
