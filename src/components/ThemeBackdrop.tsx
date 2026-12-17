import React from 'react';
import { THEME_ARTWORKS } from '../data/themeArtworks';
import type { ThemeId } from '../data/themes';

interface ThemeBackdropProps {
  themeId: ThemeId;
  isDark?: boolean;
  customImageUrl?: string | null;
}

/**
 * Full-bleed atmospheric background artwork for each of the 6 worlds OR a user's
 * custom uploaded background image, layered behind a measured contrast scrim.
 */
export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({
  themeId,
  isDark = true,
  customImageUrl = null,
}) => {
  const artwork = THEME_ARTWORKS[themeId];
  const activeSrc = customImageUrl || artwork.imageSrc;
  const activeAlt = customImageUrl ? 'Custom theme background image' : artwork.alt;
  const activeScrim = customImageUrl
    ? isDark
      ? 'linear-gradient(180deg, rgba(10, 10, 14, 0.56) 0%, rgba(8, 8, 12, 0.42) 50%, rgba(8, 8, 12, 0.72) 100%)'
      : 'linear-gradient(180deg, rgba(255, 252, 248, 0.62) 0%, rgba(255, 252, 248, 0.44) 50%, rgba(255, 252, 248, 0.72) 100%)'
    : isDark
      ? artwork.darkScrim
      : artwork.lightScrim;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Full-bleed scene or custom user photo */}
      <img
        key={customImageUrl ? 'custom-bg' : themeId}
        src={activeSrc}
        alt={activeAlt}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center transition-opacity duration-500"
      />

      {/* Measured contrast scrim paired cleanly to Dark or Light mode */}
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{ background: activeScrim }}
      />

      {/* Subtle tactile paper grain overlay */}
      <div className="paper-grain absolute inset-0 opacity-35" />

      {/* Extra gentle drifting autumn leaves on top of Shayar khizaan veranda (when no custom photo overrides it) */}
      {!customImageUrl && themeId === 'shayar' && (
        <>
          <svg
            viewBox="0 0 120 120"
            className="leaf-drift absolute left-2 top-20 h-20 w-20 text-[#D97736]/30"
            fill="currentColor"
          >
            <path d="M60 8C48 26 28 32 18 52c14 2 24 8 30 18-12 6-22 16-24 30 14-8 26-10 36-4 10-6 22-4 36 4-2-14-12-24-24-30 6-10 16-16 30-18C92 32 72 26 60 8Z" />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="leaf-drift absolute right-10 bottom-20 h-16 w-16 text-[#E29A50]/28"
            style={{ animationDelay: '3s' }}
            fill="currentColor"
          >
            <path d="M40 8C31 20 19 25 12 40c9 2 16 6 20 12-8 4-14 11-15 20 9-5 17-6 23-2 6-4 14-3 23 2-1-9-7-16-15-20 4-6 11-10 20-12C61 25 49 20 40 8Z" />
          </svg>
        </>
      )}
    </div>
  );
};
