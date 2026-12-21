import { Clock } from '../common/clock';
import {
  AnnouncementListItem,
  DirectoryEntry,
  MuhtarRecord,
  NewsListItem,
  ParseIssue,
  parseAnnouncementList,
  parseMuhtarliklar,
  parseNewsList,
  parsePhoneDirectory,
} from './kestel-site.parsers';

export interface SiteSnapshot<T> {
  sourceId: string;
  fetchedAt: Date;
  records: T[];
  issues: ParseIssue[];
}

export class SiteUnavailableError extends Error {}

/** Reads the municipality's public pages. An abstract class so tests and a future API can replace it. */
export abstract class KestelSiteSource {
  abstract fetchMuhtarliklar(): Promise<SiteSnapshot<MuhtarRecord>>;
  abstract fetchPhoneDirectory(): Promise<SiteSnapshot<DirectoryEntry>>;
  /** First page of /haberler (newest 24). */
  abstract fetchNews(): Promise<SiteSnapshot<NewsListItem>>;
  abstract fetchAnnouncements(): Promise<SiteSnapshot<AnnouncementListItem>>;
}

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

const BASE = 'https://www.kestel.bel.tr';
const MAX_BYTES = 2 * 1024 * 1024;

export const MUHTAR_SOURCE_ID = 'kestel.bel.tr/muhtarliklar';
export const DIRECTORY_SOURCE_ID = 'kestel.bel.tr/sayfa/telefon-rehberi';
export const NEWS_SOURCE_ID = 'kestel.bel.tr/haberler';
export const ANNOUNCEMENT_SOURCE_ID = 'kestel.bel.tr/duyurular';

export class HttpKestelSiteSource extends KestelSiteSource {
  constructor(
    private readonly userAgent: string,
    private readonly clock: Clock,
    private readonly fetchFn: FetchFn = (url, init) => fetch(url, init),
    private readonly timeoutMs = 15_000,
  ) {
    super();
  }

  async fetchMuhtarliklar(): Promise<SiteSnapshot<MuhtarRecord>> {
    const html = await this.download('/muhtarliklar');
    return { sourceId: MUHTAR_SOURCE_ID, fetchedAt: this.clock.now(), ...parseMuhtarliklar(html) };
  }

  async fetchPhoneDirectory(): Promise<SiteSnapshot<DirectoryEntry>> {
    const html = await this.download('/sayfa/telefon-rehberi');
    return { sourceId: DIRECTORY_SOURCE_ID, fetchedAt: this.clock.now(), ...parsePhoneDirectory(html) };
  }

  async fetchNews(): Promise<SiteSnapshot<NewsListItem>> {
    const html = await this.download('/haberler');
    return { sourceId: NEWS_SOURCE_ID, fetchedAt: this.clock.now(), ...parseNewsList(html) };
  }

  async fetchAnnouncements(): Promise<SiteSnapshot<AnnouncementListItem>> {
    const html = await this.download('/duyurular');
    return { sourceId: ANNOUNCEMENT_SOURCE_ID, fetchedAt: this.clock.now(), ...parseAnnouncementList(html) };
  }

  private async download(path: string): Promise<string> {
    let res: Response;
    try {
      res = await this.fetchFn(`${BASE}${path}`, {
        headers: { 'User-Agent': this.userAgent, Accept: 'text/html' },
        signal: AbortSignal.timeout(this.timeoutMs),
        redirect: 'follow',
      });
    } catch (err) {
      throw new SiteUnavailableError(`${path} could not be fetched: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (!res.ok) throw new SiteUnavailableError(`${path} answered HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new SiteUnavailableError(`${path} is larger than ${MAX_BYTES} bytes`);
    return buf.toString('utf8');
  }
}
