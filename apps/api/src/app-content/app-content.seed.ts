import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PrismaClient } from '../generated/prisma/client';
import type { AppContentSection } from '../generated/prisma/enums';

/** One entry of prisma/seed/app-content.json, written by the app's own test PanelContentTest. */
export interface AppContentSeed {
  key: string;
  section: AppContentSection;
  title: string;
  body: string;
  imageUrl?: string;
  phone?: string;
  links?: string;
  keywords?: string;
  place?: string;
  startsOn?: string;
  endsOn?: string;
  /** Where it was read, when not in the app itself. */
  source?: string;
}

export const SEED_FILE = join(__dirname, '../../prisma/seed/app-content.json');
const SOURCE = 'KESTELİM uygulaması; kaynakları docs/KARARLAR.md içinde (K-276)';
const CHECKED_ON = new Date('2026-12-28T00:00:00Z');

export async function readSeed(file = SEED_FILE): Promise<AppContentSeed[]> {
  return JSON.parse(await readFile(file, 'utf8')) as AppContentSeed[];
}

/** Puts in what is missing. An entry that is there already is left alone: somebody may have changed it in the panel. */
export async function seedAppContent(prisma: PrismaClient, entries: readonly AppContentSeed[], { checkedOn = CHECKED_ON } = {}): Promise<{ added: number; kept: number }> {
  const place = new Map<string, number>();
  const { count } = await prisma.appContentItem.createMany({
    skipDuplicates: true,
    data: entries.map(({ startsOn, endsOn, ...e }) => {
      const n = (place.get(e.section) ?? 0) + 10;
      place.set(e.section, n);
      const date = (d?: string) => (d ? new Date(`${d}T00:00:00Z`) : null);
      return { ...e, startsOn: date(startsOn), endsOn: date(endsOn), sortOrder: n, source: e.source ?? SOURCE, sourceCheckedOn: checkedOn };
    }),
  });
  return { added: count, kept: entries.length - count };
}
