import { DirectoryEntry, MuhtarRecord } from './kestel-site.parsers';

export interface SyncResult {
  created: number;
  updated: number;
  unchanged: number;
}

export abstract class KestelSiteRepository {
  /** Upserts neighbourhoods by name; never deletes (a missing card must not erase a muhtar). */
  abstract saveMuhtars(records: MuhtarRecord[], source: string, checkedAt: Date): Promise<SyncResult>;
  /** Upserts institution numbers (category KURUM) by name + source; never deletes. */
  abstract saveDirectory(entries: DirectoryEntry[], source: string, checkedAt: Date): Promise<SyncResult>;
}
