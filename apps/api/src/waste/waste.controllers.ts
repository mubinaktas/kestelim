import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { PUBLIC_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import {
  AdminWasteExceptionDto,
  AdminWasteExceptionQueryDto,
  AdminWasteScheduleDto,
  AdminWasteScheduleQueryDto,
  WasteCalendarDto,
  WasteExceptionInputDto,
  WasteExceptionPatchDto,
  WasteQueryDto,
  WasteScheduleInputDto,
  WasteSchedulePatchDto,
} from './waste.dto';
import { AdminWasteException, AdminWasteSchedule, WasteCalendar, WasteService } from './waste.service';

/** "Mahallemde çöp ne zaman toplanıyor?" — open to guests (CLAUDE.md §6.7, §17 "Mahallem"). */
@ApiTags('waste-collection')
@Controller('waste-collection')
export class WasteController {
  constructor(private readonly waste: WasteService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Mahallenin çöp toplama / temizlik günleri (gün gün, istisnalarla)' })
  @ApiOkResponse({ type: WasteCalendarDto })
  calendar(@Query() q: WasteQueryDto): Promise<WasteCalendar> {
    return this.waste.calendar(q);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-waste-collection')
@StaffAuth(CONTENT_ROLES)
@Controller('admin')
export class AdminWasteController {
  constructor(private readonly waste: WasteService) {}

  @Get('waste-schedules')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminWasteScheduleDto] })
  schedules(@Query() q: AdminWasteScheduleQueryDto): Promise<AdminWasteSchedule[]> {
    return this.waste.listSchedules(q.neighborhoodId);
  }

  @Post('waste-schedules')
  @ApiCreatedResponse({ type: AdminWasteScheduleDto })
  createSchedule(@Body() dto: WasteScheduleInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminWasteSchedule> {
    return this.waste.createSchedule(dto, staffActor(p, req));
  }

  @Patch('waste-schedules/:id')
  @ApiOkResponse({ type: AdminWasteScheduleDto })
  updateSchedule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WasteSchedulePatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminWasteSchedule> {
    return this.waste.updateSchedule(id, dto, staffActor(p, req));
  }

  @Delete('waste-schedules/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteSchedule(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.waste.deleteSchedule(id, staffActor(p, req));
  }

  @Get('waste-exceptions')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminWasteExceptionDto] })
  exceptions(@Query() q: AdminWasteExceptionQueryDto): Promise<AdminWasteException[]> {
    return this.waste.listExceptions(q);
  }

  @Post('waste-exceptions')
  @ApiCreatedResponse({ type: AdminWasteExceptionDto })
  createException(@Body() dto: WasteExceptionInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminWasteException> {
    return this.waste.createException(dto, staffActor(p, req));
  }

  @Patch('waste-exceptions/:id')
  @ApiOperation({
    summary: 'İstisnayı düzelt (silip yeniden eklemek yerine). Oluşturma kurallarıyla aynı; CANCELLED yapılırsa hedef gün düşer; aynı gün/kapsamda başka istisna varsa 409',
  })
  @ApiOkResponse({ type: AdminWasteExceptionDto })
  updateException(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WasteExceptionPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminWasteException> {
    return this.waste.updateException(id, dto, staffActor(p, req));
  }

  @Delete('waste-exceptions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteException(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.waste.deleteException(id, staffActor(p, req));
  }
}
