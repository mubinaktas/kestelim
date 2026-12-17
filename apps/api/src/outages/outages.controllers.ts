import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { HOME_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { AdminOutageDto, AdminOutagePageDto, AdminOutageQueryDto, OutageDto, OutageInputDto, OutagePageDto, OutagePatchDto, OutageQueryDto } from './outages.dto';
import { AdminOutageItem, OutageItem, OutagesService } from './outages.service';

/** Public outage list; changes fast, so the short home cache (60 s) is used. */
@ApiTags('outages')
@Controller('outages')
export class OutagesController {
  constructor(private readonly outages: OutagesService) {}

  @Get()
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Süren, planlı (14 gün) ve yeni biten (24 saat) kesintiler; süren önce' })
  @ApiOkResponse({ type: OutagePageDto })
  list(@Query() q: OutageQueryDto): Promise<{ at: Date; items: OutageItem[] }> {
    return this.outages.list(q);
  }

  @Get(':id')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOkResponse({ type: OutageDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<OutageItem> {
    return this.outages.one(id);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-outages')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/outages')
export class AdminOutagesController {
  constructor(private readonly outages: OutagesService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminOutagePageDto })
  list(@Query() q: AdminOutageQueryDto): Promise<{ total: number; items: AdminOutageItem[] }> {
    return this.outages.adminList(q);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminOutageDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminOutageItem> {
    return this.outages.adminOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminOutageDto })
  create(@Body() dto: OutageInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminOutageItem> {
    return this.outages.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminOutageDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: OutagePatchDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminOutageItem> {
    return this.outages.update(id, dto, staffActor(p, req));
  }

  @Post(':id/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Giderildi olarak işaretle' })
  @ApiOkResponse({ type: AdminOutageDto })
  resolve(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminOutageItem> {
    return this.outages.resolve(id, staffActor(p, req));
  }

  @Post(':id/push')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Etkilenen mahallelere bildirim iste (dakika içinde gönderilir)' })
  @ApiOkResponse({ type: AdminOutageDto })
  requestPush(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminOutageItem> {
    return this.outages.requestPush(id, true, staffActor(p, req));
  }

  @Delete(':id/push')
  @ApiOperation({ summary: 'Gönderilmemiş bildirim isteğini geri çek' })
  @ApiOkResponse({ type: AdminOutageDto })
  withdrawPush(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminOutageItem> {
    return this.outages.requestPush(id, false, staffActor(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.outages.remove(id, staffActor(p, req));
  }
}
