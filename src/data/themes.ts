import type { CoverTheme } from '../utils/bookLogic';

export type ThemeId =
  | 'harry-potter'
  | 'avengers'
  | 'bts'
  | 'anime'
  | 'transformers'
  | 'shayar';

export interface ThemeDialogue {
  quote: string;
  speaker: string;
}

export interface ThemeSurfaceTokens {
  deskBackground: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  borderSubtle: string;
  textPrimary: string;
  textMuted: string;
  accentBg: string;
  accentText: string;
  accentOnAccent: string;
  selectionRing: string;
}

export interface AppTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  paperTintHex: string;
  paperBgCss: string;
  paperInkHex: string;
  cover: CoverTheme;
  light: ThemeSurfaceTokens;
  dark: ThemeSurfaceTokens;
  dialogues: ThemeDialogue[];
}

export const THEME_ORDER: ThemeId[] = [
  'harry-potter',
  'avengers',
  'bts',
  'anime',
  'transformers',
  'shayar',
];

export const APP_THEMES: Record<ThemeId, AppTheme> = {
  'harry-potter': {
    id: 'harry-potter',
    name: 'Harry Potter',
    tagline: 'Hogwarts Parchment & Candlelight',
    paperTintHex: '#F3E9D2',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #FAF3E3 0%, #F1E5CA 65%, #E7D6B3 100%)',
    paperInkHex: '#2C1D11',
    cover: {
      id: 'golden',
      label: 'Hogwarts',
      surface: '#4B1825',
      surfaceHighlight: '#672233',
      surfaceDeep: '#2D0E16',
      spineGroove: '#1D080D',
      foilPrimary: '#E8C56E',
      foilMuted: 'rgba(232, 197, 110, 0.62)',
      swatch: '#4B1825',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 20% 15%, rgba(182, 139, 50, 0.14), transparent 45%), linear-gradient(155deg, #F8F2E4 0%, #EFE4CE 100%)',
      surfaceBg: 'rgba(253, 249, 240, 0.88)',
      surfaceMutedBg: 'rgba(242, 232, 211, 0.85)',
      borderSubtle: 'rgba(107, 29, 47, 0.2)',
      textPrimary: '#291B14',
      textMuted: '#6B5647',
      accentBg: '#6B1D2F',
      accentText: '#7D2337',
      accentOnAccent: '#FDF8EE',
      selectionRing: '#B68B32',
    },
    dark: {
      deskBackground:
        'radial-gradient(circle at 18% 16%, rgba(212, 168, 79, 0.14), transparent 42%), radial-gradient(circle at 82% 84%, rgba(124, 34, 56, 0.2), transparent 46%), linear-gradient(155deg, #17121E 0%, #100C16 100%)',
      surfaceBg: 'rgba(24, 18, 34, 0.82)',
      surfaceMutedBg: 'rgba(38, 29, 52, 0.82)',
      borderSubtle: 'rgba(232, 197, 110, 0.25)',
      textPrimary: '#F6EEDB',
      textMuted: '#D6C7AC',
      accentBg: '#B68B32',
      accentText: '#E8C56E',
      accentOnAccent: '#1A1109',
      selectionRing: '#E8C56E',
    },
    dialogues: [
      {
        quote: 'Happiness can be found, even in the darkest of times, if one only remembers to turn on the light.',
        speaker: 'Albus Dumbledore',
      },
      {
        quote: 'It is our choices that show what we truly are, far more than our abilities.',
        speaker: 'Albus Dumbledore',
      },
      {
        quote: 'It does not do to dwell on dreams and forget to live.',
        speaker: 'Albus Dumbledore',
      },
      {
        quote: 'Words are, in my not-so-humble opinion, our most inexhaustible source of magic.',
        speaker: 'Albus Dumbledore',
      },
      {
        quote: 'Working hard is important. But there is something that matters even more: believing in yourself.',
        speaker: 'Harry Potter',
      },
      {
        quote: 'We have all got both light and dark inside us. What matters is the part we choose to act on.',
        speaker: 'Sirius Black',
      },
    ],
  },

  avengers: {
    id: 'avengers',
    name: 'Avengers',
    tagline: 'Stark Horizon & Tactical Steel',
    paperTintHex: '#ECF2FA',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #F8FBFF 0%, #ECF2FA 65%, #DFEAFA 100%)',
    paperInkHex: '#0F1B2D',
    cover: {
      id: 'navy',
      label: 'Avengers',
      surface: '#14233C',
      surfaceHighlight: '#1E355C',
      surfaceDeep: '#0B1424',
      spineGroove: '#060C17',
      foilPrimary: '#60A5FA',
      foilMuted: 'rgba(96, 165, 250, 0.6)',
      swatch: '#14233C',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 82% 14%, rgba(2, 132, 199, 0.12), transparent 44%), linear-gradient(155deg, #F1F5FB 0%, #E3EBF6 100%)',
      surfaceBg: 'rgba(255, 255, 255, 0.88)',
      surfaceMutedBg: 'rgba(234, 240, 249, 0.86)',
      borderSubtle: 'rgba(15, 23, 42, 0.16)',
      textPrimary: '#0F172A',
      textMuted: '#475569',
      accentBg: '#0369A1',
      accentText: '#0369A1',
      accentOnAccent: '#F8FAFC',
      selectionRing: '#0284C7',
    },
    dark: {
      deskBackground:
        'radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.12), transparent 40%), radial-gradient(circle at 86% 80%, rgba(220, 38, 38, 0.14), transparent 42%), linear-gradient(155deg, #0B1222 0%, #070B15 100%)',
      surfaceBg: 'rgba(14, 22, 40, 0.82)',
      surfaceMutedBg: 'rgba(24, 36, 62, 0.84)',
      borderSubtle: 'rgba(56, 189, 248, 0.26)',
      textPrimary: '#EDF4FC',
      textMuted: '#B2C4DA',
      accentBg: '#0284C7',
      accentText: '#38BDF8',
      accentOnAccent: '#FFFFFF',
      selectionRing: '#38BDF8',
    },
    dialogues: [
      {
        quote: 'Part of the journey is the end.',
        speaker: 'Tony Stark',
      },
      {
        quote: 'I can do this all day.',
        speaker: 'Steve Rogers',
      },
      {
        quote: 'No amount of money ever bought a second of time.',
        speaker: 'Tony Stark',
      },
      {
        quote: 'Whatever it takes.',
        speaker: 'Natasha Romanoff & Steve Rogers',
      },
      {
        quote: 'The measure of a person, of a hero, is how well they succeed at being who they are.',
        speaker: 'Frigga',
      },
      {
        quote: "It's not about how much we lost. It's about how much we have left.",
        speaker: 'Tony Stark',
      },
    ],
  },

  bts: {
    id: 'bts',
    name: 'BTS',
    tagline: 'Borahae Velvet & Magic Shop',
    paperTintHex: '#EFE4FC',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #FAF5FF 0%, #F1E7FD 65%, #E7D7FA 100%)',
    paperInkHex: '#2A1647',
    cover: {
      id: 'borahae',
      label: 'Borahae',
      surface: '#2C164C',
      surfaceHighlight: '#3E216B',
      surfaceDeep: '#1B0D31',
      spineGroove: '#120822',
      foilPrimary: '#EAD08B',
      foilMuted: 'rgba(234, 208, 139, 0.6)',
      swatch: '#3A1E66',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 22% 16%, rgba(124, 58, 237, 0.12), transparent 45%), linear-gradient(155deg, #F6F0FD 0%, #ECE1FA 100%)',
      surfaceBg: 'rgba(252, 249, 255, 0.88)',
      surfaceMutedBg: 'rgba(239, 229, 250, 0.86)',
      borderSubtle: 'rgba(109, 40, 217, 0.18)',
      textPrimary: '#24113E',
      textMuted: '#634A87',
      accentBg: '#6D28D9',
      accentText: '#6D28D9',
      accentOnAccent: '#FDFBFF',
      selectionRing: '#8B5CF6',
    },
    dark: {
      deskBackground:
        'radial-gradient(ellipse 65% 60% at 50% 45%, rgba(154, 102, 232, 0.2), transparent 70%), linear-gradient(150deg, #211536 0%, #160E26 50%, #0F091C 100%)',
      surfaceBg: 'rgba(28, 16, 48, 0.82)',
      surfaceMutedBg: 'rgba(42, 24, 70, 0.84)',
      borderSubtle: 'rgba(216, 196, 246, 0.24)',
      textPrimary: '#F5EEFD',
      textMuted: '#D6C4F0',
      accentBg: '#7C3AED',
      accentText: '#EAD08B',
      accentOnAccent: '#FFFFFF',
      selectionRing: '#EAD08B',
    },
    dialogues: [
      {
        quote: "When things get hard, stop for a while and look back and see how far you've come.",
        speaker: 'V (Kim Taehyung)',
      },
      {
        quote: 'Even when this rain stops, when clouds go away, I stand here, just the same.',
        speaker: 'RM',
      },
      {
        quote: "Live your life. It's yours anyway. Don't try too hard. It's okay to lose.",
        speaker: 'BTS — Fire',
      },
      {
        quote: "Never give up on a dream that you've been chasing almost your whole life.",
        speaker: 'Park Jimin',
      },
      {
        quote: "Effort makes you. You will regret someday if you don't do your best now.",
        speaker: 'Jeon Jungkook',
      },
      {
        quote: 'Please use me, please use BTS to love yourself.',
        speaker: 'RM — Love Yourself',
      },
    ],
  },

  anime: {
    id: 'anime',
    name: 'Anime',
    tagline: 'Sakura Dusk & Golden Hour',
    paperTintHex: '#FCEEF3',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #FFF8FA 0%, #FCEEF3 65%, #F8E0E9 100%)',
    paperInkHex: '#2E1626',
    cover: {
      id: 'rose',
      label: 'Sakura Dusk',
      surface: '#51203B',
      surfaceHighlight: '#6E2C50',
      surfaceDeep: '#331224',
      spineGroove: '#210A16',
      foilPrimary: '#F5C9DA',
      foilMuted: 'rgba(245, 201, 218, 0.62)',
      swatch: '#51203B',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 80% 18%, rgba(236, 72, 153, 0.12), transparent 45%), radial-gradient(circle at 18% 82%, rgba(245, 158, 11, 0.1), transparent 42%), linear-gradient(155deg, #FDF5F7 0%, #F9E8EE 100%)',
      surfaceBg: 'rgba(255, 252, 253, 0.88)',
      surfaceMutedBg: 'rgba(249, 235, 240, 0.86)',
      borderSubtle: 'rgba(190, 24, 93, 0.18)',
      textPrimary: '#2D1623',
      textMuted: '#754E63',
      accentBg: '#BE185D',
      accentText: '#BE185D',
      accentOnAccent: '#FFF8FA',
      selectionRing: '#EC4899',
    },
    dark: {
      deskBackground:
        'radial-gradient(circle at 82% 20%, rgba(244, 114, 182, 0.16), transparent 42%), radial-gradient(circle at 16% 80%, rgba(251, 191, 36, 0.1), transparent 40%), linear-gradient(155deg, #1B1224 0%, #130C1B 100%)',
      surfaceBg: 'rgba(32, 20, 44, 0.82)',
      surfaceMutedBg: 'rgba(48, 31, 64, 0.84)',
      borderSubtle: 'rgba(244, 114, 182, 0.26)',
      textPrimary: '#FCEEF4',
      textMuted: '#E0C3D4',
      accentBg: '#DB2777',
      accentText: '#F472B6',
      accentOnAccent: '#FFFFFF',
      selectionRing: '#F472B6',
    },
    dialogues: [
      {
        quote: 'Hard work betrays none, but dreams betray many.',
        speaker: 'Hachiman Hikigaya',
      },
      {
        quote: "If you don't take risks, you can't create a future.",
        speaker: 'Monkey D. Luffy',
      },
      {
        quote: 'Push through the pain. Giving up hurts more.',
        speaker: 'Vegeta',
      },
      {
        quote: 'No matter how deep the night, it always turns to day, eventually.',
        speaker: 'Brook',
      },
      {
        quote: "The world isn't perfect. But it's there for us, doing the best it can.",
        speaker: 'Roy Mustang',
      },
      {
        quote: "Whatever you lose, you'll find it again. But what you throw away you'll never get back.",
        speaker: 'Kenshin Himura',
      },
    ],
  },

  transformers: {
    id: 'transformers',
    name: 'Transformers Prime',
    tagline: 'Cybertron Energon & Titanium',
    paperTintHex: '#E9F2FA',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #F6FAFF 0%, #E9F2FA 65%, #DCE8F6 100%)',
    paperInkHex: '#101B28',
    cover: {
      id: 'proof',
      label: 'Cybertron',
      surface: '#16202C',
      surfaceHighlight: '#223244',
      surfaceDeep: '#0C1219',
      spineGroove: '#060A0F',
      foilPrimary: '#38BDF8',
      foilMuted: 'rgba(56, 189, 248, 0.62)',
      swatch: '#16202C',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 18% 18%, rgba(29, 78, 216, 0.1), transparent 44%), radial-gradient(circle at 86% 80%, rgba(220, 38, 38, 0.08), transparent 40%), linear-gradient(155deg, #EEF3F8 0%, #DFE8F2 100%)',
      surfaceBg: 'rgba(250, 252, 255, 0.88)',
      surfaceMutedBg: 'rgba(230, 238, 247, 0.86)',
      borderSubtle: 'rgba(29, 78, 216, 0.2)',
      textPrimary: '#0F1824',
      textMuted: '#47596E',
      accentBg: '#1D4ED8',
      accentText: '#1D4ED8',
      accentOnAccent: '#FFFFFF',
      selectionRing: '#2563EB',
    },
    dark: {
      deskBackground:
        'radial-gradient(circle at 18% 18%, rgba(56, 189, 248, 0.14), transparent 42%), radial-gradient(circle at 85% 82%, rgba(239, 68, 68, 0.13), transparent 42%), linear-gradient(155deg, #0D141C 0%, #080C12 100%)',
      surfaceBg: 'rgba(16, 25, 36, 0.82)',
      surfaceMutedBg: 'rgba(26, 40, 58, 0.84)',
      borderSubtle: 'rgba(56, 189, 248, 0.25)',
      textPrimary: '#E8F0F8',
      textMuted: '#AEBFD4',
      accentBg: '#0284C7',
      accentText: '#38BDF8',
      accentOnAccent: '#FFFFFF',
      selectionRing: '#38BDF8',
    },
    dialogues: [
      {
        quote: 'Freedom is the right of all sentient beings.',
        speaker: 'Optimus Prime',
      },
      {
        quote: 'Fate rarely calls upon us at a moment of our choosing.',
        speaker: 'Optimus Prime',
      },
      {
        quote: "In the end, it's not about what we've lost, it's about what we fight to protect.",
        speaker: 'Optimus Prime',
      },
      {
        quote: 'Even the smallest spark can ignite the greatest change.',
        speaker: 'Optimus Prime',
      },
      {
        quote: 'Honor to the end.',
        speaker: 'Optimus Prime',
      },
      {
        quote: 'Sometimes even the wisest of men and machines can be in error.',
        speaker: 'Optimus Prime',
      },
    ],
  },

  shayar: {
    id: 'shayar',
    name: 'Shayar',
    tagline: 'Sookhe Patte & Khizaan Diary',
    paperTintHex: '#F5E8D4',
    paperBgCss: 'radial-gradient(ellipse 85% 75% at 50% 18%, #FCF6EC 0%, #F4E6D0 65%, #EAD6B8 100%)',
    paperInkHex: '#342016',
    cover: {
      id: 'golden',
      label: 'Khizaan',
      surface: '#4E2B19',
      surfaceHighlight: '#6B3B23',
      surfaceDeep: '#311A0E',
      spineGroove: '#1F0F07',
      foilPrimary: '#E5BC74',
      foilMuted: 'rgba(229, 188, 116, 0.62)',
      swatch: '#4E2B19',
    },
    light: {
      deskBackground:
        'radial-gradient(circle at 20% 16%, rgba(192, 115, 58, 0.16), transparent 45%), radial-gradient(circle at 82% 84%, rgba(166, 75, 42, 0.12), transparent 45%), linear-gradient(155deg, #F7EEE1 0%, #EBDCBE 100%)',
      surfaceBg: 'rgba(253, 248, 239, 0.88)',
      surfaceMutedBg: 'rgba(241, 226, 202, 0.86)',
      borderSubtle: 'rgba(140, 68, 35, 0.22)',
      textPrimary: '#342016',
      textMuted: '#735342',
      accentBg: '#9A4324',
      accentText: '#9A4324',
      accentOnAccent: '#FDF7EE',
      selectionRing: '#C07B3C',
    },
    dark: {
      deskBackground:
        'radial-gradient(circle at 22% 18%, rgba(212, 134, 72, 0.15), transparent 44%), radial-gradient(circle at 84% 80%, rgba(154, 67, 36, 0.16), transparent 44%), linear-gradient(155deg, #1E130D 0%, #130B07 100%)',
      surfaceBg: 'rgba(34, 21, 14, 0.82)',
      surfaceMutedBg: 'rgba(50, 32, 22, 0.84)',
      borderSubtle: 'rgba(224, 166, 102, 0.26)',
      textPrimary: '#F5E8D6',
      textMuted: '#D6BE9F',
      accentBg: '#B85D32',
      accentText: '#E8B16D',
      accentOnAccent: '#FDF7EE',
      selectionRing: '#E8B16D',
    },
    // Strictly empty as requested by user: "aur shayar me dialogues mat rakho"
    dialogues: [],
  },
};

export function isValidThemeId(value: string | null | undefined): value is ThemeId {
  return Boolean(value && value in APP_THEMES);
}

/**
 * Picks a theme-exclusive dialogue for the footer on each app open.
 * Strictly returns null for Shayar so no dialogues appear there.
 */
export function pickThemeDialogue(themeId: ThemeId, randomValue = Math.random()): ThemeDialogue | null {
  const theme = APP_THEMES[themeId];
  if (!theme || theme.dialogues.length === 0) {
    return null;
  }
  const normalized = Number.isFinite(randomValue) ? Math.abs(randomValue) % 1 : 0;
  const idx = Math.floor(normalized * theme.dialogues.length) % theme.dialogues.length;
  return theme.dialogues[idx];
}
