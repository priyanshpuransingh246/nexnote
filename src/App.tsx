import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileUp,
  Maximize2,
  Menu,
  Minimize2,
  Music,
  Plus,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { BookStage, type BookStageHandle } from './components/BookStage';
import { FirstTimeThemeModal } from './components/FirstTimeThemeModal';
import { FloatingToolbar } from './components/FloatingToolbar';
import { FooterDialogue } from './components/FooterDialogue';
import { NormalPdfViewer } from './components/NormalPdfViewer';
import { NoteEditorModal } from './components/NoteEditorModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReminderAlarmModal } from './components/ReminderAlarmModal';
import { SettingsModal } from './components/SettingsModal';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import {
  APP_THEMES,
  isValidThemeId,
  type ThemeId,
} from './data/themes';
import {
  buildBookPages,
  clampZoom,
  computeBookDimensions,
  deriveTitleFromFilename,
  formatPageLabel,
  validatePdfFile,
  ZOOM_STEP,
  type PdfContentPage,
} from './utils/bookLogic';
import {
  buildFBookFilename,
  encodeFBook,
  FBOOK_EXTENSION,
  FBOOK_MIME_TYPE,
  validateFBookFile,
} from './utils/fbookFormat';
import {
  deleteStoredDocument,
  listStoredDocuments,
  saveStoredDocument,
  type StoredDocumentRecord,
} from './utils/fbookStorage';
import {
  generateNoteFBookBytes,
  generateNotePdfBytes,
  shareOrDownloadBytes,
} from './utils/noteExporter';
import {
  filterNotes,
  formatNoteDate,
  loadNotesFromStorage,
  NOTE_TAG_LABELS,
  saveNotesToStorage,
  type NoteItem,
  type NoteTag,
} from './utils/notesStorage';
import {
  closeOpenedBook,
  inspectPdfPageCount,
  openFBookFromBytes,
  openRawPdfFromBytes,
  renderPdfSinglePage,
  type OpenedBookHandle,
} from './utils/pdfRenderer';
import {
  applyCustomAccentToTokens,
  clearCustomBackgroundImage,
  loadCustomBackgroundImage,
  loadCustomBgActive,
  loadSavedCustomColor,
  normalizeHexColor,
  processUploadedBackgroundImage,
  saveCustomBackgroundImage,
  saveCustomBgActive,
  saveCustomColor,
} from './utils/customTheme';
import {
  computeSnoozeIso,
  findDueReminders,
  formatReminderDisplay,
} from './utils/reminderAlarm';
import {
  applyPendingNativeActions,
  hasNativeAndroidBridge,
  openYouTubeInChromeNative,
  pullPendingNativeReminderActions,
  requestNativeAlarmPermissions,
  resolveYouTubeChromeTarget,
  setNativeImmersiveFullscreen,
  startNativeRingingAlarm,
  stopNativeRingingAlarm,
  syncNativeReminders,
} from './utils/androidBridge';
import { soundEngine } from './utils/soundEngine';

const THEME_STORAGE_KEY = 'noteverse_theme_id';
const THEME_CHOSEN_KEY = 'noteverse_theme_chosen';
const DARK_STORAGE_KEY = 'noteverse_dark_mode';

type WorkspaceScope = 'all' | 'notes' | 'files';
type ReaderMode = 'fbook' | 'pdf';

interface LaunchParamsLike {
  files?: Array<{ getFile: () => Promise<File> }>;
}

interface WindowWithLaunchQueue extends Window {
  launchQueue?: {
    setConsumer: (callback: (launchParams: LaunchParamsLike) => void) => void;
  };
}

function readInitialTheme(): ThemeId {
  if (typeof localStorage === 'undefined') return 'bts';
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return isValidThemeId(stored) ? stored : 'bts';
}

function readHasChosenTheme(): boolean {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
  }
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(THEME_CHOSEN_KEY) === 'true';
}

function readInitialDarkMode(): boolean {
  if (typeof localStorage === 'undefined') return true;
  const stored = localStorage.getItem(DARK_STORAGE_KEY);
  if (stored === 'false') return false;
  if (stored === 'true') return true;
  return true;
}

