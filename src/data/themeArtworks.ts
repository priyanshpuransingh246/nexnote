import animeArtwork from '../assets/images/theme_anime_1797486406154.jpg';
import avengersArtwork from '../assets/images/theme_avengers_1797486408906.jpg';
import btsArtwork from '../assets/images/theme_bts_1797486408835.jpg';
import harryPotterArtwork from '../assets/images/theme_harry_potter_1797486405023.jpg';
import shayarArtwork from '../assets/images/theme_shayar_1797486411207.jpg';
import transformersArtwork from '../assets/images/theme_transformers_1797486408523.jpg';
import type { ThemeId } from './themes';

export interface ThemeArtworkMeta {
  imageSrc: string;
  alt: string;
  darkScrim: string;
  lightScrim: string;
}

export const THEME_ARTWORKS: Record<ThemeId, ThemeArtworkMeta> = {
  'harry-potter': {
    imageSrc: harryPotterArtwork,
    alt: 'Hogwarts candlelit stone hall and starry gothic arches',
    darkScrim:
      'linear-gradient(180deg, rgba(16, 11, 22, 0.56) 0%, rgba(16, 11, 22, 0.44) 45%, rgba(12, 8, 18, 0.72) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(248, 241, 227, 0.76) 0%, rgba(245, 236, 218, 0.68) 50%, rgba(240, 228, 204, 0.82) 100%)',
  },
  avengers: {
    imageSrc: avengersArtwork,
    alt: 'Avengers tower overlooking twilight city skyline with quinjets',
    darkScrim:
      'linear-gradient(180deg, rgba(7, 12, 24, 0.52) 0%, rgba(8, 15, 30, 0.42) 48%, rgba(6, 10, 20, 0.72) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(240, 246, 252, 0.76) 0%, rgba(232, 241, 250, 0.68) 50%, rgba(225, 236, 248, 0.82) 100%)',
  },
  bts: {
    imageSrc: btsArtwork,
    alt: 'Purple concert stadium glowing ocean beneath starry aurora sky',
    darkScrim:
      'linear-gradient(180deg, rgba(18, 10, 34, 0.52) 0%, rgba(20, 11, 38, 0.42) 48%, rgba(14, 8, 26, 0.74) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(246, 240, 254, 0.76) 0%, rgba(240, 232, 252, 0.68) 50%, rgba(234, 223, 250, 0.82) 100%)',
  },
  anime: {
    imageSrc: animeArtwork,
    alt: 'Sakura blossom overlook at golden sunset above city mist',
    darkScrim:
      'linear-gradient(180deg, rgba(22, 13, 29, 0.54) 0%, rgba(24, 14, 32, 0.42) 48%, rgba(18, 10, 24, 0.72) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(253, 244, 247, 0.72) 0%, rgba(251, 237, 242, 0.64) 50%, rgba(248, 229, 237, 0.80) 100%)',
  },
  transformers: {
    imageSrc: transformersArtwork,
    alt: 'Cybertron titanium spires and glowing blue energon canyon',
    darkScrim:
      'linear-gradient(180deg, rgba(8, 13, 20, 0.54) 0%, rgba(10, 16, 26, 0.42) 48%, rgba(7, 11, 18, 0.74) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(238, 244, 250, 0.78) 0%, rgba(230, 238, 247, 0.70) 50%, rgba(222, 233, 245, 0.84) 100%)',
  },
  shayar: {
    imageSrc: shayarArtwork,
    alt: 'Vintage wooden veranda with dried autumn leaves and warm brass lantern',
    darkScrim:
      'linear-gradient(180deg, rgba(24, 14, 9, 0.54) 0%, rgba(26, 15, 10, 0.42) 48%, rgba(18, 10, 7, 0.74) 100%)',
    lightScrim:
      'linear-gradient(180deg, rgba(249, 240, 226, 0.74) 0%, rgba(245, 233, 214, 0.66) 50%, rgba(238, 221, 196, 0.82) 100%)',
  },
};
