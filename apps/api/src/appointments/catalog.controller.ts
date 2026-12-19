import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';
import { PublicServiceDetailDto, PublicServiceDto, PublicUnitDto, SlotDto, SlotQueryDto } from './appointments.dto';

/** Public (no login): browsing units, services and free slots (CLAUDE.md §6.2 "giriş duvarı yalnızca gerektiğinde"). */
@ApiTags('appointments')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('units')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOkResponse({ type: [PublicUnitDto] })
  units() {
    return this.catalog.listUnits();
  }

  @Get('units/:id/services')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOkResponse({ type: [PublicServiceDto] })
  services(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.listServices(id);
  }

  @Get('services/:id')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOkResponse({ type: PublicServiceDetailDto })
  service(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.getService(id);
  }

  @Get('services/:id/slots')
  @Header('Cache-Control', 'public, max-age=15')
  @ApiOkResponse({ type: [SlotDto] })
  slots(@Param('id', ParseUUIDPipe) id: string, @Query() q: SlotQueryDto) {
    return this.catalog.listSlots(id, q.from, q.to);
  }
}
