import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { PUBLIC_CACHE } from '../common/cache';
import {
  AdminEventDto,
  AdminEventPageDto,
  AdminEventQueryDto,
  CancelEventDto,
  EventDto,
  EventInputDto,
  EventPageDto,
  EventPatchDto,
  EventQueryDto,
  EventReminderDto,
  SetEventReminderDto,
} from './events.dto';
import { AdminEventItem, EventItem, EventReminderItem, EventsService, StaffActor } from './events.service';

/** Public, read-only: guests see events without logging in (CLAUDE.md §6.2). */
@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Yayındaki etkinlikler (sona ermemiş olanlar, başlangıca göre; iptaller iptal etiketiyle)' })
  @ApiOkResponse({ type: EventPageDto })
  list(@Query() q: EventQueryDto): Promise<{ at: Date; total: number; items: EventItem[] }> {
    return this.events.list(q);
  }

  @Get(':id')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOkResponse({ type: EventDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<EventItem> {
    return this.events.one(id);
  }

  @Get(':id/calendar.ics')
  @Header('Cache-Control', PUBLIC_CACHE)
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="etkinlik.ics"')
  @ApiProduces('text/calendar')
  @ApiOperation({ summary: 'Takvime ekle (.ics)' })
  ics(@Param('id', ParseUUIDPipe) id: string): Promise<string> {
    return this.events.ics(id);
  }
}

/** "Hatırlat": the citizen's own reminders. */
@ApiTags('events')
@CitizenAuth()
@Controller()
export class EventRemindersController {
  constructor(private readonly events: EventsService) {}

  @Put('events/:id/reminder')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Etkinlik için hatırlatma kur ya da süresini değiştir' })
  @ApiOkResponse({ type: EventReminderDto })
  set(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetEventReminderDto,
    @CurrentPrincipal() p: Principal,
  ): Promise<EventReminderItem> {
    return this.events.setReminder(p.userId, id, dto.minutesBefore);
  }

  @Delete('events/:id/reminder')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal): Promise<void> {
    return this.events.removeReminder(p.userId, id);
  }

  @Get('me/event-reminders')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [EventReminderDto] })
  mine(@CurrentPrincipal() p: Principal): Promise<EventReminderItem[]> {
    return this.events.myReminders(p.userId);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

function actorOf(p: Principal, req: Request): StaffActor {
  return { actorId: p.userId, ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

/** Panel event management (CLAUDE.md §8.1 "İçerik yönetimi"). District-wide content: no unit scope. */
@ApiTags('admin-events')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/events')
export class AdminEventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminEventPageDto })
  list(@Query() q: AdminEventQueryDto): Promise<{ total: number; items: AdminEventItem[] }> {
    return this.events.adminList(q);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminEventDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminEventItem> {
    return this.events.adminOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminEventDto })
  create(@Body() dto: EventInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminEventItem> {
    return this.events.create(dto, actorOf(p, req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminEventDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EventPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminEventItem> {
    return this.events.update(id, dto, actorOf(p, req));
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Etkinliği iptal et; hatırlatma kuranlara bildirim gider' })
  @ApiOkResponse({ type: AdminEventDto })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelEventDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminEventItem> {
    return this.events.cancel(id, dto.reason, actorOf(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Taslak, iptal edilmiş ya da bitmiş etkinliği sil (yayındaki etkinlik iptal edilir)' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.events.remove(id, actorOf(p, req));
  }
}
