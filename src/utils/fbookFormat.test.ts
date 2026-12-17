import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFBookFilename,
  decodeFBook,
  encodeFBook,
  validateFBookFile,
} from './fbookFormat.ts';

test('encodeFBook and decodeFBook round-trip metadata and binary payload cleanly', () => {
  const rawBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x99]);
  const encoded = encodeFBook(
    {
      id: 'friends-anamika',
      title: 'FRI(END)S',
      subtitle: 'The Story of Us',
      author: 'Anamika Singh',
      theme: 'borahae',
      pageCount: 70,
      createdAt: '2026-12-15T00:00:00.000Z',
    },
    rawBytes,
  );

  // Confirm encoded bytes start with FBOOK1 magic header, NOT %PDF
  assert.equal(new TextDecoder().decode(encoded.subarray(0, 6)), 'FBOOK1');

  const decoded = decodeFBook(encoded);
  assert.equal(decoded.metadata.id, 'friends-anamika');
  assert.equal(decoded.metadata.title, 'FRI(END)S');
  assert.equal(decoded.metadata.author, 'Anamika Singh');
  assert.equal(decoded.metadata.pageCount, 70);
  assert.deepEqual(Array.from(decoded.payload), Array.from(rawBytes));
});

test('decodeFBook rejects raw PDF or corrupted bytes', () => {
  const fakePdf = new TextEncoder().encode('%PDF-1.7 fake document bytes here');
  assert.throws(() => decodeFBook(fakePdf), /Unrecognized file format/);
  assert.throws(() => decodeFBook(new Uint8Array([1, 2, 3])), /too small/);
});

test('validateFBookFile enforces .fbook extension and non-empty size', () => {
  assert.equal(validateFBookFile({ name: 'FRI(END)S.fbook', size: 680000 }).valid, true);
  assert.equal(validateFBookFile({ name: 'story.pdf', size: 680000 }).valid, false);
  assert.equal(validateFBookFile({ name: 'empty.fbook', size: 0 }).valid, false);
});

test('buildFBookFilename generates clean portable .fbook filename', () => {
  assert.equal(buildFBookFilename('FRI(END)S'), 'FRI(END)S.fbook');
  assert.equal(buildFBookFilename('The Story of Us!'), 'The_Story_of_Us.fbook');
});
