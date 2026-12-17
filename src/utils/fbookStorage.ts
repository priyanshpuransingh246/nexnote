import type { FBookMetadata } from './fbookFormat';

const DB_NAME = 'noteverse_offline_library_v2';
const STORE_NAME = 'documents';
const DB_VERSION = 1;

export type LibraryFileKind = 'fbook' | 'pdf';

export interface StoredDocumentRecord {
  id: string;
  fileKind: LibraryFileKind;
  fileName: string;
  metadata: FBookMetadata;
  rawBytes: ArrayBuffer;
  addedAt: number;
}

function openLibraryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Offline library storage is unavailable in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open offline library.'));
  });
}

export async function listStoredDocuments(): Promise<StoredDocumentRecord[]> {
  try {
    const db = await openLibraryDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredDocumentRecord[]) ?? [];
        items.sort((a, b) => b.addedAt - a.addedAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error('Could not read offline library.'));
    });
  } catch {
    return [];
  }
}

export async function saveStoredDocument(
  fileKind: LibraryFileKind,
  fileName: string,
  metadata: FBookMetadata,
  bytes: Uint8Array,
): Promise<StoredDocumentRecord> {
  const db = await openLibraryDb();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  const record: StoredDocumentRecord = {
    id: metadata.id,
    fileKind,
    fileName,
    metadata,
    rawBytes: copy.buffer,
    addedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save document offline.'));
  });

  return record;
}

export async function deleteStoredDocument(id: string): Promise<void> {
  const db = await openLibraryDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not delete document from library.'));
  });
}
