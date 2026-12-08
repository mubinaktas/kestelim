import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DutyListingDto, DutyQueryDto, PharmacyDto } from './pharmacy.dto';
import { DutyListing, PharmacyQueryService } from './pharmacy-query.service';
import { PharmacyView } from './pharmacy.repositories';

/**
 * Public, read-only and cache-friendly (CLAUDE.md §11): data changes a few times a day, so
 * clients and a CDN may reuse answers for a few minutes; Express adds an ETag.
 */
const PUBLIC_CACHE = 'public, max-age=300, stale-while-revalidate=600';

@ApiTags('pharmacies')
@Controller('pharmacies')
export class PharmacyController {
  constructor(private readonly query: PharmacyQueryService) {}

  @Get('duty')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Nöbetçi eczaneler (şu an ya da verilen gün)' })
  @ApiOkResponse({ type: DutyListingDto })
  duty(@Query() q: DutyQueryDto): Promise<DutyListing> {
    return q.date ? this.query.listForDate(q.date) : this.query.listNow();
  }

  @Get(':id')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOkResponse({ type: PharmacyDto })
  pharmacy(@Param('id', new ParseUUIDPipe()) id: string): Promise<PharmacyView> {
    return this.query.getPharmacy(id);
  }
}
