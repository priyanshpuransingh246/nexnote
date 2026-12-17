import type { NoteItem } from './notesStorage';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Combines HTML <input type="date"> (YYYY-MM-DD) and <input type="time"> (HH:mm)
 * in the user's local timezone into a valid ISO timestamp string.
 */
export function combineLocalDateAndTime(dateStr: string, timeStr: string): string | undefined {
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim();
  if (!cleanDate || !cleanTime) return undefined;

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanDate);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(cleanTime);
  if (!dateMatch || !timeMatch) return undefined;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  const parsed = new Date(year, month, day, hours, minutes, 0, 0);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

/**
 * Splits an ISO timestamp back into local YYYY-MM-DD and HH:mm input strings.
 */
export function splitIsoToLocalDateAndTime(iso?: string): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: '', time: '' };
  return {
    date: `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`,
    time: `${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`,
  };
}

/**
 * Suggests a sensible default reminder date & time (now + 15 minutes) when creating a Reminder note.
 */
export function getDefaultReminderDateTime(nowMs = Date.now()): { date: string; time: string } {
  const future = new Date(nowMs + 15 * 60_000);
  return {
    date: `${future.getFullYear()}-${pad2(future.getMonth() + 1)}-${pad2(future.getDate())}`,
    time: `${pad2(future.getHours())}:${pad2(future.getMinutes())}`,
  };
}

/**
 * Returns all notes whose reminder alarm timestamp has arrived and have not yet been dismissed.
 */
export function findDueReminders(notes: NoteItem[], nowMs: number): NoteItem[] {
  return notes
    .filter((note) => {
      if (!note.reminderAt || note.reminderTriggered) return false;
      const targetMs = new Date(note.reminderAt).getTime();
      return Number.isFinite(targetMs) && targetMs <= nowMs;
    })
    .sort((a, b) => new Date(a.reminderAt!).getTime() - new Date(b.reminderAt!).getTime());
}

/**
 * Computes a snoozed ISO timestamp N minutes from now (default 5 min).
 */
export function computeSnoozeIso(nowMs = Date.now(), snoozeMinutes = 5): string {
  return new Date(nowMs + snoozeMinutes * 60_000).toISOString();
}

/**
 * Formats reminder ISO timestamp for crisp display on cards & alarm dialog.
 */
export function formatReminderDisplay(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}
