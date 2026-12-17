import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  Check,
  FileDown,
  FileText,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type { ThemeId, ThemeSurfaceTokens } from '../data/themes';
import {
  buildExportArtifact,
  shareOrDownloadBytes,
  type NoteExportFormat,
} from '../utils/noteExporter';
import { NOTE_TAG_LABELS, type NoteItem, type NoteTag } from '../utils/notesStorage';
import {
  combineLocalDateAndTime,
  getDefaultReminderDateTime,
  splitIsoToLocalDateAndTime,
} from '../utils/reminderAlarm';
import { ThemeBackdrop } from './ThemeBackdrop';

interface NoteEditorModalProps {
  isOpen: boolean;
  editingNote: NoteItem | null;
  themeId: ThemeId;
  isDark?: boolean;
  customImageUrl?: string | null;
  tokens: ThemeSurfaceTokens;
  onSave: (data: {
    id?: string;
    title: string;
    content: string;
    tag: NoteTag;
    reminderAt?: string;
  }) => void;
  onDelete?: (id: string) => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

const TAG_OPTIONS: NoteTag[] = ['work', 'personal', 'ideas', 'reminders'];

/**
 * Full-page Google Docs-inspired document editor with Reminder Date/Time Alarm
 * scheduling and single-tap export to PDF, Docs (.doc), .fbook, or Text (.txt).
 */
export const NoteEditorModal: React.FC<NoteEditorModalProps> = ({
  isOpen,
  editingNote,
  themeId,
  isDark = true,
  customImageUrl = null,
  tokens,
  onSave,
  onDelete,
  onNotify,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState<NoteTag>('personal');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [showAlarmRow, setShowAlarmRow] = useState(false);
  const [manualAlarm, setManualAlarm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<NoteExportFormat | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingNote) {
      setTitle(editingNote.title);
      setContent(editingNote.content);
      setTag(editingNote.tag);
      const split = splitIsoToLocalDateAndTime(editingNote.reminderAt);
      setReminderDate(split.date);
      setReminderTime(split.time);
      const hasExisting = Boolean(editingNote.reminderAt);
      setShowAlarmRow(hasExisting || editingNote.tag === 'reminders');
      setManualAlarm(hasExisting);
    } else {
      setTitle('');
      setContent('');
      setTag('personal');
      setReminderDate('');
      setReminderTime('');
      setShowAlarmRow(false);
      setManualAlarm(false);
      window.setTimeout(() => titleInputRef.current?.focus(), 60);
    }
    setConfirmDelete(false);
  }, [isOpen, editingNote]);

  const wordCount = useMemo(() => {
    const combined = `${title} ${content}`.trim();
    return combined ? combined.split(/\s+/).length : 0;
  }, [title, content]);

  if (!isOpen) return null;

  const hasContent = Boolean(title.trim() || content.trim());

  const handleTagChange = (nextTag: NoteTag) => {
    setTag(nextTag);
    if (nextTag === 'reminders') {
      setShowAlarmRow(true);
      if (!reminderDate || !reminderTime) {
        const defaults = getDefaultReminderDateTime();
        setReminderDate(defaults.date);
        setReminderTime(defaults.time);
      }
    } else if (!manualAlarm) {
      setShowAlarmRow(false);
      setReminderDate('');
      setReminderTime('');
    }
  };

  const handleEnableAlarm = () => {
    setManualAlarm(true);
    setShowAlarmRow(true);
    if (!reminderDate || !reminderTime) {
      const defaults = getDefaultReminderDateTime();
      setReminderDate(defaults.date);
      setReminderTime(defaults.time);
    }
  };

  const handleClearAlarm = () => {
    setManualAlarm(false);
    setReminderDate('');
    setReminderTime('');
    setShowAlarmRow(false);
  };

  const resolvedReminderAt = showAlarmRow
    ? combineLocalDateAndTime(reminderDate, reminderTime)
    : undefined;

  const buildCurrentNoteSnapshot = (): NoteItem => ({
    id: editingNote?.id ?? `draft-${Date.now()}`,
    title: title.trim() || 'Untitled Note',
    content: content.trim(),
    tag,
    date: editingNote?.date ?? new Date().toISOString(),
    reminderAt: resolvedReminderAt,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasContent) return;

    if (tag === 'reminders' && !resolvedReminderAt) {
      onNotify('Please pick a reminder date and time.');
      setShowAlarmRow(true);
      return;
    }

    onSave({
      id: editingNote?.id,
      title: title.trim() || 'Untitled Note',
      content: content.trim(),
      tag,
      reminderAt: resolvedReminderAt,
    });
  };

