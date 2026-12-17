import React from 'react';
import { BellRing, Clock, X } from 'lucide-react';
import type { ThemeSurfaceTokens } from '../data/themes';
import type { NoteItem } from '../utils/notesStorage';
import { formatReminderDisplay } from '../utils/reminderAlarm';

interface ReminderAlarmModalProps {
  note: NoteItem | null;
  isDark: boolean;
  tokens: ThemeSurfaceTokens;
  onSnooze: (noteId: string) => void;
  onDismiss: (noteId: string) => void;
}

export const ReminderAlarmModal: React.FC<ReminderAlarmModalProps> = ({
  note,
  isDark,
  tokens,
  onSnooze,
  onDismiss,
}) => {
  if (!note) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="reminder-alarm-title"
      data-testid="reminder-alarm-modal"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-md rounded-3xl p-6 shadow-2xl"
        style={{
          backgroundColor: isDark ? '#16131C' : '#FFFDF9',
          color: tokens.textPrimary,
          border: `2px solid ${tokens.selectionRing}`,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 animate-bounce items-center justify-center rounded-2xl shadow-md"
              style={{
                backgroundColor: tokens.accentBg,
                color: tokens.accentOnAccent,
              }}
            >
              <BellRing className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide" style={{ color: tokens.accentText }}>
                Reminder Alarm
              </p>
              <h2 id="reminder-alarm-title" className="font-serif text-xl font-semibold">
                {note.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(note.id)}
            aria-label="Dismiss reminder alarm"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl transition-opacity hover:opacity-80"
            style={{ backgroundColor: tokens.surfaceMutedBg, color: tokens.textPrimary }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {note.reminderAt && (
          <div
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-mono tabular-nums"
            style={{ color: tokens.textMuted }}
          >
            <Clock className="h-3.5 w-3.5" style={{ color: tokens.accentText }} />
            <span>{formatReminderDisplay(note.reminderAt)}</span>
          </div>
        )}

        {note.content && (
          <div
            className="mt-4 max-h-40 overflow-y-auto rounded-2xl p-3.5 text-sm leading-relaxed"
            style={{
              backgroundColor: tokens.surfaceMutedBg,
              color: tokens.textPrimary,
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            {note.content}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="alarm-snooze-btn"
            onClick={() => onSnooze(note.id)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-opacity hover:opacity-85"
            style={{
              backgroundColor: tokens.surfaceMutedBg,
              color: tokens.textPrimary,
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            <Clock className="h-4 w-4" />
            <span>Snooze 5 min</span>
          </button>

          <button
            type="button"
            data-testid="alarm-dismiss-btn"
            onClick={() => onDismiss(note.id)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90"
            style={{
              backgroundColor: tokens.accentBg,
              color: tokens.accentOnAccent,
            }}
          >
            <span>Dismiss</span>
          </button>
        </div>
      </div>
    </div>
  );
};
