import React from 'react';
import { pickThemeDialogue, type ThemeId, type ThemeSurfaceTokens } from '../data/themes';

interface FooterDialogueProps {
  themeId: ThemeId;
  seed: number;
  tokens: ThemeSurfaceTokens;
}

/**
 * Bottom-center theme dialogue footer:
 * - Shows a curated famous / emotional / motivational dialogue exclusively from the active theme.
 * - Strictly renders nothing when themeId === 'shayar' ("aur shayar me dialogues mat rakho").
 */
export const FooterDialogue: React.FC<FooterDialogueProps> = ({ themeId, seed, tokens }) => {
  const dialogue = pickThemeDialogue(themeId, seed);
  if (!dialogue) {
    return null;
  }

  return (
    <footer
      data-testid="theme-dialogue-footer"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-4"
    >
      <div
        className="pointer-events-auto max-w-2xl rounded-2xl px-4 py-2 text-center shadow-lg backdrop-blur-md"
        style={{
          backgroundColor: tokens.surfaceBg,
          border: `1px solid ${tokens.borderSubtle}`,
          color: tokens.textPrimary,
        }}
      >
        <p className="font-serif text-sm italic leading-snug sm:text-[15px]">
          “{dialogue.quote}”
        </p>
        <p className="mt-0.5 text-[11px] font-medium" style={{ color: tokens.accentText }}>
          — {dialogue.speaker}
        </p>
      </div>
    </footer>
  );
};