  const handleExport = async (format: NoteExportFormat) => {
    if (!hasContent || exportingFormat) return;
    setExportingFormat(format);
    try {
      const noteSnapshot = buildCurrentNoteSnapshot();
      const artifact = buildExportArtifact(noteSnapshot, format, themeId);
      const result = await shareOrDownloadBytes(
        artifact.bytes,
        artifact.filename,
        artifact.mimeType,
        noteSnapshot.title,
      );
      if (result === 'native-saved') {
        onNotify(`Saved ${artifact.filename} in Downloads/Nexnote`);
      } else if (result === 'shared') {
        onNotify(`Shared ${artifact.filename}`);
      } else {
        onNotify(`Downloaded ${artifact.filename}`);
      }
    } catch (err) {
      onNotify(
        err instanceof Error ? `Export failed: ${err.message}` : 'Unable to convert note right now.',
      );
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-editor-heading"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background: tokens.deskBackground, color: tokens.textPrimary }}
    >
      {/* Live world artwork or custom user photo */}
      <ThemeBackdrop themeId={themeId} isDark={isDark} customImageUrl={customImageUrl} />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex h-full w-full flex-col overflow-hidden"
      >
        {/* Google Docs Style Top Action Bar */}
        <header
          className="shrink-0 backdrop-blur-md"
          style={{
            backgroundColor: tokens.surfaceBg,
            borderBottom: `1px solid ${tokens.borderSubtle}`,
          }}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
            {/* Left: Back to Notes, Category, Alarm & Word Count */}
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close note editor"
                className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-medium transition-opacity hover:opacity-80 whitespace-nowrap shrink-0 sm:h-10 sm:gap-1.5 sm:px-3"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Notes</span>
              </button>

              <h2 id="note-editor-heading" className="sr-only">
                {editingNote ? 'Document Editor' : 'New Document'}
              </h2>

              <select
                value={tag}
                onChange={(e) => handleTagChange(e.target.value as NoteTag)}
                aria-label="Note category"
                data-testid="note-tag-select"
                className="h-9 max-w-[112px] shrink-0 rounded-xl px-2 text-xs font-medium outline-none sm:max-w-none sm:px-2.5"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                  border: `1px solid ${tokens.borderSubtle}`,
                }}
              >
                {TAG_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {NOTE_TAG_LABELS[option]}
                  </option>
                ))}
              </select>

              {!showAlarmRow && (
                <button
                  type="button"
                  data-testid="add-alarm-btn"
                  onClick={handleEnableAlarm}
                  aria-label="Set reminder alarm"
                  title="Set Reminder Date & Time Alarm"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap sm:w-auto sm:gap-1 sm:px-2.5"
                  style={{
                    backgroundColor: tokens.surfaceMutedBg,
                    color: tokens.accentText,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Alarm</span>
                </button>
              )}

              <span
                className="hidden font-mono text-[11px] tabular-nums md:inline"
                style={{ color: tokens.textMuted }}
              >
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>

            {/* Right: Delete (if editing) & Tick Save */}
            <div className="flex shrink-0 items-center gap-2">
              {editingNote && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="confirm-delete-note-btn"
                      onClick={() => onDelete(editingNote.id)}
                      className="h-9 rounded-xl bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="h-9 rounded-xl px-2.5 text-xs font-medium whitespace-nowrap"
                      style={{
                        backgroundColor: tokens.surfaceMutedBg,
                        color: tokens.textPrimary,
                        border: `1px solid ${tokens.borderSubtle}`,
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="delete-note-btn"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete note"
                    title="Delete note"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-red-500 transition-colors hover:bg-red-500/15"
                    style={{
                      backgroundColor: tokens.surfaceMutedBg,
                      border: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )
              )}

              <button
                type="submit"
                data-testid="save-note-btn"
                disabled={!hasContent}
                aria-label={editingNote ? 'Save changes' : 'Save note'}
                title={editingNote ? 'Save changes' : 'Save note'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm transition-opacity hover:opacity-90 disabled:opacity-45"
                style={{
                  backgroundColor: tokens.accentBg,
                  color: tokens.accentOnAccent,
                }}
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Reminder Date & Time Alarm Row (shown automatically when tag === 'reminders' or Alarm clicked) */}
          {showAlarmRow && (
            <div
              data-testid="reminder-schedule-row"
              className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:px-6"
              style={{ borderTop: `1px solid ${tokens.borderSubtle}` }}
            >
              <div className="flex items-center gap-1.5 font-medium" style={{ color: tokens.accentText }}>
                <BellRing className="h-3.5 w-3.5 shrink-0" />
                <span>Remind Alarm:</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  data-testid="reminder-date-input"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  aria-label="Reminder date"
                  className="h-8 rounded-lg px-2.5 text-xs outline-none"
                  style={{
                    backgroundColor: tokens.surfaceMutedBg,
                    color: tokens.textPrimary,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                />
                <input
                  type="time"
                  data-testid="reminder-time-input"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  aria-label="Reminder time"
                  className="h-8 rounded-lg px-2.5 text-xs outline-none"
                  style={{
                    backgroundColor: tokens.surfaceMutedBg,
                    color: tokens.textPrimary,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                />
                {tag !== 'reminders' && (
                  <button
                    type="button"
                    onClick={handleClearAlarm}
                    aria-label="Remove reminder alarm"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg opacity-70 hover:opacity-100"
                    style={{ backgroundColor: tokens.surfaceMutedBg, color: tokens.textPrimary }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Slim Docs Export & Share Sub-bar */}
          <div
            className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs sm:px-6"
            style={{ borderTop: `1px solid ${tokens.borderSubtle}` }}
          >
            <span className="text-[11px] font-medium" style={{ color: tokens.textMuted }}>
              Convert &amp; Send:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                data-testid="export-pdf-btn"
                disabled={!hasContent || exportingFormat !== null}
                onClick={() => void handleExport('pdf')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-80 disabled:opacity-40 whitespace-nowrap"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                }}
              >
                <FileDown className="h-3 w-3" />
                <span>{exportingFormat === 'pdf' ? 'Saving...' : 'PDF'}</span>
              </button>

              <button
                type="button"
                data-testid="export-doc-btn"
                disabled={!hasContent || exportingFormat !== null}
                onClick={() => void handleExport('doc')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-80 disabled:opacity-40 whitespace-nowrap"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                }}
              >
                <FileText className="h-3 w-3" />
                <span>{exportingFormat === 'doc' ? 'Saving...' : 'Docs (.doc)'}</span>
              </button>

              <button
                type="button"
                data-testid="export-fbook-btn"
                disabled={!hasContent || exportingFormat !== null}
                onClick={() => void handleExport('fbook')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-80 disabled:opacity-40 whitespace-nowrap"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                }}
              >
                <BookOpen className="h-3 w-3" />
                <span>{exportingFormat === 'fbook' ? 'Saving...' : '.fbook'}</span>
              </button>

              <button
                type="button"
                data-testid="export-txt-btn"
                disabled={!hasContent || exportingFormat !== null}
                onClick={() => void handleExport('txt')}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-80 disabled:opacity-40 whitespace-nowrap"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                }}
              >
                <Share2 className="h-3 w-3" />
                <span>{exportingFormat === 'txt' ? 'Saving...' : 'Text (.txt)'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Full-Page Google Docs Style Writing Sheet */}
        <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-8 sm:py-8">
          <div
            className="mx-auto flex min-h-full w-full max-w-4xl flex-col rounded-2xl px-5 py-7 shadow-2xl backdrop-blur-md sm:px-14 sm:py-12"
            style={{
              backgroundColor: tokens.surfaceBg,
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            {/* Seamless Top Heading Field */}
            <input
              ref={titleInputRef}
              id="note-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document heading..."
              aria-label="Document heading"
              className="w-full border-b bg-transparent pb-4 font-serif text-2xl font-semibold tracking-tight outline-none placeholder:opacity-45 sm:text-4xl"
              style={{
                color: tokens.textPrimary,
                borderColor: tokens.borderSubtle,
              }}
            />

            {/* Expansive Full-Sheet Document Body */}
            <textarea
              id="note-content-input"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start writing your full note here..."
              aria-label="Document content"
              className="mt-5 min-h-[55vh] w-full flex-1 resize-none bg-transparent text-base leading-relaxed outline-none placeholder:opacity-45 sm:text-[17px]"
              style={{ color: tokens.textPrimary }}
            />
          </div>
        </div>
      </form>
    </div>
  );
};
