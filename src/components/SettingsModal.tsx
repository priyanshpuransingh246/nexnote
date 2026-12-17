import React, { useRef } from 'react';
import { Check, ImagePlus, Moon, Palette, RotateCcw, Sun, Trash2, X } from 'lucide-react';
import { THEME_ARTWORKS } from '../data/themeArtworks';
import { APP_THEMES, THEME_ORDER, type ThemeId, type ThemeSurfaceTokens } from '../data/themes';
import { PRESET_COLOR_SWATCHES } from '../utils/customTheme';

interface SettingsModalProps {
  isOpen: boolean;
  activeThemeId: ThemeId;
  isDark: boolean;
  tokens: ThemeSurfaceTokens;
  customColor: string | null;
  customImageUrl: string | null;
  onSelectTheme: (themeId: ThemeId) => void;
  onToggleDark: () => void;
  onChangeCustomColor: (hex: string | null) => void;
  onUploadCustomImage: (file: File) => void;
  onClearCustomImage: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  activeThemeId,
  isDark,
  tokens,
  customColor,
  customImageUrl,
  onSelectTheme,
  onToggleDark,
  onChangeCustomColor,
  onUploadCustomImage,
  onClearCustomImage,
  onClose,
}) => {
  const bgFileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const currentCircleColor = customColor ?? tokens.accentBg;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 shadow-2xl sm:p-7"
        style={{
          backgroundColor: isDark ? '#15121B' : '#FFFDF9',
          color: tokens.textPrimary,
          border: `1px solid ${tokens.borderSubtle}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="settings-modal-title" className="font-serif text-2xl font-semibold">
              Settings &amp; Themes
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: tokens.textMuted }}>
              Choose a world theme, upload your own wallpaper, or pick any theme color.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl transition-opacity hover:opacity-80"
            style={{ backgroundColor: tokens.surfaceMutedBg, color: tokens.textPrimary }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Light / Dark Appearance */}
        <div
          className="mt-5 flex items-center justify-between rounded-2xl p-4"
          style={{
            backgroundColor: tokens.surfaceMutedBg,
            border: `1px solid ${tokens.borderSubtle}`,
          }}
        >
          <div>
            <p className="text-sm font-medium">Appearance Mode</p>
            <p className="text-xs" style={{ color: tokens.textMuted }}>
              {isDark ? 'Dark mode active' : 'Light mode active'}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tokens.accentBg,
              color: tokens.accentOnAccent,
            }}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        {/* Custom Theme: Custom Background Image + Theme Color Circle */}
        <div
          className="mt-4 rounded-2xl p-4"
          style={{
            backgroundColor: tokens.surfaceMutedBg,
            border: `1px solid ${tokens.borderSubtle}`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" style={{ color: tokens.accentText }} />
              <p className="text-sm font-semibold">Custom Theme</p>
            </div>
            {(customColor || customImageUrl) && (
              <button
                type="button"
                onClick={() => {
                  onChangeCustomColor(null);
                  onClearCustomImage();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium hover:opacity-80"
                style={{ color: tokens.accentText }}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Custom</span>
              </button>
            )}
          </div>

          {/* Theme Color Circle Picker */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium">Theme Color Circle</p>
              <p className="text-[11px]" style={{ color: tokens.textMuted }}>
                Tap the circle to pick any theme accent color
              </p>
            </div>

            <div className="flex items-center gap-2">
              {/* Quick circular presets */}
              {PRESET_COLOR_SWATCHES.map((swatch) => {
                const selected = customColor?.toUpperCase() === swatch;
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Select color ${swatch}`}
                    onClick={() => onChangeCustomColor(swatch)}
                    className="h-7 w-7 rounded-full transition-transform hover:scale-110"
                    style={{
                      backgroundColor: swatch,
                      boxShadow: selected ? `0 0 0 2px ${isDark ? '#15121B' : '#FFFDF9'}, 0 0 0 4px ${swatch}` : 'none',
                    }}
                  />
                );
              })}

              {/* Full Spectrum Color Circle Input */}
              <label
                className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full p-[3px] shadow-md transition-transform hover:scale-105"
                title="Open Theme Color Circle Picker"
                style={{
                  background:
                    'conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #06b6d4, #6366f1, #ec4899, #ef4444)',
                }}
              >
                <span
                  className="h-full w-full rounded-full border-2 border-black/30"
                  style={{ backgroundColor: currentCircleColor }}
                />
                <input
                  type="color"
                  data-testid="custom-color-circle-input"
                  aria-label="Pick any custom theme color"
                  value={currentCircleColor}
                  onChange={(e) => onChangeCustomColor(e.target.value)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* Custom Background Photo Upload */}
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3.5"
            style={{ borderTop: `1px solid ${tokens.borderSubtle}` }}
          >
            <input
              ref={bgFileRef}
              type="file"
              accept="image/*"
              data-testid="custom-bg-upload-input"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) onUploadCustomImage(file);
              }}
            />

            <div className="flex min-w-0 items-center gap-3">
              {customImageUrl ? (
                <img
                  src={customImageUrl}
                  alt="Custom theme wallpaper"
                  className="h-12 w-16 shrink-0 rounded-xl object-cover shadow-sm"
                  style={{ border: `1px solid ${tokens.selectionRing}` }}
                />
              ) : (
                <div
                  className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: tokens.surfaceBg,
                    border: `1px dashed ${tokens.borderSubtle}`,
                  }}
                >
                  <ImagePlus className="h-5 w-5" style={{ color: tokens.textMuted }} />
                </div>
              )}

              <div className="min-w-0">
                <p className="text-xs font-medium">Custom Background Image</p>
                <p className="truncate text-[11px]" style={{ color: tokens.textMuted }}>
                  {customImageUrl ? 'Your custom photo is active' : 'Set any photo from your device'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="custom-bg-upload-btn"
                onClick={() => bgFileRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{
                  backgroundColor: tokens.accentBg,
                  color: tokens.accentOnAccent,
                }}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{customImageUrl ? 'Change Photo' : 'Choose Image'}</span>
              </button>

              {customImageUrl && (
                <button
                  type="button"
                  data-testid="custom-bg-remove-btn"
                  onClick={onClearCustomImage}
                  aria-label="Remove custom background image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-red-500 transition-colors hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 6 Themes Grid with Live World Artworks */}
        <div className="mt-5">
          <p className="mb-3 text-xs font-medium" style={{ color: tokens.textMuted }}>
            World Themes
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {THEME_ORDER.map((id) => {
              const theme = APP_THEMES[id];
              const artwork = THEME_ARTWORKS[id];
              const active = id === activeThemeId && !customImageUrl;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTheme(id)}
                  aria-pressed={active}
                  className="group relative overflow-hidden rounded-2xl text-left transition-all"
                  style={{
                    background: `linear-gradient(135deg, ${theme.cover.surfaceHighlight}, ${theme.cover.surfaceDeep})`,
                    border: active
                      ? `2px solid ${tokens.selectionRing}`
                      : `1px solid ${tokens.borderSubtle}`,
                  }}
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <img
                      src={artwork.imageSrc}
                      alt={artwork.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(10, 8, 16, 0.16) 0%, rgba(10, 8, 16, 0.88) 92%)',
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-tight text-white">
                          {theme.name}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/80">
                          {theme.tagline}
                        </p>
                      </div>
                      {active && (
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: tokens.selectionRing, color: '#14101C' }}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
