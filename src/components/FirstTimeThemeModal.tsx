import React from 'react';
import { Sparkles } from 'lucide-react';
import { THEME_ARTWORKS } from '../data/themeArtworks';
import { APP_THEMES, THEME_ORDER, type ThemeId } from '../data/themes';

interface FirstTimeThemeModalProps {
  isOpen: boolean;
  isDark: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
}

export const FirstTimeThemeModal: React.FC<FirstTimeThemeModalProps> = ({
  isOpen,
  isDark,
  onSelectTheme,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-theme-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#15111F]/95 p-6 text-[#F5EFFC] shadow-2xl sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#EAD08B]">
          <Sparkles className="h-4 w-4" />
          <span>Welcome to Nexnote</span>
        </div>

        <h2
          id="first-theme-heading"
          className="mt-2 font-serif text-3xl font-semibold tracking-wide text-white"
        >
          Choose Your Theme
        </h2>
        <p className="mt-1.5 text-sm text-[#C7B8DE]">
          Select a world for your notepad and 3D e-book reader. You can change it anytime from Settings.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {THEME_ORDER.map((id) => {
            const theme = APP_THEMES[id];
            const artwork = THEME_ARTWORKS[id];
            const tokens = isDark ? theme.dark : theme.light;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTheme(id)}
                className="group relative overflow-hidden rounded-2xl border border-white/18 text-left transition-all hover:scale-[1.01] hover:border-white/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EAD08B]"
                style={{
                  background: `linear-gradient(135deg, ${theme.cover.surfaceHighlight}, ${theme.cover.surfaceDeep})`,
                }}
              >
                {/* Live Theme Background Artwork Preview */}
                <div className="relative h-28 w-full overflow-hidden">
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
                        'linear-gradient(180deg, rgba(10, 8, 16, 0.14) 0%, rgba(10, 8, 16, 0.88) 92%)',
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="font-serif text-lg font-semibold leading-tight text-white">
                        {theme.name}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-white/80">
                        {theme.tagline}
                      </p>
                    </div>
                    <span
                      className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/40"
                      style={{ backgroundColor: tokens.selectionRing }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
