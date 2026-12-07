import { createHash } from 'node:crypto';
import { Clock } from '../../common/clock';
import { normalizeDistrict, parseBeoDutyPage } from './beo-duty-page.parser';
import { DutySnapshot, PharmacySource, SourceUnavailableError } from './pharmacy-source';

export interface BeoSourceOptions {
  userAgent: string;
  district: string;
  timeoutMs?: number;
}

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Bursa Eczacı Odası duty page. Reading it automatically needs the Oda's written permission
 * (docs/KARARLAR.md K-018); the env check in config/env.ts keeps it off in production until then.
 */
export class BeoPharmacySource extends PharmacySource {
  readonly id = 'beo.org.tr/nobetci-eczaneler';
  readonly displayName = 'Bursa Eczacı Odası';
  readonly publicUrl = 'https://www.beo.org.tr/nobetci-eczaneler';

  constructor(
    private readonly options: BeoSourceOptions,
    private readonly clock: Clock,
    private readonly fetchFn: FetchFn = (url, init) => fetch(url, init),
  ) {
    super();
  }

  async fetchSnapshot(): Promise<DutySnapshot> {
    const html = await this.download();
    const fetchedAt = this.clock.now();
    const page = parseBeoDutyPage(html);
    const district = normalizeDistrict(this.options.district);
    // The page lists sub-areas as "DISTRICT - AREA" (e.g. "MUDANYA - GÜZELYALI").
    const inTarget = (d: string) => d === district || d.startsWith(`${district} - `);
    return {
      sourceId: this.id,
      fetchedAt,
      contentHash: createHash('sha256').update(html).digest('hex'),
      records: page.records.filter((r) => inTarget(r.district)),
      totalRecordCount: page.records.length,
      issues: page.issues.map((i) => ({ ...i, affectsTarget: i.district === null || inTarget(i.district) })),
    };
  }

  private async download(): Promise<string> {
    let res: Response;
    try {
      res = await this.fetchFn(this.publicUrl, {
        headers: { 'user-agent': this.options.userAgent, accept: 'text/html' },
        redirect: 'follow',
        signal: AbortSignal.timeout(this.options.timeoutMs ?? 15_000),
      });
    } catch (err) {
      throw new SourceUnavailableError(`request failed: ${(err as Error).message}`);
    }
    if (!res.ok) throw new SourceUnavailableError(`unexpected HTTP status ${res.status}`);
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html')) throw new SourceUnavailableError(`unexpected content type "${contentType}"`);
    const body = await res.text();
    if (body.length > MAX_BYTES) throw new SourceUnavailableError(`response larger than ${MAX_BYTES} bytes`);
    return body;
  }
}
