import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { staffActor } from '../common/tx-audit';
import {
  AdminObituaryDto,
  FeatureDto,
  FeatureInputDto,
  ObituaryDto,
  ObituaryInputDto,
  ObituaryListDto,
  ObituaryPatchDto,
  ObituaryQueryDto,
  WithdrawDto,
} from './obituaries.dto';
import { AdminObituaryView, FeatureView, ObituariesService, ObituaryView } from './obituaries.service';

/** Short CDN cache: a withdrawn notice must disappear quickly. */
const SHORT_CACHE = 'public, max-age=30';

@ApiTags('obituaries')
@Controller('obituaries')
export class ObituariesController {
  constructor(private readonly obituaries: ObituariesService) {}

  @Get()
  @Header('Cache-Control', SHORT_CACHE)
  @ApiOperation({
    summary: 'Yayındaki vefat ilanları',
    description: 'Özellik kapalıysa `{ enabled: false, items: [] }`. İlan en çok 14 gün, cenazeden 3 gün sonra kendiliğinden kalkar.',
  })
  @ApiOkResponse({ type: ObituaryListDto })
  list(): Promise<{ enabled: boolean; items: ObituaryView[] }> {
    return this.obituaries.list();
  }

  @Get(':id')
  @Header('Cache-Control', SHORT_CACHE)
  @ApiOkResponse({ type: ObituaryDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<ObituaryView> {
    return this.obituaries.detail(id);
  }
}

const EDITOR_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;
const APPROVER_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-obituaries')
@Controller('admin/obituaries')
export class AdminObituariesController {
  constructor(private readonly obituaries: ObituariesService) {}

  @Get('feature')
  @StaffAuth(EDITOR_ROLES)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: FeatureDto })
  feature(): Promise<FeatureView> {
    return this.obituaries.feature();
  }

  @Put('feature')
  @StaffAuth(APPROVER_ROLES)
  @ApiOperation({ summary: 'Özelliği aç/kapat (yalnızca ADMIN). Açarken belediyenin yazılı onay bilgisi (`approvalNote`) zorunlu' })
  @ApiOkResponse({ type: FeatureDto })
  setFeature(@Body() dto: FeatureInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<FeatureView> {
    return this.obituaries.setFeature(dto.enabled, dto.approvalNote, staffActor(p, req));
  }

  @Get()
  @StaffAuth(EDITOR_ROLES)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminObituaryDto] })
  list(@Query() q: ObituaryQueryDto): Promise<AdminObituaryView[]> {
    return this.obituaries.adminList(q.status);
  }

  @Get(':id')
  @StaffAuth(EDITOR_ROLES)
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminObituaryDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminObituaryView> {
    return this.obituaries.adminOne(id);
  }

  @Post()
  @StaffAuth(EDITOR_ROLES)
  @ApiOperation({ summary: 'Taslak hazırla (ailenin yazılı talebi zorunlu). Özellik kapalıyken de taslak hazırlanabilir' })
  @ApiCreatedResponse({ type: AdminObituaryDto })
  create(@Body() dto: ObituaryInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminObituaryView> {
    return this.obituaries.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @StaffAuth(EDITOR_ROLES)
  @ApiOkResponse({ type: AdminObituaryDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ObituaryPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminObituaryView> {
    return this.obituaries.update(id, dto, staffActor(p, req));
  }

  @Post(':id/publish')
  @StaffAuth(APPROVER_ROLES)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yayınla (ADMIN; taslağı hazırlayan kişi kendi ilanını yayınlayamaz; özellik açık olmalı)' })
  @ApiOkResponse({ type: AdminObituaryDto })
  publish(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminObituaryView> {
    return this.obituaries.publish(id, staffActor(p, req));
  }

  @Post(':id/withdraw')
  @StaffAuth(EDITOR_ROLES)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yayındaki ilanı hemen geri çek (aile talebi ya da hata); CDN önbelleği en çok 30 sn' })
  @ApiOkResponse({ type: AdminObituaryDto })
  withdraw(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WithdrawDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminObituaryView> {
    return this.obituaries.withdraw(id, dto.reason, staffActor(p, req));
  }

  @Delete(':id')
  @StaffAuth(EDITOR_ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yalnızca taslak' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.obituaries.remove(id, staffActor(p, req));
  }
}
