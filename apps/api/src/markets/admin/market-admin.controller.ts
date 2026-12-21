import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../../authz/auth.decorators';
import type { Principal } from '../../authz/principal';
import { CreateExceptionDto, CreateMarketDto, MarketRuleDto, PatchMarketDto } from './market-admin.dto';
import { MarketAdminService, StaffActor } from './market-admin.service';

const actorOf = (p: Principal, req: Request): StaffActor => ({
  actorId: p.userId,
  ip: req.ip ?? null,
  userAgent: req.header('user-agent') ?? null,
});

/** The market calendar is content owned by the municipality (CLAUDE.md §6.6, §8.1). */
@ApiTags('admin-markets')
@StaffAuth(['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const)
@Controller('admin')
export class MarketAdminController {
  constructor(private readonly admin: MarketAdminService) {}

  @Get('markets')
  @Header('Cache-Control', 'no-store')
  list() {
    return this.admin.list();
  }

  @Post('markets')
  create(@Body() dto: CreateMarketDto, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.create(dto, actorOf(p, req));
  }

  @Patch('markets/:id')
  patch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PatchMarketDto, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.patch(id, dto, actorOf(p, req));
  }

  @Post('markets/:id/rules')
  addRule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MarketRuleDto, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.addRule(id, dto, actorOf(p, req));
  }

  @Delete('market-rules/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteRule(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.deleteRule(id, actorOf(p, req));
  }

  @Post('markets/:id/exceptions')
  addException(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateExceptionDto, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.addException(id, dto, actorOf(p, req));
  }

  @Delete('market-exceptions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteException(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request) {
    return this.admin.deleteException(id, actorOf(p, req));
  }
}
