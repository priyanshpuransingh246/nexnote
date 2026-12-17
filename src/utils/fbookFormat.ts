export const FBOOK_EXTENSION = '.fbook';
export const FBOOK_MIME_TYPE = 'application/vnd.fbook';

const MAGIC_BYTES = new Uint8Array([0x46, 0x42, 0x4f, 0x4f, 0x4b, 0x31]); // "FBOOK1"
const MASK_KEY = new Uint8Array([0x42, 0x4f, 0x52, 0x41, 0x48, 0x41, 0x45, 0x37]); // "BORAHAE7"
const HEADER_FIXED_SIZE = MAGIC_BYTES.length + 4; // 6 magic + 4 uint32 metaLen

export interface FBookMetadata {
  version: 1;
  id: string;
  title: string;
  subtitle: string;
  author: string;
  theme: string;
  pageCount: number;
  createdAt: string;
}

export interface DecodedFBook {
  metadata: FBookMetadata;
  payload: Uint8Array;
}

export interface FBookValidationResult {
  valid: boolean;
  error?: string;
}

function transformPayload(input: Uint8Array): Uint8Array {
  const output = new Uint8Array(input.length);
  const keyLen = MASK_KEY.length;
  for (let i = 0; i < input.length; i++) {
    output[i] = input[i] ^ MASK_KEY[i % keyLen] ^ ((i * 31) & 0xff);
  }
  return output;
}

export function encodeFBook(
  metadata: Omit<FBookMetadata, 'version'>,
  rawPayload: Uint8Array,
): Uint8Array {
  if (rawPayload.length === 0) {
    throw new Error('Cannot encode an empty book payload into .fbook format.');
  }

  const fullMeta: FBookMetadata = {
    version: 1,
    ...metadata,
  };

  const encoder = new TextEncoder();
  const metaBytes = encoder.encode(JSON.stringify(fullMeta));
  const maskedPayload = transformPayload(rawPayload);

  const totalLength = HEADER_FIXED_SIZE + metaBytes.length + maskedPayload.length;
  const buffer = new Uint8Array(totalLength);
  const view = new DataView(buffer.buffer);

  buffer.set(MAGIC_BYTES, 0);
  view.setUint32(MAGIC_BYTES.length, metaBytes.length, false);
  buffer.set(metaBytes, HEADER_FIXED_SIZE);
  buffer.set(maskedPayload, HEADER_FIXED_SIZE + metaBytes.length);

  return buffer;
}

export function decodeFBook(bytes: Uint8Array): DecodedFBook {
  if (bytes.length < HEADER_FIXED_SIZE + 2) {
    throw new Error('This file is too small to be a valid .fbook package.');
  }

  for (let i = 0; i < MAGIC_BYTES.length; i++) {
    if (bytes[i] !== MAGIC_BYTES[i]) {
      throw new Error('Unrecognized file format. Please select a valid .fbook file.');
    }
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const metaLength = view.getUint32(MAGIC_BYTES.length, false);
  const payloadOffset = HEADER_FIXED_SIZE + metaLength;

  if (metaLength === 0 || payloadOffset >= bytes.length) {
    throw new Error('Corrupted .fbook header metadata.');
  }

  const decoder = new TextDecoder();
  const metaJson = decoder.decode(bytes.subarray(HEADER_FIXED_SIZE, payloadOffset));

  let parsed: Partial<FBookMetadata>;
  try {
    parsed = JSON.parse(metaJson) as Partial<FBookMetadata>;
  } catch {
    throw new Error('Invalid metadata inside .fbook container.');
  }

  if (parsed.version !== 1 || !parsed.title || !parsed.id) {
    throw new Error('Unsupported or incomplete .fbook package version.');
  }

  const maskedPayload = bytes.subarray(payloadOffset);
  const payload = transformPayload(maskedPayload);

  return {
    metadata: {
      version: 1,
      id: String(parsed.id),
      title: String(parsed.title),
      subtitle: String(parsed.subtitle ?? ''),
      author: String(parsed.author ?? 'Unknown Author'),
      theme: String(parsed.theme ?? 'bts'),
      pageCount: Number(parsed.pageCount ?? 0),
      createdAt: String(parsed.createdAt ?? new Date().toISOString()),
    },
    payload,
  };
}

export function validateFBookFile(file: { name: string; size: number }): FBookValidationResult {
  const lower = file.name.trim().toLowerCase();
  if (!lower.endsWith(FBOOK_EXTENSION)) {
    return {
      valid: false,
      error: 'Please select a valid .fbook file.',
    };
  }
  if (file.size === 0) {
    return {
      valid: false,
      error: 'This .fbook file is empty (0 bytes).',
    };
  }
  if (file.size > 60 * 1024 * 1024) {
    return {
      valid: false,
      error: 'This .fbook file is larger than the 60 MB offline limit.',
    };
  }
  return { valid: true };
}

export function buildFBookFilename(title: string): string {
  const safe = title
    .replace(/[^a-zA-Z0-9() _-]+/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `${safe || 'Document'}${FBOOK_EXTENSION}`;
}
