import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { PUBLIC_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { AdminAppContentItemDto, AdminAppContentPageDto, AdminAppContentQueryDto, AppContentInputDto, AppContentPageDto, AppContentPatchDto, AppContentQueryDto } from './app-content.dto';
import { AppContentService } from './app-content.service';

/** What the citizen app shows besides the modules with tables of their own (K-276); guests need no login. */
@ApiTags('app-content')
@Controller('app-content')
export class AppContentController {
  constructor(private readonly content: AppContentService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Uygulamanın içeriği: Kestelim’e Sor yanıtları, yaşam rehberi, gezilecek yerler, destekler…' })
  @ApiOkResponse({ type: AppContentPageDto })
  list(@Query() q: AppContentQueryDto): Promise<AppContentPageDto> {
    return this.content.list(q.section);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-app-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/app-content')
export class AdminAppContentController {
  constructor(private readonly content: AppContentService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminAppContentPageDto })
  list(@Query() q: AdminAppContentQueryDto): Promise<AdminAppContentPageDto> {
    return this.content.adminList(q);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminAppContentItemDto })
  create(@Body() dto: AppContentInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminAppContentItemDto> {
    return this.content.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminAppContentItemDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AppContentPatchDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminAppContentItemDto> {
    return this.content.update(id, dto, staffActor(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.remove(id, staffActor(p, req));
  }
}
