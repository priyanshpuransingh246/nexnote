export type NoteTag = 'work' | 'personal' | 'ideas' | 'reminders';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  tag: NoteTag;
  date: string; // ISO string (matches ami-s-project schema)
  updatedAt?: string;
  reminderAt?: string;
  reminderTriggered?: boolean;
}

export const NOTE_TAG_LABELS: Record<NoteTag, string> = {
  work: 'Work',
  personal: 'Personal',
  ideas: 'Ideas',
  reminders: 'Reminders',
};

const STORAGE_KEY = 'notes';

function normalizeTag(raw: unknown): NoteTag {
  if (raw === 'work' || raw === 'personal' || raw === 'ideas' || raw === 'reminders') {
    return raw;
  }
  return 'personal';
}

export function loadNotesFromStorage(): NoteItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry, idx) => ({
        id:
          typeof entry.id === 'string' && entry.id.trim().length > 0
            ? entry.id
            : `note-${idx}-${Date.now()}`,
        title: String(entry.title ?? 'Untitled Note'),
        content: String(entry.content ?? ''),
        tag: normalizeTag(entry.tag),
        date: typeof entry.date === 'string' ? entry.date : new Date().toISOString(),
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : undefined,
        reminderAt: typeof entry.reminderAt === 'string' ? entry.reminderAt : undefined,
        reminderTriggered: Boolean(entry.reminderTriggered),
      }));
  } catch {
    return [];
  }
}

export function saveNotesToStorage(notes: NoteItem[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function filterNotes(
  notes: NoteItem[],
  searchTerm: string,
  tagFilter: NoteTag | 'all',
): NoteItem[] {
  const query = searchTerm.trim().toLowerCase();
  return notes.filter((note) => {
    if (tagFilter !== 'all' && note.tag !== tagFilter) {
      return false;
    }
    if (!query) return true;
    return (
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query) ||
      NOTE_TAG_LABELS[note.tag].toLowerCase().includes(query)
    );
  });
}

export function formatNoteDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
