import { Body, Controller, Get, Header, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../audit/audit.interceptor';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { LibraryEventsService } from './library-events.service';
import { CancelLibraryEventDto, LibraryCheckInDto, LibraryEventDto, RegisterEventDto, UpdateLibraryEventDto } from './library.dto';

/** Library events with quota and waiting list (CLAUDE.md §6.3.1, docs/KARARLAR.md K-037). */
@ApiTags('library')
@Controller('library')
export class LibraryEventsController {
  constructor(private readonly events: LibraryEventsService) {}

  @Get('units/:unitId/events')
  @Header('Cache-Control', 'public, max-age=30')
  @ApiOperation({ summary: 'Upcoming events with seats left and waiting-list length' })
  upcoming(@Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.events.upcoming(unitId);
  }

  @Get('events/:id')
  @Header('Cache-Control', 'public, max-age=15')
  event(@Param('id', ParseUUIDPipe) id: string) {
    return this.events.event(id);
  }

  @Post('events/:id/registrations')
  @CitizenAuth()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Register (or join the waiting list when full)' })
  register(
    @CurrentPrincipal() p: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RegisterEventDto,
    @Headers('idempotency-key') key: string | undefined,
  ) {
    return this.events.register(p, id, dto.seats, key);
  }

  @Get('event-registrations/mine')
  @CitizenAuth()
  mine(@CurrentPrincipal() p: Principal) {
    return this.events.mine(p);
  }

  @Get('event-registrations/:id')
  @CitizenAuth()
  get(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.get(p, id);
  }

  @Post('event-registrations/:id/cancel')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel before the start; the seat goes to the waiting list' })
  cancel(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.cancel(p, id);
  }
}

const LIBRARY_DESK = ['LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-library')
@Controller('admin/library')
export class AdminLibraryEventsController {
  constructor(private readonly events: LibraryEventsService) {}

  @Get('units/:unitId/events')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  list(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.events.listForStaff(p, unitId);
  }

  @Post('units/:unitId/events')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  @Audit({ action: 'LIBRARY_EVENT_CREATED', entity: 'library_event' })
  create(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Body() dto: LibraryEventDto) {
    return this.events.create(p, unitId, dto);
  }

  @Post('events/check-in')
  @StaffAuth(LIBRARY_DESK)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Scan an event ticket QR (30 min before start until the end)' })
  @Audit({ action: 'LIBRARY_EVENT_CHECKED_IN', entity: 'library_event_registration', includeBody: false })
  checkIn(@CurrentPrincipal() p: Principal, @Body() dto: LibraryCheckInDto) {
    return this.events.checkIn(p, dto.qrPayload);
  }

  @Patch('events/:id')
  @StaffAuth(LIBRARY_DESK)
  @Audit({ action: 'LIBRARY_EVENT_UPDATED', entity: 'library_event', idParam: 'id' })
  update(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLibraryEventDto) {
    return this.events.update(p, id, dto);
  }

  @Post('events/:id/cancel')
  @StaffAuth(LIBRARY_DESK)
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'LIBRARY_EVENT_CANCELLED', entity: 'library_event', idParam: 'id' })
  cancel(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelLibraryEventDto) {
    return this.events.cancelEvent(p, id, dto.reason);
  }

  @Get('events/:id')
  @StaffAuth(LIBRARY_DESK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tek etkinlik (personel; 30 günden eski de açılır): durum, iptal gerekçesi, duruma göre kayıt/koltuk sayıları. Başka kütüphanenin etkinliği 404' })
  one(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.getForStaff(p, id);
  }

  @Get('events/:id/registrations')
  @StaffAuth(LIBRARY_DESK)
  registrations(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.registrations(p, id);
  }
}
