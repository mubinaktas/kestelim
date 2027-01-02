import type { MenuKey } from '../nav/menu.ts';
import { isPicture } from './pictures.ts';

/** Sections of the citizen app edited on "Uygulama içeriği" (K-276); the API's enum AppContentSection. */
export const APP_SECTIONS = ['ASK', 'LIFE', 'PLACE', 'SIGHT', 'TOUR', 'PHOTO', 'SUPPORT', 'COURSE', 'SPORT', 'JOB', 'HALL', 'PROJECT', 'ANIMAL', 'BUS', 'DAY', 'MANAGEMENT', 'MARTYR', 'FAQ', 'NEWS', 'PLAN', 'TENDER', 'VIDEO', 'PAGE'] as const;
export type AppSection = (typeof APP_SECTIONS)[number];
export const isAppSection = (v: string): v is AppSection => (APP_SECTIONS as readonly string[]).includes(v);

export type AppContentItem = {
  id: string;
  key: string | null;
  section: AppSection;
  title: string;
  body: string;
  imageUrl: string | null;
  phone: string | null;
  links: string | null;
  keywords: string | null;
  place: string | null;
  startsOn: string | null;
  endsOn: string | null;
  sortOrder: number;
  source: string;
  sourceCheckedOn: string;
  active: boolean;
};
export type AppContentPage = { total: number; items: AppContentItem[]; sections: { section: AppSection; total: number; hidden: number }[] };

/** The app reads these from the municipality's own sites, so they start empty here; the page each is kept up to date on. */
export const SITE_PAGES: Partial<Record<AppSection, string>> = {
  SPORT: 'https://www.kestelbelediyespor.com',
  HALL: 'https://www.kestel.bel.tr/rezervasyon',
  PROJECT: 'https://www.kesteledeger.com/tr/projelerimiz',
  ANIMAL: 'https://sahiplen.kestel.bel.tr/tr',
  MANAGEMENT: 'https://www.kestel.bel.tr/mudurlukler',
  MARTYR: 'https://www.kestel.bel.tr/sehitlerimiz',
  FAQ: 'https://www.kestel.bel.tr/sss',
  NEWS: 'https://www.kestel.bel.tr/haberler',
  PLAN: 'https://www.kestel.bel.tr/imarplanlari',
  TENDER: 'https://www.kestel.bel.tr/ihale-kategorileri',
  VIDEO: 'https://www.kestel.bel.tr/videolarkategori',
  PAGE: 'https://www.kestel.bel.tr',
};

export type AppContentProblem = 'TITLE' | 'BODY' | 'IMAGE' | 'PHOTO' | 'LINKS' | 'DATES' | 'DAY';

/** The API's rule: "Text | address" on every line. */
const LINK = /^[^|]{1,200} \| (https:\/\/[^\s"'<>]+|tel:[0-9+() -]{3,20}|w\/[^\s"'<>]+|pay)$/;
export const linesOf = (v: string) => v.split('\n').map((l) => l.trim()).filter(Boolean);

export function checkAppContent(v: { section: string; title: string; body: string; imageUrl: string; links: string; startsOn: string; endsOn: string }): AppContentProblem | null {
  if (v.title.length < 2) return 'TITLE';
  if (v.body.length < 2) return 'BODY';
  if (v.imageUrl && !isPicture(v.imageUrl)) return 'IMAGE';
  if (v.section === 'PHOTO' && !v.imageUrl) return 'PHOTO';
  if (!linesOf(v.links).every((l) => LINK.test(l))) return 'LINKS';
  if (v.section === 'DAY' && !v.startsOn) return 'DAY';
  if (v.endsOn && (!v.startsOn || v.endsOn < v.startsOn)) return 'DATES';
  return null;
}

/**
 * Where the panel looks after each screen of the app (names of `Routes` in the app's WebShell.kt). app-parity.test.ts compares it with
 * the app, so a new screen there cannot be forgotten here. A string says why there is nothing to edit.
 */
export const APP_SCREENS: Record<string, MenuKey | AppSection | AppSection[] | { none: string }> = {
  ALERTS: 'notifications',
  REQUEST: 'complaints',
  REQUEST_AT: 'complaints',
  SENT: { none: 'the citizen’s own requests on the phone' },
  PHONES: 'contacts',
  EMERGENCY: 'contacts',
  FAQ: 'FAQ',
  AFAD: 'poi',
  CITY_MAP: 'poi',
  CITY_MAP_AT: 'poi',
  DIRECTORATES: 'MANAGEMENT',
  MAYOR: 'MANAGEMENT',
  MAYOR_PHOTOS: 'MANAGEMENT',
  ORG_CHART: 'MANAGEMENT',
  MUKHTARS: 'neighborhoods',
  PUBLIC_SPOTS: 'VIDEO',
  GALLERY: 'PHOTO',
  HALLS: 'HALL',
  LIBRARY: 'library',
  EVENTS: 'events',
  PROJECTS: 'PROJECT',
  ANIMALS: 'ANIMAL',
  PHARMACIES: 'pharmacies',
  BOOKINGS: 'appointments',
  SPORTS: 'SPORT',
  COURSES: 'COURSE',
  JOBS: 'JOB',
  SUPPORT: 'SUPPORT',
  LIFE: 'LIFE',
  LIFE_TOPIC: 'LIFE',
  ASK: 'ASK',
  TOURISM_MAP: 'SIGHT',
  PLACE: 'PLACE',
  MY_PLACE: 'PLACE',
  TOURS: 'TOUR',
  VISITED: { none: 'the citizen’s own list on the phone' },
  TRANSPORT: 'BUS',
  MARTYRS: 'MARTYR',
  MARKETS: 'markets',
  DAYS: 'DAY',
  NEWS: ['NEWS', 'PLAN', 'TENDER'],
  PAGE: 'PAGE',
  WEATHER: { none: 'live from the weather service' },
  PRAYERS: { none: 'live, calculated' },
  QUAKES: { none: 'live from the quake service' },
  QUICK_EDIT: { none: 'the citizen’s own shortcuts' },
  SAVED: { none: 'the citizen’s own list on the phone' },
  ABOUT: { none: 'about the app itself' },
  SEARCH: { none: 'searches the other screens' },
};
