import { readFile } from 'node:fs/promises';
import type { PrismaClient } from '../generated/prisma/client';
import type { PoiCategory } from '../generated/prisma/enums';
import { seedAppContent, type AppContentSeed } from './app-content.seed';

/** The file the app's own readers write (PanelSiteTest, K-278): what the app shows from the municipality's sites. */
export interface SiteBundle {
  readOn: string;
  items: (AppContentSeed & { source: string })[];
  announcements: SiteDated[];
  events: SiteDated[];
  contacts: { name: string; number: string; source: string }[];
  hoods: { name: string; muhtarName?: string; muhtarPhone?: string; imageUrl?: string; source: string }[];
  markets: { name: string; weekday: number; address: string; goods: string; lat: number | null; lng: number | null; hood: string | null; source: string }[];
  points: { name: string; category: PoiCategory; address: string | null; lat: number; lng: number; description: string | null; hood: string | null; imageUrl: string | null; source: string }[];
  pharmacies: { name: string; address: string; phone: string | null; lat: number | null; lng: number | null; source: string }[];
}
interface SiteDated {
  title: string;
  body: string;
  day: string;
  imageUrl: string | null;
  url: string;
}

export type SiteImportResult = Record<'content' | 'announcements' | 'events' | 'contacts' | 'neighborhoods' | 'markets' | 'pois' | 'pharmacies', number>;

const DAY = 86_400_000;
/** Market hours are not published anywhere: the whole day stands until somebody types them in. */
const NO_HOURS = 'Kuruluş saatleri kaynakta yazmıyor; öğrenince haftalık kurala yazın.';

export async function readSiteBundle(file: string): Promise<SiteBundle> {
  return JSON.parse(await readFile(file, 'utf8')) as SiteBundle;
}

/**
 * Puts in what is missing and leaves everything already there as somebody in the panel made it, so it can be run again (K-278).
 * Answers how many of each were added.
 */
export async function importSiteBundle(prisma: PrismaClient, b: SiteBundle): Promise<SiteImportResult> {
  const checked = new Date(`${b.readOn}T00:00:00Z`);
  const start = (day: string) => new Date(`${day}T00:00:00+03:00`);
  const cut = (v: string, n: number) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);
  const added: SiteImportResult = { content: 0, announcements: 0, events: 0, contacts: 0, neighborhoods: 0, markets: 0, pois: 0, pharmacies: 0 };

  added.content = (await seedAppContent(prisma, b.items, { checkedOn: checked })).added;

  for (const h of b.hoods) {
    const facts = { muhtarName: h.muhtarName ?? null, muhtarPhone: h.muhtarPhone ?? null, muhtarPhotoUrl: h.imageUrl ?? null, source: h.source, sourceCheckedAt: checked };
    const there = await prisma.neighborhood.findUnique({ where: { name: h.name } });
    if (!there) {
      await prisma.neighborhood.create({ data: { name: h.name, ...facts } });
      added.neighborhoods++;
    } else if (!there.muhtarName && !there.muhtarPhone) await prisma.neighborhood.update({ where: { id: there.id }, data: facts });
  }
  const hoods = new Map((await prisma.neighborhood.findMany({ select: { id: true, name: true } })).map((h) => [h.name, h.id]));
  const hoodId = (name: string | null) => (name ? (hoods.get(name) ?? null) : null);

  for (const a of b.announcements) {
    const title = cut(a.title, 160);
    if (await prisma.announcement.count({ where: { title, publishStartAt: start(a.day) } })) continue;
    // No push is asked for: these are already known to everybody.
    await prisma.announcement.create({ data: { title, body: cut(a.body, 5000), type: 'ANNOUNCEMENT', publishStartAt: start(a.day), imageUrl: a.imageUrl } });
    added.announcements++;
  }

  for (const e of b.events) {
    if (await prisma.event.count({ where: { externalUrl: e.url } })) continue;
    // The site gives the day, not the hour.
    await prisma.event.create({
      data: {
        title: cut(e.title, 150), description: cut(e.body, 5000), category: 'CULTURE_ART', venueName: 'Yeri duyurusunda yazar', organizer: 'Kestel Belediyesi', isFree: true,
        startsAt: start(e.day), endsAt: new Date(start(e.day).getTime() + DAY - 60_000), externalUrl: e.url, imageUrl: e.imageUrl, source: e.url, publishedAt: checked,
      },
    });
    added.events++;
  }

  for (const [i, c] of b.contacts.entries()) {
    if (await prisma.emergencyContact.count({ where: { name: c.name } })) continue;
    await prisma.emergencyContact.create({ data: { name: c.name, number: c.number, category: 'REHBER', sortOrder: 100 + i, source: c.source, sourceCheckedAt: checked } });
    added.contacts++;
  }

  for (const m of b.markets) {
    if (await prisma.market.count({ where: { name: m.name } })) continue;
    await prisma.market.create({
      data: {
        name: m.name, address: m.address, lat: m.lat, lng: m.lng, description: [m.goods, NO_HOURS].filter(Boolean).join('. '), neighborhoodId: hoodId(m.hood), source: m.source, sourceCheckedAt: checked,
        schedule: { create: [{ weekday: m.weekday - 1, opensAtMinute: 0, closesAtMinute: 1440, activeFrom: checked }] },
      },
    });
    added.markets++;
  }

  for (const p of b.points) {
    if (await prisma.poi.count({ where: { name: p.name, category: p.category, lat: p.lat, lng: p.lng } })) continue;
    const { hood, description, ...rest } = p;
    await prisma.poi.create({ data: { ...rest, name: cut(p.name, 150), description: description && cut(description, 3000), neighborhoodId: hoodId(hood), sourceCheckedOn: checked } });
    added.pois++;
  }

  for (const p of b.pharmacies) {
    if (await prisma.pharmacy.count({ where: { name: p.name } })) continue;
    const { phone, ...rest } = p;
    await prisma.pharmacy.create({ data: { ...rest, phones: phone ? [phone] : [], sourceCheckedAt: checked } });
    added.pharmacies++;
  }
  return added;
}
