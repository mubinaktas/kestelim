import { DirectoryEntry, MuhtarRecord } from './kestel-site.parsers';

export type SiteItemKindName = 'NEWS' | 'ANNOUNCEMENT';

export interface SiteItemInput {
  url: string;
  title: string;
  summary: string | null;
  imageUrl: string | null;
  /** yyyy-MM-dd */
  publishedOn: string;
}

export interface SiteItemView extends SiteItemInput {
  id: string;
  kind: SiteItemKindName;
}

export interface SyncResult {
  created: number;
  updated: number;
  unchanged: number;
}

export abstract class KestelSiteRepository {
  /** Upserts news/announcement cards by url; never deletes. */
  abstract saveSiteItems(kind: SiteItemKindName, items: SiteItemInput[], source: string, fetchedAt: Date): Promise<SyncResult>;
  /** Newest first. */
  abstract listSiteItems(kind: SiteItemKindName, limit: number, offset: number): Promise<{ total: number; items: SiteItemView[] }>;
  /** Upserts neighbourhoods by name; never deletes (a missing card must not erase a muhtar). */
  abstract saveMuhtars(records: MuhtarRecord[], source: string, checkedAt: Date): Promise<SyncResult>;
  /** Upserts institution numbers (category KURUM) by name + source; never deletes. */
  abstract saveDirectory(entries: DirectoryEntry[], source: string, checkedAt: Date): Promise<SyncResult>;
}