export default function App() {
  // Theme & Appearance (+ Custom Background Image & Theme Color Circle)
  const [themeId, setThemeId] = useState<ThemeId>(readInitialTheme);
  const [showFirstThemePicker, setShowFirstThemePicker] = useState<boolean>(
    () => !readHasChosenTheme(),
  );
  const [isDark, setIsDark] = useState<boolean>(readInitialDarkMode);
  const [customColor, setCustomColor] = useState<string | null>(loadSavedCustomColor);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [dialogueSeed, setDialogueSeed] = useState<number>(() => Math.random());

  // Notepad + Files + Reminder Alarm Workspace State
  const [notes, setNotes] = useState<NoteItem[]>(loadNotesFromStorage);
  const [documents, setDocuments] = useState<StoredDocumentRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [tagFilter, setTagFilter] = useState<NoteTag | 'all'>('all');
  const [workspaceScope, setWorkspaceScope] = useState<WorkspaceScope>('all');
  const [ringingReminderId, setRingingReminderId] = useState<string | null>(null);

  // Modals & Notifications
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [noteEditorOpen, setNoteEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);

  // Active Document Reader State (Normal PDF or 3D FBook)
  const [activeReader, setActiveReader] = useState<{
    title: string;
    subtitle: string;
    author: string;
    sourceKind: 'fbook' | 'pdf' | 'note';
    totalPages: number;
    usePage1AsCover: boolean;
    aspectRatio: number;
    coverImageUrl: string;
    rawBytes: Uint8Array;
    bookId: string;
    noteRef?: NoteItem;
  } | null>(null);
  const [readerMode, setReaderMode] = useState<ReaderMode>('fbook');
  const [renderedBookPages, setRenderedBookPages] = useState<Record<number, string>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [nightComfort, setNightComfort] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readerHandleRef = useRef<OpenedBookHandle | null>(null);
  const renderedRef = useRef<Record<number, string>>({});
  const inFlightRef = useRef<Set<number>>(new Set());
  const bookStageRef = useRef<BookStageHandle | null>(null);
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const usedDomFullscreenRef = useRef<boolean>(false);

  const activeTheme = APP_THEMES[themeId];
  const baseTokens = isDark ? activeTheme.dark : activeTheme.light;
  const tokens = useMemo(
    () => applyCustomAccentToTokens(baseTokens, customColor, isDark),
    [baseTokens, customColor, isDark],
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  // Sync Tailwind dark class + meta theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(DARK_STORAGE_KEY, String(isDark));
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist notes cleanly & sync upcoming reminder alarms to Android native AlarmManager
  useEffect(() => {
    saveNotesToStorage(notes);
    syncNativeReminders(notes);
  }, [notes]);

  // Pull Dismiss / Snooze actions performed on Android notification while app was closed
  const syncPendingNativeReminderState = useCallback(() => {
    const actions = pullPendingNativeReminderActions();
    if (actions.length === 0) return;
    setNotes((prev) => {
      const { nextNotes, changed } = applyPendingNativeActions(prev, actions);
      return changed ? nextNotes : prev;
    });
  }, []);

  useEffect(() => {
    syncPendingNativeReminderState();
    const onVisibleOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        syncPendingNativeReminderState();
      }
    };
    window.addEventListener('focus', onVisibleOrFocus);
    document.addEventListener('visibilitychange', onVisibleOrFocus);
    return () => {
      window.removeEventListener('focus', onVisibleOrFocus);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
    };
  }, [syncPendingNativeReminderState]);

  // Load offline PDF & .fbook documents from IndexedDB on startup
  useEffect(() => {
    let mounted = true;
    void listStoredDocuments().then((docs) => {
      if (mounted) {
        setDocuments(docs);
      }
    });
    return () => {
      mounted = false;
      const handle = readerHandleRef.current;
      readerHandleRef.current = null;
      void closeOpenedBook(handle);
    };
  }, []);

  // Responsive viewport listener
  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Fullscreen listener (supports both DOM fullscreen API and fallback app-level immersive mode)
  useEffect(() => {
    const onFs = () => {
      if (document.fullscreenElement) {
        usedDomFullscreenRef.current = true;
        setIsFullscreen(true);
      } else if (usedDomFullscreenRef.current) {
        usedDomFullscreenRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    setNativeImmersiveFullscreen(isFullscreen && Boolean(activeReader) && readerMode === 'fbook');
  }, [isFullscreen, activeReader, readerMode]);

  // Close three-lines menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!workspaceMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(e.target as Node)) {
        setWorkspaceMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWorkspaceMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [workspaceMenuOpen]);

  // Load saved custom background image on startup if active
  useEffect(() => {
    if (!loadCustomBgActive()) return;
    let mounted = true;
    void loadCustomBackgroundImage().then((url) => {
      if (mounted && url) {
        setCustomBgUrl(url);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Reminder Alarm Engine: checks every second and rings audio + modal + OS notification
  const ringingNote = useMemo(
    () => notes.find((n) => n.id === ringingReminderId) ?? null,
    [notes, ringingReminderId],
  );

  useEffect(() => {
    const checkReminders = () => {
      if (ringingReminderId) return;
      const due = findDueReminders(notes, Date.now());
      if (due.length === 0) return;

      const target = due[0];
      setRingingReminderId(target.id);
      const startedNative = startNativeRingingAlarm(
        target.id,
        target.title,
        target.content || 'Scheduled note reminder',
      );
      if (!startedNative) {
        soundEngine.startAlarmLoop();
      }

      if (
        !hasNativeAndroidBridge() &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`Reminder: ${target.title}`, {
            body: target.content || 'Scheduled note reminder alarm',
            icon: '/icons/icon-192.png',
          });
        } catch {
          // Ignore notification restrictions in preview iframe
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 1000);
    return () => window.clearInterval(timer);
  }, [notes, ringingReminderId]);

  useEffect(() => {
    return () => {
      soundEngine.stopAlarmLoop();
    };
  }, []);

  const handleSnoozeReminder = useCallback(
    (noteId: string) => {
      soundEngine.stopAlarmLoop();
      stopNativeRingingAlarm();
      setRingingReminderId(null);
      const nextTime = computeSnoozeIso(Date.now(), 5);
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, reminderAt: nextTime, reminderTriggered: false } : n,
        ),
      );
      showToast('Reminder snoozed for 5 minutes');
    },
    [showToast],
  );

  const handleDismissReminder = useCallback((noteId: string) => {
    soundEngine.stopAlarmLoop();
    stopNativeRingingAlarm();
    setRingingReminderId(null);
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, reminderTriggered: true } : n)),
    );
  }, []);

  const handleSelectTheme = useCallback((nextId: ThemeId) => {
    setThemeId(nextId);
    setCustomBgUrl(null);
    saveCustomBgActive(false);
    setDialogueSeed(Math.random());
    setShowFirstThemePicker(false);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextId);
      localStorage.setItem(THEME_CHOSEN_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const handleChangeCustomColor = useCallback((hex: string | null) => {
    const normalized = hex ? normalizeHexColor(hex) : null;
    setCustomColor(normalized);
    saveCustomColor(normalized);
  }, []);

  const handleUploadCustomImage = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please choose an image file (.jpg, .png, .webp)');
        return;
      }
      try {
        const dataUrl = await processUploadedBackgroundImage(file);
        await saveCustomBackgroundImage(dataUrl);
        setCustomBgUrl(dataUrl);
        showToast('Custom background updated');
      } catch {
        showToast('Could not load this image.');
      }
    },
    [showToast],
  );

  const handleClearCustomImage = useCallback(() => {
    setCustomBgUrl(null);
    void clearCustomBackgroundImage();
    showToast('Switched back to world artwork');
  }, [showToast]);

  // Open any OpenedBookHandle inside either Normal PDF or 3D FBook mode
  const activateReaderHandle = useCallback(
    async (handle: OpenedBookHandle, targetMode: ReaderMode, noteRef?: NoteItem) => {
      const previous = readerHandleRef.current;
      readerHandleRef.current = handle;
      if (previous && previous !== handle) {
        await closeOpenedBook(previous);
      }

      renderedRef.current = {};
      inFlightRef.current = new Set();
      setRenderedBookPages({});
      setCurrentPage(0);
      setZoom(1);
      setReaderMode(targetMode);
      setActiveReader({
        bookId: handle.metadata.id,
        title: handle.metadata.title,
        subtitle: handle.metadata.subtitle,
        author: handle.metadata.author,
        sourceKind: handle.sourceKind,
        totalPages: handle.totalPages,
        usePage1AsCover: handle.usePage1AsCover,
        aspectRatio: handle.aspectRatio,
        coverImageUrl: handle.coverImageUrl,
        rawBytes: handle.rawBytes,
        noteRef,
      });
    },
    [],
  );

  const handleCloseReader = useCallback(() => {
    const handle = readerHandleRef.current;
    readerHandleRef.current = null;
    void closeOpenedBook(handle);
    setIsFullscreen(false);
    setNativeImmersiveFullscreen(false);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setActiveReader(null);
    setRenderedBookPages({});
    setCurrentPage(0);
  }, []);

  // Open a Note directly inside 3D FBook Reader
  const openNoteInFBook = useCallback(
    async (note: NoteItem) => {
      setImportError(null);
      try {
        const pdfBytes = generateNotePdfBytes(note);
        const handle = await openRawPdfFromBytes(
          pdfBytes,
          {
            id: `note-${note.id}-${Date.now()}`,
            title: note.title || 'Untitled Note',
            subtitle: `${NOTE_TAG_LABELS[note.tag]} · ${formatNoteDate(note.date)}`,
            author: 'Nexnote',
            theme: themeId,
            createdAt: note.date,
          },
          {
            sourceKind: 'note',
            paperTintHex: activeTheme.paperTintHex,
            forceLeatherCover: true,
          },
        );
        setNoteEditorOpen(false);
        await activateReaderHandle(handle, 'fbook', note);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open note as FBook.');
      }
    },
    [themeId, activeTheme.paperTintHex, activateReaderHandle, showToast],
  );

  // Open a Stored Document (PDF or .fbook) in either Normal PDF or 3D FBook mode
  const openStoredDocInMode = useCallback(
    async (doc: StoredDocumentRecord, targetMode: ReaderMode) => {
      setImportError(null);
      try {
        const bytes = new Uint8Array(doc.rawBytes);
        const handle =
          doc.fileKind === 'fbook'
            ? await openFBookFromBytes(
                bytes,
                targetMode === 'fbook' ? activeTheme.paperTintHex : undefined,
              )
            : await openRawPdfFromBytes(bytes, doc.metadata, {
                sourceKind: 'pdf',
                paperTintHex: targetMode === 'fbook' ? activeTheme.paperTintHex : undefined,
              });
        await activateReaderHandle(handle, targetMode);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open this file.');
      }
    },
    [activeTheme.paperTintHex, activateReaderHandle, showToast],
  );

  // Import .pdf or .fbook file from device or OS file_handler launchQueue
  const handleImportDeviceFile = useCallback(
    async (file: File, openImmediately = false) => {
      setImportError(null);
      const lower = file.name.trim().toLowerCase();
      const isFBook = lower.endsWith(FBOOK_EXTENSION);

      if (isFBook) {
        const v = validateFBookFile(file);
        if (!v.valid) {
          setImportError(v.error ?? 'Invalid .fbook file.');
          return;
        }
      } else {
        const v = validatePdfFile(file);
        if (!v.valid) {
          setImportError(v.error ?? 'Please select a .pdf or .fbook file.');
          return;
        }
      }

      setImportBusy(true);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let savedRecord: StoredDocumentRecord;

        if (isFBook) {
          const handle = await openFBookFromBytes(bytes, activeTheme.paperTintHex);
          await saveStoredDocument('fbook', file.name, handle.metadata, bytes);
          const refreshed = await listStoredDocuments();
          setDocuments(refreshed);
          if (openImmediately) {
            await activateReaderHandle(handle, 'fbook');
            return;
          }
          await closeOpenedBook(handle);
          showToast(`${handle.metadata.title}.fbook added — tap to read`);
        } else {
          const pageCount = await inspectPdfPageCount(bytes);
          const title = deriveTitleFromFilename(file.name);
          const meta = {
            version: 1 as const,
            id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title,
            subtitle: `${pageCount} pages`,
            author: 'PDF Document',
            theme: themeId,
            pageCount,
            createdAt: new Date().toISOString(),
          };
          await saveStoredDocument('pdf', file.name, meta, bytes);
          const refreshed = await listStoredDocuments();
          setDocuments(refreshed);
          showToast(`"${title}" added — tap card for PDF or Open as FBook`);
        }
      } catch (err) {
        setImportError(
          err instanceof Error ? err.message : 'Could not import this file.',
        );
      } finally {
        setImportBusy(false);
      }
    },
    [activeTheme.paperTintHex, themeId, activateReaderHandle, showToast],
  );

  // Register PWA launchQueue so tapping a .fbook or .pdf from WhatsApp opens it inside this app
  useEffect(() => {
    const win = window as WindowWithLaunchQueue;
    if (!win.launchQueue?.setConsumer) return;
    win.launchQueue.setConsumer((launchParams) => {
      const firstHandle = launchParams.files?.[0];
      if (!firstHandle) return;
      void firstHandle.getFile().then((file) => {
        void handleImportDeviceFile(file, true);
      });
    });
  }, [handleImportDeviceFile]);

  // Filtered workspace lists
  const visibleNotes = useMemo(
    () =>
      workspaceScope === 'files' ? [] : filterNotes(notes, searchTerm, tagFilter),
    [notes, searchTerm, tagFilter, workspaceScope],
  );

  const visibleDocuments = useMemo(() => {
    if (workspaceScope === 'notes') return [];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return documents;
    return documents.filter(
      (doc) =>
        doc.metadata.title.toLowerCase().includes(query) ||
        doc.fileName.toLowerCase().includes(query),
    );
  }, [documents, searchTerm, workspaceScope]);

  // Single-click opens notes, PDFs (Normal PDF view), or .fbook (3D FBook Reader) directly
  const handleOpenNoteCard = useCallback((note: NoteItem) => {
    setEditingNote(note);
    setNoteEditorOpen(true);
  }, []);

  const handleOpenDocumentCard = useCallback(
    (doc: StoredDocumentRecord) => {
      void openStoredDocInMode(doc, doc.fileKind === 'fbook' ? 'fbook' : 'pdf');
    },
    [openStoredDocInMode],
  );

  // Note CRUD (+ Reminder Alarm scheduling & notification permission prompt)
  const handleSaveNote = useCallback(
    (data: {
      id?: string;
      title: string;
      content: string;
      tag: NoteTag;
      reminderAt?: string;
    }) => {
      const nowIso = new Date().toISOString();
      if (data.reminderAt) {
        requestNativeAlarmPermissions();
        if (
          !hasNativeAndroidBridge() &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'default'
        ) {
          Notification.requestPermission().catch(() => {});
        }
      }

      if (data.id) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === data.id
              ? {
                  ...n,
                  title: data.title,
                  content: data.content,
                  tag: data.tag,
                  updatedAt: nowIso,
                  reminderAt: data.reminderAt,
                  reminderTriggered: false,
                }
              : n,
          ),
        );
        showToast(data.reminderAt ? 'Reminder updated' : 'Note updated');
      } else {
        const created: NoteItem = {
          id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: data.title,
          content: data.content,
          tag: data.tag,
          date: nowIso,
          reminderAt: data.reminderAt,
          reminderTriggered: false,
        };
        setNotes((prev) => [created, ...prev]);
        showToast(
          data.reminderAt
            ? `Alarm set for ${formatReminderDisplay(data.reminderAt)}`
            : 'Note saved',
        );
      }
      setNoteEditorOpen(false);
    },
    [showToast],
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      setNoteEditorOpen(false);
      showToast('Note deleted');
    },
    [showToast],
  );

  const handleDeleteDocument = useCallback(
    async (id: string) => {
      await deleteStoredDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      showToast('File removed');
    },
    [showToast],
  );

  // Switch between PDF View and 3D FBook View while reading
  const handleSwitchReaderMode = useCallback(
    async (nextMode: ReaderMode) => {
      const currentHandle = readerHandleRef.current;
      if (!activeReader || !currentHandle) return;
      const bytes = activeReader.rawBytes;
      const nextHandle =
        activeReader.sourceKind === 'fbook'
          ? await openFBookFromBytes(
              bytes,
              nextMode === 'fbook' ? activeTheme.paperTintHex : undefined,
            )
          : await openRawPdfFromBytes(
              bytes,
              {
                id: activeReader.bookId,
                title: activeReader.title,
                subtitle: activeReader.subtitle,
                author: activeReader.author,
                theme: themeId,
                createdAt: new Date().toISOString(),
              },
              {
                sourceKind: activeReader.sourceKind,
                paperTintHex: nextMode === 'fbook' ? activeTheme.paperTintHex : undefined,
              },
            );
      await activateReaderHandle(nextHandle, nextMode, activeReader.noteRef);
    },
    [activeReader, activeTheme.paperTintHex, themeId, activateReaderHandle],
  );

  // Export/Share currently opened document or note as .fbook
  const handleExportActiveAsFBook = useCallback(async () => {
    if (!activeReader) return;
    let fbookBytes: Uint8Array;
    if (activeReader.noteRef) {
      fbookBytes = generateNoteFBookBytes(activeReader.noteRef, themeId);
    } else if (activeReader.sourceKind === 'fbook') {
      fbookBytes = activeReader.rawBytes;
    } else {
      fbookBytes = encodeFBook(
        {
          id: activeReader.bookId,
          title: activeReader.title,
          subtitle: activeReader.subtitle,
          author: activeReader.author,
          theme: themeId,
          pageCount: activeReader.totalPages,
          createdAt: new Date().toISOString(),
        },
        activeReader.rawBytes,
      );
    }

    const filename = buildFBookFilename(activeReader.title);
    const res = await shareOrDownloadBytes(
      fbookBytes,
      filename,
      FBOOK_MIME_TYPE,
      activeReader.title,
    );
    showToast(
      res === 'native-saved'
        ? `Saved ${filename} in Downloads/Nexnote`
        : res === 'shared'
          ? `Shared ${filename}`
          : `Downloaded ${filename}`,
    );
  }, [activeReader, themeId, showToast]);

  // 3D FBook Page Preparation (priority render around currentPage)
  const fbookContentPages = useMemo<PdfContentPage[]>(() => {
    if (!activeReader || readerMode !== 'fbook') return [];
    const startPage = activeReader.usePage1AsCover ? 2 : 1;
    const list: PdfContentPage[] = [];
    for (let pageNum = startPage; pageNum <= activeReader.totalPages; pageNum++) {
      list.push({
        kind: 'pdf',
        id: `${activeReader.bookId}-p-${pageNum}`,
        pageNumber: pageNum,
        imageUrl: '',
        width: 0,
        height: 0,
      });
    }
    return list;
  }, [activeReader, readerMode]);

  const flipbookPages = useMemo(
    () => buildBookPages(fbookContentPages),
    [fbookContentPages],
  );

  const ensureBookPagesRendered = useCallback(
    async (pageNumbers: number[]) => {
      const handle = readerHandleRef.current;
      if (!handle) return;
      for (const pageNum of pageNumbers) {
        if (pageNum < 1 || pageNum > handle.totalPages) continue;
        if (renderedRef.current[pageNum] || inFlightRef.current.has(pageNum)) continue;
        inFlightRef.current.add(pageNum);
        try {
          const url = await renderPdfSinglePage(handle.pdf, pageNum, {
            isCover: false,
            tintHex: activeTheme.paperTintHex,
          });
          if (readerHandleRef.current !== handle) return;
          renderedRef.current[pageNum] = url;
          setRenderedBookPages((prev) => (prev[pageNum] ? prev : { ...prev, [pageNum]: url }));
        } catch {
          // Ignore transient cancellation
        } finally {
          inFlightRef.current.delete(pageNum);
        }
      }
    },
    [activeTheme.paperTintHex],
  );

  useEffect(() => {
    if (!activeReader || readerMode !== 'fbook') return;
    const startPage = activeReader.usePage1AsCover ? 2 : 1;
    const center = Math.max(startPage, Math.min(activeReader.totalPages, currentPage + startPage - 1));
    const nearby: number[] = [];
    for (let offset = 0; offset <= 6; offset++) {
      if (center + offset <= activeReader.totalPages) nearby.push(center + offset);
      if (offset > 0 && center - offset >= startPage) nearby.push(center - offset);
    }
    void ensureBookPagesRendered(nearby);
  }, [activeReader, readerMode, currentPage, ensureBookPagesRendered]);

  const bookDimensions = useMemo(
    () =>
      computeBookDimensions(
        viewport.width,
        viewport.height,
        activeReader?.aspectRatio ?? 0.72,
        isFullscreen && readerMode === 'fbook',
      ),
    [viewport.width, viewport.height, activeReader?.aspectRatio, isFullscreen, readerMode],
  );

  const handleFBookPageChange = useCallback(
    (nextIndex: number) => {
      setCurrentPage((prev) => {
        if (prev !== nextIndex && soundEnabled) {
          const isCover =
            prev === 0 ||
            nextIndex === 0 ||
            prev >= flipbookPages.length - 1 ||
            nextIndex >= flipbookPages.length - 1;
          soundEngine.playPageFlip(isCover);
        }
        return nextIndex;
      });
    },
    [soundEnabled, flipbookPages.length],
  );

  // Keyboard arrows & Escape inside 3D FBook mode
  useEffect(() => {
    if (!activeReader || readerMode !== 'fbook') return;
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        bookStageRef.current?.flipNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        bookStageRef.current?.flipPrev();
      } else if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeReader, readerMode, settingsOpen, isFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    setNativeImmersiveFullscreen(next);
    try {
      if (next && !document.fullscreenElement) {
        await (appRootRef.current ?? document.documentElement).requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // App-level immersive fullscreen remains active even in APK WebView or iframe
    }
  }, [isFullscreen]);

  const fbookProgress = useMemo(() => {
    if (flipbookPages.length <= 2 || currentPage <= 0) return 0;
    return Math.min(
      100,
      Math.round((currentPage / Math.max(1, flipbookPages.length - 2)) * 100),
    );
  }, [currentPage, flipbookPages.length]);

  const pageLabel = formatPageLabel(
    currentPage,
    flipbookPages.length,
    bookDimensions.isSpreadMode,
  );

  // ==========================
  // RENDER: ACTIVE PDF OR 3D FBOOK READER
  // ==========================
  if (activeReader) {
    return (
      <div
        ref={appRootRef}
        className="relative flex min-h-screen w-full flex-col overflow-x-hidden"
        style={{ background: tokens.deskBackground, color: tokens.textPrimary }}
      >
        <ThemeBackdrop themeId={themeId} isDark={isDark} customImageUrl={customBgUrl} />
        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 top-16 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium shadow-xl whitespace-nowrap"
            style={{
              backgroundColor: tokens.surfaceBg,
              color: tokens.textPrimary,
              border: `1px solid ${tokens.selectionRing}`,
            }}
          >
            <Check className="h-3.5 w-3.5" style={{ color: tokens.accentText }} />
            <span>{toastMessage}</span>
          </div>
        )}

        {readerMode === 'pdf' ? (
          <NormalPdfViewer
            handle={readerHandleRef.current!}
            tokens={tokens}
            onBack={handleCloseReader}
            onSwitchToFBook={() => void handleSwitchReaderMode('fbook')}
            onExportFBook={() => void handleExportActiveAsFBook()}
          />
        ) : (
          <div className="relative z-10 flex h-screen w-full flex-col overflow-hidden">
            {/* Clean 3D Reader Header (hidden in Fullscreen so book fills the screen) */}
            {!isFullscreen && (
              <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
                <div className="pointer-events-auto flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseReader}
                    aria-label="Back to Notepad"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-medium backdrop-blur-md transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: tokens.surfaceBg,
                      color: tokens.textPrimary,
                      border: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Notes</span>
                  </button>
                  <h1 className="truncate font-serif text-lg font-semibold tracking-wide sm:text-xl">
                    {activeReader.title}
                  </h1>
                </div>

                <div className="pointer-events-auto flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    data-testid="header-fullscreen-btn"
                    onClick={() => void handleToggleFullscreen()}
                    aria-label="Read FBook in full screen"
                    title="Full screen"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl backdrop-blur-md transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: tokens.surfaceBg,
                      color: tokens.textPrimary,
                      border: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Open theme settings"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl backdrop-blur-md transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: tokens.surfaceBg,
                      color: tokens.textPrimary,
                      border: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                </div>
              </header>
            )}

            {/* Minimal Translucent Corner Controls when in Fullscreen */}
            {isFullscreen && (
              <div
                data-testid="fullscreen-overlay-controls"
                className="fixed right-3 top-3 z-40 flex items-center gap-1 rounded-xl border border-white/15 bg-[#14101C]/75 px-1.5 py-1 text-[#F6F1E7] shadow-lg backdrop-blur-md"
              >
                <button
                  type="button"
                  data-testid="fullscreen-prev-btn"
                  onClick={() => bookStageRef.current?.flipPrev()}
                  disabled={currentPage <= 0}
                  aria-label="Previous page"
                  title="Previous page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-1.5 font-mono text-[11px] tabular-nums text-[#EDE5D6] whitespace-nowrap">
                  {pageLabel}
                </span>
                <button
                  type="button"
                  data-testid="fullscreen-next-btn"
                  onClick={() => bookStageRef.current?.flipNext()}
                  disabled={currentPage >= flipbookPages.length - 1}
                  aria-label="Next page"
                  title="Next page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span aria-hidden="true" className="mx-0.5 h-4 w-[1px] bg-white/20" />
                <button
                  type="button"
                  data-testid="exit-fullscreen-btn"
                  onClick={() => void handleToggleFullscreen()}
                  aria-label="Exit fullscreen"
                  title="Exit fullscreen"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-white/15"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>
              </div>
            )}

            <main className="relative flex min-h-0 flex-1 flex-col">
              <BookStage
                ref={bookStageRef}
                bookKey={`reader-${activeReader.bookId}-${themeId}`}
                pages={flipbookPages}
                dimensions={bookDimensions}
                currentPage={currentPage}
                zoom={zoom}
                nightComfort={nightComfort}
                isFullscreen={isFullscreen}
                storyTitle={activeReader.title}
                storySubtitle={activeReader.subtitle}
                authorName={activeReader.author}
                coverImageUrl={activeReader.coverImageUrl}
                renderedPages={renderedBookPages}
                appTheme={activeTheme}
                onPageChange={handleFBookPageChange}
              />
            </main>

            {!isFullscreen && (
              <FloatingToolbar
                pageLabel={pageLabel}
                progressPercent={fbookProgress}
                canGoPrev={currentPage > 0}
                canGoNext={currentPage < flipbookPages.length - 1}
                zoom={zoom}
                soundEnabled={soundEnabled}
                nightComfort={nightComfort}
                isFullscreen={isFullscreen}
                canSwitchToPdf={activeReader.sourceKind === 'pdf' || activeReader.sourceKind === 'note'}
                onPrev={() => bookStageRef.current?.flipPrev()}
                onNext={() => bookStageRef.current?.flipNext()}
                onZoomIn={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
                onZoomOut={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
                onZoomReset={() => setZoom(1)}
                onToggleSound={() => setSoundEnabled((s) => !s)}
                onToggleNightComfort={() => setNightComfort((n) => !n)}
                onExportFBook={() => void handleExportActiveAsFBook()}
                onSwitchToPdf={() => void handleSwitchReaderMode('pdf')}
                onToggleFullscreen={() => void handleToggleFullscreen()}
              />
            )}
          </div>
        )}

        <SettingsModal
          isOpen={settingsOpen}
          activeThemeId={themeId}
          isDark={isDark}
          tokens={tokens}
          customColor={customColor}
          customImageUrl={customBgUrl}
          onSelectTheme={handleSelectTheme}
          onToggleDark={() => setIsDark((d) => !d)}
          onChangeCustomColor={handleChangeCustomColor}
          onUploadCustomImage={(file) => void handleUploadCustomImage(file)}
          onClearCustomImage={handleClearCustomImage}
          onClose={() => setSettingsOpen(false)}
        />

        <ReminderAlarmModal
          note={ringingNote}
          isDark={isDark}
          tokens={tokens}
          onSnooze={handleSnoozeReminder}
          onDismiss={handleDismissReminder}
        />
      </div>
    );
  }

  // ==========================
  // RENDER: NOTEPAD + FILES + 6-THEME WORKSPACE
  // ==========================
  const totalCount = visibleNotes.length + visibleDocuments.length;

  return (
    <div
      ref={appRootRef}
      className="relative min-h-screen w-full overflow-x-hidden pb-24 transition-colors duration-300"
      style={{ background: tokens.deskBackground, color: tokens.textPrimary }}
    >
      <ThemeBackdrop themeId={themeId} isDark={isDark} customImageUrl={customBgUrl} />
      <OfflineIndicator />

      {/* Brief Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium shadow-xl whitespace-nowrap"
          style={{
            backgroundColor: isDark ? '#141216' : '#FFFDF9',
            color: tokens.textPrimary,
            border: `1px solid ${tokens.selectionRing}`,
          }}
        >
          <Check className="h-3.5 w-3.5" style={{ color: tokens.accentText }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Workspace (No Smart Notes header; Search Bar pinned cleanly at very top) */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-3 sm:px-6 sm:pt-4">
        {/* Top Search Bar: [Three-Lines Menu] [Search Input] [+] */}
        <section className="sticky top-3 z-40 mx-auto max-w-3xl">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf,.fbook,application/vnd.fbook"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (chosen) void handleImportDeviceFile(chosen, false);
            }}
          />

          <div
            ref={workspaceMenuRef}
            className="relative flex items-center gap-2 rounded-2xl p-2 shadow-lg backdrop-blur-xl"
            style={{
              backgroundColor: tokens.surfaceBg,
              border: `1px solid ${tokens.borderSubtle}`,
            }}
          >
            {/* Three-Lines Menu Trigger (Import, Settings, Show Filter, Categories) */}
            <button
              type="button"
              data-testid="workspace-menu-btn"
              onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
              aria-expanded={workspaceMenuOpen}
              aria-label="Menu, categories, settings and import"
              title="Menu & Settings"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-opacity hover:opacity-85"
              style={{
                backgroundColor:
                  workspaceMenuOpen || tagFilter !== 'all' || workspaceScope !== 'all'
                    ? tokens.accentBg
                    : tokens.surfaceMutedBg,
                color:
                  workspaceMenuOpen || tagFilter !== 'all' || workspaceScope !== 'all'
                    ? tokens.accentOnAccent
                    : tokens.textPrimary,
                border: `1px solid ${tokens.borderSubtle}`,
              }}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Center Search Input */}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: tokens.textMuted }}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search notes, PDFs, or .fbook..."
                aria-label="Search notes and files"
                className="h-10 w-full rounded-xl pl-9 pr-3 text-sm outline-none focus:ring-2"
                style={{
                  backgroundColor: tokens.surfaceMutedBg,
                  color: tokens.textPrimary,
                  border: `1px solid ${tokens.borderSubtle}`,
                }}
              />
            </div>

            {/* Right-side Plus-only Add Note Button */}
            <button
              type="button"
              data-testid="add-note-btn"
              onClick={() => {
                setWorkspaceMenuOpen(false);
                setEditingNote(null);
                setNoteEditorOpen(true);
              }}
              aria-label="Add Note"
              title="Add Note"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm transition-opacity hover:opacity-90"
              style={{
                backgroundColor: tokens.accentBg,
                color: tokens.accentOnAccent,
              }}
            >
              <Plus className="h-5 w-5" />
            </button>

            {/* Opaque High-Contrast Three-Lines Dropdown Panel */}
            {workspaceMenuOpen && (
              <div
                data-testid="workspace-menu-panel"
                className="absolute left-0 top-[calc(100%+10px)] z-50 w-72 max-w-[calc(100vw-2rem)] rounded-2xl p-4 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.72)]"
                style={{
                  backgroundColor: isDark ? '#141216' : '#FFFDF9',
                  border: `1px solid ${tokens.borderSubtle}`,
                  color: tokens.textPrimary,
                }}
              >
                {/* Import PDF / .fbook */}
                <button
                  type="button"
                  disabled={importBusy}
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: tokens.accentBg,
                    color: tokens.accentOnAccent,
                  }}
                >
                  <FileUp className="h-4 w-4" />
                  <span>{importBusy ? 'Adding...' : 'Import PDF / .fbook'}</span>
                </button>

                {/* Themes & Settings inside Three-Lines Menu */}
                <button
                  type="button"
                  data-testid="menu-settings-btn"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="mt-2.5 flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: tokens.surfaceMutedBg,
                    color: tokens.textPrimary,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Settings className="h-4 w-4" style={{ color: tokens.accentText }} />
                    <span>Settings &amp; Themes</span>
                  </span>
                  <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                    {activeTheme.name}
                  </span>
                </button>

                {/* Set Mood — Open YouTube specifically in Chrome (never YouTube app) so music keeps playing */}
                <a
                  href={resolveYouTubeChromeTarget().url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="menu-set-mood-link"
                  onClick={(e) => {
                    setWorkspaceMenuOpen(false);
                    if (openYouTubeInChromeNative()) {
                      e.preventDefault();
                      showToast('Opening YouTube in Chrome...');
                    }
                  }}
                  className="mt-2 flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: tokens.surfaceMutedBg,
                    color: tokens.textPrimary,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Music className="h-4 w-4" style={{ color: tokens.accentText }} />
                    <span>Set Mood</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 text-[11px]"
                    style={{ color: tokens.textMuted }}
                  >
                    <span>YouTube in Chrome</span>
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </a>

                {/* View Filter */}
                <div
                  className="mt-3.5 pt-3.5"
                  style={{ borderTop: `1px solid ${tokens.borderSubtle}` }}
                >
                  <p className="mb-2 text-[11px] font-medium" style={{ color: tokens.textMuted }}>
                    Show
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['all', 'notes', 'files'] as WorkspaceScope[]).map((scope) => {
                      const active = workspaceScope === scope;
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => setWorkspaceScope(scope)}
                          className="rounded-lg px-2 py-1.5 text-[11px] font-medium capitalize transition-colors whitespace-nowrap"
                          style={{
                            backgroundColor: active ? tokens.accentBg : tokens.surfaceMutedBg,
                            color: active ? tokens.accentOnAccent : tokens.textPrimary,
                          }}
                        >
                          {scope === 'files' ? 'PDF/FBook' : scope}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Categories List */}
                <div
                  className="mt-3.5 pt-3.5"
                  style={{ borderTop: `1px solid ${tokens.borderSubtle}` }}
                >
                  <p className="mb-2 text-[11px] font-medium" style={{ color: tokens.textMuted }}>
                    Categories
                  </p>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'all', label: 'All Categories' },
                        { id: 'work', label: 'Work' },
                        { id: 'personal', label: 'Personal' },
                        { id: 'ideas', label: 'Ideas' },
                        { id: 'reminders', label: 'Reminders' },
                      ] as const
                    ).map((cat) => {
                      const active = tagFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setTagFilter(cat.id);
                            setWorkspaceMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors"
                          style={{
                            backgroundColor: active ? tokens.surfaceMutedBg : 'transparent',
                            color: active ? tokens.accentText : tokens.textPrimary,
                          }}
                        >
                          <span>{cat.label}</span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {importError && (
            <p className="mt-2 text-xs font-medium text-red-500" role="alert">
              {importError}
            </p>
          )}
        </section>

        {/* Quiet Item Count when items exist */}
        {(notes.length > 0 || documents.length > 0) && (
          <div
            className="relative z-10 mt-3 flex items-center justify-end px-1 text-xs"
            style={{ color: tokens.textMuted }}
          >
            <span className="font-mono tabular-nums">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'} · {documents.length}{' '}
              {documents.length === 1 ? 'file' : 'files'}
            </span>
          </div>
        )}

        {/* Unified Notes & Files Grid (no dashboard box shown when empty!) */}
        {totalCount === 0 ? (
          notes.length + documents.length > 0 ? (
            <div
              className="relative z-10 mt-5 flex flex-col items-center justify-center rounded-2xl px-6 py-8 text-center backdrop-blur-md"
              style={{
                backgroundColor: tokens.surfaceBg,
                border: `1px solid ${tokens.borderSubtle}`,
              }}
            >
              <p className="text-sm" style={{ color: tokens.textMuted }}>
                No matching notes or files for this search/filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setTagFilter('all');
                  setWorkspaceScope('all');
                }}
                className="mt-3 rounded-xl px-4 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: tokens.accentBg,
                  color: tokens.accentOnAccent,
                }}
              >
                Show All
              </button>
            </div>
          ) : null
        ) : (
          <div className="relative z-10 mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Stored PDF / .fbook Document Cards */}
            {visibleDocuments.map((doc) => {
              const itemKey = `doc:${doc.id}`;
              return (
                <article
                  key={itemKey}
                  data-testid={`doc-card-${doc.id}`}
                  className="group relative flex flex-col justify-between rounded-2xl p-4 backdrop-blur-md transition-all"
                  style={{
                    backgroundColor: tokens.surfaceBg,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      aria-label={
                        doc.fileKind === 'fbook'
                          ? `Open ${doc.metadata.title} in 3D FBook`
                          : `Open ${doc.metadata.title} as PDF`
                      }
                      onClick={() => handleOpenDocumentCard(doc)}
                      className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: tokens.accentText }}
                      >
                        {doc.fileKind === 'fbook' ? 'FBook Edition' : 'PDF Document'} ·{' '}
                        {doc.metadata.pageCount || 1}{' '}
                        {doc.metadata.pageCount === 1 ? 'page' : 'pages'}
                      </span>
                      <h3 className="mt-1 truncate font-serif text-xl font-semibold">
                        {doc.metadata.title}
                      </h3>
                      <p className="mt-1.5 truncate text-xs" style={{ color: tokens.textMuted }}>
                        {doc.fileName}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteDocument(doc.id)}
                      aria-label={`Delete file ${doc.metadata.title}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-65 transition-opacity hover:opacity-100"
                      style={{ color: tokens.textMuted }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div
                    className="mt-4 flex items-center justify-between gap-2 pt-3"
                    style={{
                      borderTop: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                      {doc.fileKind === 'fbook' ? 'Tap card: 3D FBook' : 'Tap card: PDF View'}
                    </span>

                    <button
                      type="button"
                      data-testid={`open-fbook-doc-${doc.id}`}
                      onClick={() => void openStoredDocInMode(doc, 'fbook')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: tokens.accentBg,
                        color: tokens.accentOnAccent,
                      }}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" />
                      <span>Open as FBook</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Note Cards */}
            {visibleNotes.map((note) => {
              const itemKey = `note:${note.id}`;
              return (
                <article
                  key={itemKey}
                  data-testid={`note-card-${note.id}`}
                  className="group relative flex flex-col justify-between rounded-2xl p-4 backdrop-blur-md transition-all"
                  style={{
                    backgroundColor: tokens.surfaceBg,
                    border: `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      aria-label={`Open note ${note.title}`}
                      onClick={() => handleOpenNoteCard(note)}
                      className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: tokens.accentText }}
                      >
                        {NOTE_TAG_LABELS[note.tag]} · {formatNoteDate(note.date)}
                      </span>
                      <h3 className="mt-1 truncate font-serif text-xl font-semibold">
                        {note.title}
                      </h3>
                      {note.reminderAt && (
                        <p
                          data-testid={`note-reminder-time-${note.id}`}
                          className="mt-1 flex items-center gap-1.5 text-[11px] font-medium tabular-nums"
                          style={{
                            color: note.reminderTriggered ? tokens.textMuted : tokens.accentText,
                          }}
                        >
                          <BellRing className="h-3 w-3 shrink-0" />
                          <span>
                            {note.reminderTriggered
                              ? `Dismissed · ${formatReminderDisplay(note.reminderAt)}`
                              : `Alarm: ${formatReminderDisplay(note.reminderAt)}`}
                          </span>
                        </p>
                      )}
                      <p
                        className="mt-2 line-clamp-3 text-sm leading-relaxed"
                        style={{ color: tokens.textMuted }}
                      >
                        {note.content}
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid={`delete-note-card-${note.id}`}
                      onClick={() => handleDeleteNote(note.id)}
                      aria-label={`Delete note ${note.title}`}
                      title="Delete note"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-65 transition-opacity hover:opacity-100"
                      style={{ color: tokens.textMuted }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div
                    className="mt-4 flex items-center justify-between gap-2 pt-3"
                    style={{
                      borderTop: `1px solid ${tokens.borderSubtle}`,
                    }}
                  >
                    <span className="text-[11px]" style={{ color: tokens.textMuted }}>
                      Tap card: Edit &amp; Export
                    </span>

                    <button
                      type="button"
                      data-testid={`open-fbook-note-${note.id}`}
                      onClick={() => void openNoteInFBook(note)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: tokens.accentBg,
                        color: tokens.accentOnAccent,
                      }}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" />
                      <span>Open as FBook</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom-Center Theme Dialogue Footer (automatically hidden for Shayar theme) */}
      <FooterDialogue themeId={themeId} seed={dialogueSeed} tokens={tokens} />

      {/* First-Time Theme Selection Screen */}
      <FirstTimeThemeModal
        isOpen={showFirstThemePicker}
        isDark={isDark}
        onSelectTheme={handleSelectTheme}
      />

      {/* Settings & Theme Switcher Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        activeThemeId={themeId}
        isDark={isDark}
        tokens={tokens}
        customColor={customColor}
        customImageUrl={customBgUrl}
        onSelectTheme={handleSelectTheme}
        onToggleDark={() => setIsDark((d) => !d)}
        onChangeCustomColor={handleChangeCustomColor}
        onUploadCustomImage={(file) => void handleUploadCustomImage(file)}
        onClearCustomImage={handleClearCustomImage}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Add / Edit / Multi-Format Export Note Modal */}
      <NoteEditorModal
        isOpen={noteEditorOpen}
        editingNote={editingNote}
        themeId={themeId}
        isDark={isDark}
        customImageUrl={customBgUrl}
        tokens={tokens}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
        onNotify={showToast}
        onClose={() => setNoteEditorOpen(false)}
      />

      {/* Ringing Reminder Alarm Dialog */}
      <ReminderAlarmModal
        note={ringingNote}
        isDark={isDark}
        tokens={tokens}
        onSnooze={handleSnoozeReminder}
        onDismiss={handleDismissReminder}
      />
    </div>
  );
}
