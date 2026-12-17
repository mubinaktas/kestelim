import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { PUBLIC_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { AdminPoiDto, AdminPoiPageDto, AdminPoiQueryDto, MapItemDto, MapPageDto, MapQueryDto, PoiInputDto, PoiPatchDto } from './poi.dto';
import { AdminPoiItem, MapItem, PoiService } from './poi.service';

/** Public map layers (CLAUDE.md §6.7 "Harita & önemli yerler"); guests need no login. */
@ApiTags('poi')
@Controller('poi')
export class PoiController {
  constructor(private readonly poi: PoiService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Haritadaki önemli yerler + koordinatlı eczaneler ve pazar yerleri' })
  @ApiOkResponse({ type: MapPageDto })
  map(@Query() q: MapQueryDto): Promise<{ configured: boolean; items: MapItem[] }> {
    return this.poi.map(q);
  }

  @Get(':id')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOkResponse({ type: MapItemDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<MapItem> {
    return this.poi.one(id);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-poi')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/poi')
export class AdminPoiController {
  constructor(private readonly poi: PoiService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminPoiPageDto })
  list(@Query() q: AdminPoiQueryDto): Promise<{ total: number; items: AdminPoiItem[] }> {
    return this.poi.adminList(q);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminPoiDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminPoiItem> {
    return this.poi.adminOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminPoiDto })
  create(@Body() dto: PoiInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminPoiItem> {
    return this.poi.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminPoiDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PoiPatchDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminPoiItem> {
    return this.poi.update(id, dto, staffActor(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.poi.remove(id, staffActor(p, req));
  }
}
