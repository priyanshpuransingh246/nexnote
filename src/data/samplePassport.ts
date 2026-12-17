import btsSpringSeoul from '../assets/images/bts_spring_seoul_1797344611806.jpg';
import btsStageTrio from '../assets/images/bts_stage_trio_1797344608837.jpg';
import btsVocalQuartet from '../assets/images/bts_vocal_quartet_1797344609343.jpg';

export interface BtsDeskCard {
  id: string;
  member: string;
  fullName: string;
  role: string;
  eraTag: string;
  quote: string;
  side: 'left' | 'right';
  tiltClass: string;
  imageUrl: string;
  imagePosition: string;
  cropOrigin: string;
  cropScale: number;
  accentHex: string;
}

export const BTS_DESK_CARDS: BtsDeskCard[] = [
  {
    id: 'rm',
    member: 'RM',
    fullName: 'Kim Namjoon',
    role: 'Leader · Lyricist',
    eraTag: 'Indigo · 1994',
    quote: 'Speak yourself, and let every quiet thought become a beacon.',
    side: 'left',
    tiltClass: '-rotate-[4deg]',
    imageUrl: btsStageTrio,
    imagePosition: '50% 24%',
    cropOrigin: '52% 20%',
    cropScale: 2.35,
    accentHex: '#6E85B7',
  },
  {
    id: 'jin',
    member: 'Jin',
    fullName: 'Kim Seokjin',
    role: 'Vocalist · Silver Voice',
    eraTag: 'Astronaut · 1992',
    quote: 'You are my universe, shining softly across every mile.',
    side: 'left',
    tiltClass: 'rotate-[3deg]',
    imageUrl: btsVocalQuartet,
    imagePosition: '18% 36%',
    cropOrigin: '16% 32%',
    cropScale: 2.75,
    accentHex: '#D88BA8',
  },
  {
    id: 'suga',
    member: 'SUGA',
    fullName: 'Min Yoongi',
    role: 'Rapper · Producer',
    eraTag: 'D-Day · 1993',
    quote: 'Future’s gonna be okay — every scar turns into rhythm.',
    side: 'left',
    tiltClass: '-rotate-[2.5deg]',
    imageUrl: btsStageTrio,
    imagePosition: '22% 24%',
    cropOrigin: '19% 21%',
    cropScale: 2.4,
    accentHex: '#9C82C4',
  },
  {
    id: 'jhope',
    member: 'j-hope',
    fullName: 'Jung Hoseok',
    role: 'Main Dancer · Rapper',
    eraTag: 'Hope · 1994',
    quote: 'You are my hope, I am your hope — dance through the dawn.',
    side: 'left',
    tiltClass: 'rotate-[3.5deg]',
    imageUrl: btsStageTrio,
    imagePosition: '80% 26%',
    cropOrigin: '82% 24%',
    cropScale: 2.45,
    accentHex: '#E0A85B',
  },
  {
    id: 'jimin',
    member: 'Jimin',
    fullName: 'Park Jimin',
    role: 'Lead Vocal · Dancer',
    eraTag: 'Muse · 1995',
    quote: 'Never mind the gravity — move like light across the stage.',
    side: 'right',
    tiltClass: 'rotate-[4deg]',
    imageUrl: btsVocalQuartet,
    imagePosition: '39% 40%',
    cropOrigin: '38% 39%',
    cropScale: 2.85,
    accentHex: '#E5B95C',
  },
  {
    id: 'v',
    member: 'V',
    fullName: 'Kim Taehyung',
    role: 'Baritone · Visual',
    eraTag: 'Layover · 1995',
    quote: 'Borahae — I will trust and love you for a long time.',
    side: 'right',
    tiltClass: '-rotate-[3deg]',
    imageUrl: btsVocalQuartet,
    imagePosition: '61% 36%',
    cropOrigin: '62% 33%',
    cropScale: 2.75,
    accentHex: '#9A6CE0',
  },
  {
    id: 'jungkook',
    member: 'Jung Kook',
    fullName: 'Jeon Jungkook',
    role: 'Main Vocal · Golden',
    eraTag: 'Golden · 1997',
    quote: 'Seven days a week, standing next to the music we built.',
    side: 'right',
    tiltClass: 'rotate-[2.5deg]',
    imageUrl: btsVocalQuartet,
    imagePosition: '82% 37%',
    cropOrigin: '84% 35%',
    cropScale: 2.8,
    accentHex: '#C59A4B',
  },
  {
    id: 'army',
    member: 'Borahae',
    fullName: 'Spring Day · Seoul',
    role: 'ARMY Archive',
    eraTag: 'Forever 7',
    quote: 'Past the end of the cold winter, until the spring day comes again.',
    side: 'right',
    tiltClass: '-rotate-[3.5deg]',
    imageUrl: btsSpringSeoul,
    imagePosition: '50% 42%',
    cropOrigin: '50% 42%',
    cropScale: 1,
    accentHex: '#C291E8',
  },
];
