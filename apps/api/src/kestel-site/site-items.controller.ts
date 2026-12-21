import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PUBLIC_CACHE } from '../common/cache';
import { SiteItemPageDto, SiteItemQueryDto } from './site-items.dto';
import { KestelSiteRepository } from './kestel-site.repository';

/** News and announcements copied from the municipality's site; open to guests (CLAUDE.md §6.2). */
@ApiTags('site-items')
@Controller('site-items')
export class SiteItemsController {
  constructor(private readonly repo: KestelSiteRepository) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Belediye sitesinden haberler ve duyurular (başlık, tarih, kısa özet, kaynak bağlantısı)' })
  @ApiOkResponse({ type: SiteItemPageDto })
  list(@Query() q: SiteItemQueryDto): Promise<SiteItemPageDto> {
    return this.repo.listSiteItems(q.kind, q.limit, q.offset);
  }
}
