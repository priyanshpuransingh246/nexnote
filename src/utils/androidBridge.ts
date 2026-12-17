import type { NoteItem } from './notesStorage';

export const YOUTUBE_WEB_URL = 'https://www.youtube.com';

export interface SmartNotesAndroidBridge {
  openInChrome?: (url: string) => boolean;
  syncReminders?: (remindersJson: string) => void;
  startRingingAlarm?: (noteId: string, title: string, content: string) => void;
  stopRingingAlarm?: () => void;
  requestAlarmPermissions?: () => void;
  consumePendingReminderActions?: () => string;
  setImmersiveFullscreen?: (enabled: boolean) => void;
  exportFileBase64?: (
    filename: string,
    mimeType: string,
    base64Data: string,
    shareTitle: string,
  ) => string;
}

export interface NativeScheduledReminderPayload {
  id: string;
  title: string;
  content: string;
  triggerAtMs: number;
}

export interface PendingNativeReminderAction {
  noteId: string;
  action: 'dismiss' | 'snooze';
  snoozeUntilMs?: number;
}

declare global {
  interface Window {
    SmartNotesAndroid?: SmartNotesAndroidBridge;
  }
}

export function getAndroidBridge(): SmartNotesAndroidBridge | null {
  if (typeof window === 'undefined') return null;
  return window.SmartNotesAndroid ?? null;
}

export function hasNativeAndroidBridge(): boolean {
  const bridge = getAndroidBridge();
  return Boolean(bridge && (bridge.openInChrome || bridge.syncReminders));
}

export function resolveYouTubeChromeTarget(
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  nativeBridgeAvailable = hasNativeAndroidBridge(),
): { mode: 'native' | 'android-intent' | 'web'; url: string } {
  if (nativeBridgeAvailable) {
    return { mode: 'native', url: YOUTUBE_WEB_URL };
  }
  if (/android/i.test(userAgent)) {
    const encodedFallback = encodeURIComponent(YOUTUBE_WEB_URL);
    return {
      mode: 'android-intent',
      url: `intent://www.youtube.com/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodedFallback};end`,
    };
  }
  return { mode: 'web', url: YOUTUBE_WEB_URL };
}

export function openYouTubeInChromeNative(): boolean {
  const bridge = getAndroidBridge();
  if (!bridge?.openInChrome) return false;
  try {
    return Boolean(bridge.openInChrome(YOUTUBE_WEB_URL));
  } catch {
    return false;
  }
}

export function serializeRemindersForNative(
  notes: NoteItem[],
): NativeScheduledReminderPayload[] {
  const payload: NativeScheduledReminderPayload[] = [];
  for (const note of notes) {
    if (!note.reminderAt || note.reminderTriggered) continue;
    const triggerAtMs = new Date(note.reminderAt).getTime();
    if (!Number.isFinite(triggerAtMs) || triggerAtMs <= 0) continue;
    payload.push({
      id: note.id,
      title: (note.title || 'Reminder').slice(0, 120),
      content: (note.content || 'Scheduled note reminder').slice(0, 240),
      triggerAtMs,
    });
  }
  return payload;
}

export function syncNativeReminders(notes: NoteItem[]): void {
  const bridge = getAndroidBridge();
  if (!bridge?.syncReminders) return;
  try {
    const serialized = serializeRemindersForNative(notes);
    bridge.syncReminders(JSON.stringify(serialized));
  } catch {
    // Ignore bridge serialization errors
  }
}

export function startNativeRingingAlarm(
  noteId: string,
  title: string,
  content: string,
): boolean {
  const bridge = getAndroidBridge();
  if (!bridge?.startRingingAlarm) return false;
  try {
    bridge.startRingingAlarm(noteId, title || 'Reminder Alarm', content || 'Scheduled note reminder');
    return true;
  } catch {
    return false;
  }
}

export function stopNativeRingingAlarm(): void {
  const bridge = getAndroidBridge();
  if (!bridge?.stopRingingAlarm) return;
  try {
    bridge.stopRingingAlarm();
  } catch {
    // Ignore
  }
}

export function requestNativeAlarmPermissions(): void {
  const bridge = getAndroidBridge();
  if (!bridge?.requestAlarmPermissions) return;
  try {
    bridge.requestAlarmPermissions();
  } catch {
    // Ignore
  }
}

export function setNativeImmersiveFullscreen(enabled: boolean): void {
  const bridge = getAndroidBridge();
  if (!bridge?.setImmersiveFullscreen) return;
  try {
    bridge.setImmersiveFullscreen(Boolean(enabled));
  } catch {
    // Ignore
  }
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function exportFileNative(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  shareTitle: string,
): 'saved_and_shared' | 'shared' | null {
  const bridge = getAndroidBridge();
  if (!bridge?.exportFileBase64) return null;
  try {
    const base64 = uint8ArrayToBase64(bytes);
    const result = bridge.exportFileBase64(filename, mimeType, base64, shareTitle || filename);
    if (result === 'saved_and_shared' || result === 'shared') {
      return result;
    }
    return null;
  } catch {
    return null;
  }
}

export function parsePendingNativeActions(rawJson: string): PendingNativeReminderAction[] {
  if (!rawJson || !rawJson.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    const actions: PendingNativeReminderAction[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      const noteId = typeof record.noteId === 'string' ? record.noteId.trim() : '';
      const action = record.action;
      if (!noteId || (action !== 'dismiss' && action !== 'snooze')) continue;
      const snoozeUntilMs =
        typeof record.snoozeUntilMs === 'number' && Number.isFinite(record.snoozeUntilMs)
          ? record.snoozeUntilMs
          : undefined;
      actions.push({ noteId, action, snoozeUntilMs });
    }
    return actions;
  } catch {
    return [];
  }
}

export function pullPendingNativeReminderActions(): PendingNativeReminderAction[] {
  const bridge = getAndroidBridge();
  if (!bridge?.consumePendingReminderActions) return [];
  try {
    const raw = bridge.consumePendingReminderActions();
    return parsePendingNativeActions(raw);
  } catch {
    return [];
  }
}

export function applyPendingNativeActions(
  notes: NoteItem[],
  actions: PendingNativeReminderAction[],
): { nextNotes: NoteItem[]; changed: boolean } {
  if (actions.length === 0) {
    return { nextNotes: notes, changed: false };
  }

  const latestByNoteId = new Map<string, PendingNativeReminderAction>();
  for (const act of actions) {
    latestByNoteId.set(act.noteId, act);
  }

  let changed = false;
  const nextNotes = notes.map((note) => {
    const act = latestByNoteId.get(note.id);
    if (!act) return note;
    if (act.action === 'dismiss') {
      if (note.reminderTriggered) return note;
      changed = true;
      return { ...note, reminderTriggered: true };
    }
    if (act.action === 'snooze' && act.snoozeUntilMs && Number.isFinite(act.snoozeUntilMs)) {
      changed = true;
      return {
        ...note,
        reminderAt: new Date(act.snoozeUntilMs).toISOString(),
        reminderTriggered: false,
      };
    }
    return note;
  });

  return { nextNotes, changed };
}
