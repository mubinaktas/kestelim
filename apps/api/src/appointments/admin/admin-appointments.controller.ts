import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../audit/audit.interceptor';
import { CurrentPrincipal, StaffAuth } from '../../authz/auth.decorators';
import type { Principal } from '../../authz/principal';
import {
  CheckInDto,
  CreateServiceDto,
  CreateSlotExceptionDto,
  CreateUnitDto,
  DayListQueryDto,
  ExceptionRangeQueryDto,
  GenerateSlotsDto,
  PhoneBookingDto,
  ReplaceTemplatesDto,
  UnitCancelDto,
  UpdateServiceDto,
  UpdateUnitDto,
} from './admin-appointments.dto';
import { AdminAppointmentsService } from './admin-appointments.service';
import { AdminCatalogService } from './admin-catalog.service';
import { AdminServiceDto, AdminUnitDto, DayListItemDto, SlotExceptionDeletedDto, SlotExceptionViewDto, SlotTemplateViewDto } from './admin-appointments.views';

const ADMINS = ['ADMIN', 'SUPER_ADMIN'] as const;
const MANAGERS = ['UNIT_MANAGER', 'ADMIN', 'SUPER_ADMIN'] as const;
const DESK = ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-appointments')
@Controller('admin')
export class AdminAppointmentsController {
  constructor(
    private readonly catalog: AdminCatalogService,
    private readonly desk: AdminAppointmentsService,
  ) {}

  // ───────────── units & services ─────────────

  @Get('units')
  @StaffAuth(DESK)
  @ApiOperation({ summary: 'Units in the caller’s scope (all for admins)' })
  @ApiOkResponse({ type: [AdminUnitDto] })
  units(@CurrentPrincipal() p: Principal) {
    return this.catalog.listUnits(p);
  }

  @Post('units')
  @StaffAuth(ADMINS)
  @Audit({ action: 'UNIT_CREATED', entity: 'unit' })
  createUnit(@Body() dto: CreateUnitDto) {
    return this.catalog.createUnit(dto);
  }

  @Patch('units/:unitId')
  @StaffAuth(ADMINS, { unitParam: 'unitId' })
  @Audit({ action: 'UNIT_UPDATED', entity: 'unit', idParam: 'unitId' })
  updateUnit(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Body() dto: UpdateUnitDto) {
    return this.catalog.updateUnit(p, unitId, dto);
  }

  @Get('units/:unitId/services')
  @StaffAuth(DESK, { unitParam: 'unitId' })
  @ApiOkResponse({ type: [AdminServiceDto] })
  services(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.catalog.listServices(p, unitId);
  }

  @Post('units/:unitId/services')
  @StaffAuth(MANAGERS, { unitParam: 'unitId' })
  @Audit({ action: 'SERVICE_CREATED', entity: 'service' })
  createService(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Body() dto: CreateServiceDto) {
    return this.catalog.createService(p, unitId, dto);
  }

  @Get('services/:id')
  @StaffAuth(DESK)
  @ApiOperation({ summary: 'One service with its weekly templates (other units: 404)' })
  @ApiOkResponse({ type: AdminServiceDto })
  service(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.getService(p, id);
  }

  @Patch('services/:id')
  @StaffAuth(MANAGERS)
  @Audit({ action: 'SERVICE_UPDATED', entity: 'service', idParam: 'id' })
  updateService(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateServiceDto) {
    return this.catalog.updateService(p, id, dto);
  }

  @Put('services/:id/templates')
  @StaffAuth(MANAGERS)
  @Audit({ action: 'SLOT_TEMPLATES_REPLACED', entity: 'service', idParam: 'id' })
  @ApiOkResponse({ type: [SlotTemplateViewDto] })
  templates(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplaceTemplatesDto) {
    return this.catalog.replaceTemplates(p, id, dto.templates);
  }

  @Post('services/:id/slots/generate')
  @StaffAuth(MANAGERS)
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'SLOTS_GENERATED', entity: 'service', idParam: 'id' })
  generate(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: GenerateSlotsDto) {
    return this.catalog.generate(p, id, dto.days);
  }

  // ───────────── desk work ─────────────

  @Get('units/:unitId/appointments')
  @StaffAuth(DESK, { unitParam: 'unitId' })
  @ApiOperation({ summary: 'Daily list (local date) with contact data for the desk' })
  @ApiOkResponse({ type: [DayListItemDto] })
  day(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Query() q: DayListQueryDto) {
    return this.desk.dayList(p, unitId, q.date, q.serviceId);
  }

  @Post('appointments/check-in')
  @StaffAuth(DESK)
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'APPOINTMENT_CHECKED_IN', entity: 'appointment', includeBody: false })
  checkIn(@CurrentPrincipal() p: Principal, @Body() dto: CheckInDto) {
    return this.desk.checkIn(p, dto);
  }

  @Post('appointments/:id/no-show')
  @StaffAuth(DESK)
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'APPOINTMENT_NO_SHOW', entity: 'appointment', idParam: 'id' })
  noShow(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.desk.markNoShow(p, id);
  }

  @Post('appointments/:id/cancel')
  @StaffAuth(DESK)
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'APPOINTMENT_CANCELLED_BY_UNIT', entity: 'appointment', idParam: 'id' })
  cancel(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UnitCancelDto) {
    return this.desk.cancelByUnit(p, id, dto.reason);
  }

  @Post('slot-exceptions')
  @StaffAuth(MANAGERS)
  @ApiOperation({ summary: 'Close a period: slots closed, bookings cancelled, citizens notified' })
  @Audit({ action: 'SLOT_EXCEPTION_CREATED', entity: 'slot_exception' })
  exception(@CurrentPrincipal() p: Principal, @Body() dto: CreateSlotExceptionDto) {
    return this.desk.createException(p, dto);
  }

  @Get('units/:unitId/slot-exceptions')
  @StaffAuth(DESK, { unitParam: 'unitId' })
  @ApiOperation({ summary: 'Closures overlapping [from, to); default from now on' })
  @ApiOkResponse({ type: [SlotExceptionViewDto] })
  exceptions(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Query() q: ExceptionRangeQueryDto) {
    return this.desk.listExceptions(p, unitId, q.from, q.to);
  }

  @Delete('slot-exceptions/:id')
  @StaffAuth(MANAGERS)
  @ApiOperation({ summary: 'Lift a closure: future slots reopen unless another closure covers them; cancelled bookings stay cancelled' })
  @ApiOkResponse({ type: SlotExceptionDeletedDto })
  @Audit({ action: 'SLOT_EXCEPTION_DELETED', entity: 'slot_exception', idParam: 'id' })
  deleteException(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.desk.deleteException(p, id);
  }

  @Post('appointments')
  @StaffAuth(DESK)
  @ApiOperation({ summary: 'Book for a citizen who called or came in (channel PHONE)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Audit({ action: 'APPOINTMENT_BOOKED_BY_STAFF', entity: 'appointment' })
  bookByPhone(@CurrentPrincipal() p: Principal, @Body() dto: PhoneBookingDto, @Headers('idempotency-key') key: string | undefined) {
    return this.desk.bookByPhone(p, { ...dto, idempotencyKey: key });
  }
}
