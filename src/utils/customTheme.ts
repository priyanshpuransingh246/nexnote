import type { ThemeSurfaceTokens } from '../data/themes';

const CUSTOM_COLOR_KEY = 'noteverse_custom_accent_color';
const CUSTOM_BG_ACTIVE_KEY = 'noteverse_custom_bg_active';
const CUSTOM_BG_LS_FALLBACK_KEY = 'noteverse_custom_bg_dataurl';
const CUSTOM_BG_IDB_NAME = 'noteverse_custom_theme_db';
const CUSTOM_BG_IDB_STORE = 'assets';
const CUSTOM_BG_RECORD_KEY = 'custom-backdrop-v1';

export const PRESET_COLOR_SWATCHES = [
  '#E11D48', // Crimson Rose
  '#D97706', // Amber Gold
  '#059669', // Emerald
  '#0284C7', // Sky Cyan
  '#7C3AED', // Violet
  '#DB2777', // Magenta Pink
] as const;

export function normalizeHexColor(raw: unknown, fallback = '#C07B3C'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex);
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g)
    .toString(16)
    .padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const linear = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

/**
 * Picks crisp white or dark ink so button labels on any custom accent circle remain WCAG readable.
 */
export function computeReadableInkOnColor(hex: string): string {
  const lum = relativeLuminance(hexToRgb(hex));
  return lum > 0.36 ? '#141016' : '#FFFFFF';
}

/**
 * Ensures accent text stays legible against dark or light glass surfaces.
 */
export function computeAccessibleAccentText(hex: string, isDark: boolean): string {
  const rgb = hexToRgb(hex);
  const lum = relativeLuminance(rgb);
  if (isDark && lum < 0.22) {
    // Lift dark saturated colors towards light pastel for dark cards
    return rgbToHex(
      rgb.r + (255 - rgb.r) * 0.42,
      rgb.g + (255 - rgb.g) * 0.42,
      rgb.b + (255 - rgb.b) * 0.42,
    );
  }
  if (!isDark && lum > 0.45) {
    // Deepen bright colors on light paper cards
    return rgbToHex(rgb.r * 0.62, rgb.g * 0.62, rgb.b * 0.62);
  }
  return normalizeHexColor(hex);
}

/**
 * Applies a user-chosen theme accent color over any theme surface token palette.
 */
export function applyCustomAccentToTokens(
  base: ThemeSurfaceTokens,
  customHex: string | null | undefined,
  isDark: boolean,
): ThemeSurfaceTokens {
  if (!customHex) return base;
  const safeHex = normalizeHexColor(customHex);
  const { r, g, b } = hexToRgb(safeHex);
  const accentText = computeAccessibleAccentText(safeHex, isDark);

  return {
    ...base,
    accentBg: safeHex,
    accentText,
    accentOnAccent: computeReadableInkOnColor(safeHex),
    selectionRing: accentText,
    borderSubtle: isDark ? `rgba(${r}, ${g}, ${b}, 0.34)` : `rgba(${r}, ${g}, ${b}, 0.26)`,
  };
}

export function loadSavedCustomColor(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CUSTOM_COLOR_KEY);
    return raw ? normalizeHexColor(raw) : null;
  } catch {
    return null;
  }
}

export function saveCustomColor(hex: string | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (hex) {
      localStorage.setItem(CUSTOM_COLOR_KEY, normalizeHexColor(hex));
    } else {
      localStorage.removeItem(CUSTOM_COLOR_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadCustomBgActive(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(CUSTOM_BG_ACTIVE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveCustomBgActive(active: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_BG_ACTIVE_KEY, active ? 'true' : 'false');
  } catch {
    // ignore
  }
}

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CUSTOM_BG_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CUSTOM_BG_IDB_STORE)) {
        db.createObjectStore(CUSTOM_BG_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Downscales large phone camera photos cleanly to <=1920px JPEG DataURL so
 * custom wallpapers load instantaneously and never choke memory or quota.
 */
export async function processUploadedBackgroundImage(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return rawUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export async function saveCustomBackgroundImage(dataUrl: string): Promise<void> {
  saveCustomBgActive(true);
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openAssetDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_BG_IDB_STORE, 'readwrite');
        tx.objectStore(CUSTOM_BG_IDB_STORE).put(dataUrl, CUSTOM_BG_RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return;
    } catch {
      // Fall back to localStorage below
    }
  }
  try {
    localStorage.setItem(CUSTOM_BG_LS_FALLBACK_KEY, dataUrl);
  } catch {
    // ignore quota
  }
}

export async function loadCustomBackgroundImage(): Promise<string | null> {
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openAssetDb();
      const val = await new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_BG_IDB_STORE, 'readonly');
        const req = tx.objectStore(CUSTOM_BG_IDB_STORE).get(CUSTOM_BG_RECORD_KEY);
        req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (val) return val;
    } catch {
      // Check fallback
    }
  }
  try {
    return localStorage.getItem(CUSTOM_BG_LS_FALLBACK_KEY);
  } catch {
    return null;
  }
}

export async function clearCustomBackgroundImage(): Promise<void> {
  saveCustomBgActive(false);
  if (typeof indexedDB !== 'undefined') {
    try {
      const db = await openAssetDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(CUSTOM_BG_IDB_STORE, 'readwrite');
        tx.objectStore(CUSTOM_BG_IDB_STORE).delete(CUSTOM_BG_RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // ignore
    }
  }
  try {
    localStorage.removeItem(CUSTOM_BG_LS_FALLBACK_KEY);
  } catch {
    // ignore
  }
}
