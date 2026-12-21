import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DirectoryEntry, MuhtarRecord } from '../kestel-site.parsers';
import { KestelSiteRepository, SiteItemInput, SiteItemKindName, SiteItemView, SyncResult } from '../kestel-site.repository';

export const DIRECTORY_CATEGORY = 'KURUM';

@Injectable()
export class PrismaKestelSiteRepository extends KestelSiteRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async saveSiteItems(kind: SiteItemKindName, items: SiteItemInput[], source: string, fetchedAt: Date): Promise<SyncResult> {
    return this.prisma.$transaction(async (tx) => {
      const result: SyncResult = { created: 0, updated: 0, unchanged: 0 };
      for (const item of items) {
        const existing = await tx.siteItem.findUnique({ where: { url: item.url } });
        const data = {
          kind,
          title: item.title,
          summary: item.summary,
          imageUrl: item.imageUrl,
          publishedOn: new Date(`${item.publishedOn}T00:00:00Z`),
          source,
          fetchedAt,
        };
        if (!existing) {
          await tx.siteItem.create({ data: { url: item.url, ...data } });
          result.created++;
        } else {
          const changed = existing.title !== item.title || existing.summary !== item.summary || existing.imageUrl !== item.imageUrl;
          await tx.siteItem.update({ where: { id: existing.id }, data });
          if (changed) result.updated++;
          else result.unchanged++;
        }
      }
      return result;
    });
  }

  async listSiteItems(kind: SiteItemKindName, limit: number, offset: number): Promise<{ total: number; items: SiteItemView[] }> {
    const where = { kind };
    const [total, rows] = await Promise.all([
      this.prisma.siteItem.count({ where }),
      this.prisma.siteItem.findMany({
        where,
        orderBy: [{ publishedOn: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        skip: offset,
      }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        url: r.url,
        title: r.title,
        summary: r.summary,
        imageUrl: r.imageUrl,
        publishedOn: r.publishedOn.toISOString().slice(0, 10),
      })),
    };
  }

  async saveMuhtars(records: MuhtarRecord[], source: string, checkedAt: Date): Promise<SyncResult> {
    return this.prisma.$transaction(async (tx) => {
      const result: SyncResult = { created: 0, updated: 0, unchanged: 0 };
      for (const r of records) {
        const existing = await tx.neighborhood.findUnique({ where: { name: r.neighborhood } });
        const data = { muhtarName: r.muhtarName, muhtarPhone: r.phone, source, sourceCheckedAt: checkedAt };
        if (!existing) {
          await tx.neighborhood.create({ data: { name: r.neighborhood, ...data } });
          result.created++;
        } else {
          const changed = existing.muhtarName !== r.muhtarName || existing.muhtarPhone !== r.phone;
          await tx.neighborhood.update({ where: { id: existing.id }, data });
          if (changed) result.updated++;
          else result.unchanged++;
        }
      }
      return result;
    });
  }

  async saveDirectory(entries: DirectoryEntry[], source: string, checkedAt: Date): Promise<SyncResult> {
    return this.prisma.$transaction(async (tx) => {
      const result: SyncResult = { created: 0, updated: 0, unchanged: 0 };
      let order = 0;
      for (const e of entries) {
        order += 10;
        const number = e.phones.join(' / ');
        const existing = await tx.emergencyContact.findFirst({ where: { name: e.name, source } });
        const data = { number, category: DIRECTORY_CATEGORY, sortOrder: order, source, sourceCheckedAt: checkedAt };
        if (!existing) {
          await tx.emergencyContact.create({ data: { name: e.name, ...data } });
          result.created++;
        } else {
          await tx.emergencyContact.update({ where: { id: existing.id }, data });
          if (existing.number !== number) result.updated++;
          else result.unchanged++;
        }
      }
      return result;
    });
  }
}
