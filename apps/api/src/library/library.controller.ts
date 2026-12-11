import { Body, Controller, Get, Header, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../audit/audit.interceptor';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { AvailabilityQueryDto, DayQueryDto, LibraryCheckInDto, LibraryPublicRulesDto, LibraryRulesDto, ReserveDto, ResourcesBulkDto, UpdateResourceDto } from './library.dto';
import { LibraryAdminService } from './library-admin.service';
import { LibraryService } from './library.service';

@ApiTags('library')
@Controller('library')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get('units/:unitId/resources')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOperation({ summary: 'Desks / rooms with seat-map coordinates' })
  resources(@Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.library.resources(unitId);
  }

  @Get('units/:unitId/rules')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOperation({ summary: 'Booking rules for citizens: hours, limits, check-in window, no-show rule (no login)' })
  @ApiOkResponse({ type: LibraryPublicRulesDto })
  rules(@Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.library.publicRules(unitId);
  }

  @Get('units/:unitId/availability')
  @Header('Cache-Control', 'public, max-age=15')
  availability(@Param('unitId', ParseUUIDPipe) unitId: string, @Query() q: AvailabilityQueryDto) {
    return this.library.availability(unitId, q.date, q.startMinute, q.endMinute);
  }

  @Get('units/:unitId/occupancy')
  @Header('Cache-Control', 'public, max-age=30')
  @ApiOperation({ summary: 'Home card: occupied / total desks right now' })
  occupancy(@Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.library.occupancy(unitId);
  }

  @Post('reservations')
  @CitizenAuth()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Reserve a desk/room; omit resourceId for the best free desk' })
  reserve(@CurrentPrincipal() p: Principal, @Body() dto: ReserveDto, @Headers('idempotency-key') key: string | undefined) {
    return this.library.reserve(p, { ...dto, idempotencyKey: key });
  }

  @Get('reservations/mine')
  @CitizenAuth()
  mine(@CurrentPrincipal() p: Principal) {
    return this.library.mine(p);
  }

  @Get('reservations/:id')
  @CitizenAuth()
  get(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.library.get(p, id);
  }

  @Post('reservations/:id/release')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel before the start, or free the rest of the block when leaving early' })
  release(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string) {
    return this.library.cancelOrRelease(p, id);
  }
}

const LIBRARY_DESK = ['LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-library')
@Controller('admin/library')
export class AdminLibraryController {
  constructor(
    private readonly library: LibraryService,
    private readonly admin: LibraryAdminService,
  ) {}

  @Post('check-in')
  @StaffAuth(LIBRARY_DESK)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Door tablet / desk: scan the reservation QR (−5/+15 min window)' })
  @Audit({ action: 'LIBRARY_CHECKED_IN', entity: 'library_reservation', includeBody: false })
  checkIn(@CurrentPrincipal() p: Principal, @Body() dto: LibraryCheckInDto) {
    return this.library.checkIn(p, dto.qrPayload);
  }

  @Get('units/:unitId/reservations')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  day(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Query() q: DayQueryDto) {
    return this.library.dayList(p, unitId, q.date);
  }

  @Get('units/:unitId/rules')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  rules(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.admin.getRules(p, unitId);
  }

  @Put('units/:unitId/rules')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  @Audit({ action: 'LIBRARY_RULES_UPDATED', entity: 'unit', idParam: 'unitId' })
  putRules(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Body() dto: LibraryRulesDto) {
    return this.admin.putRules(p, unitId, dto);
  }

  @Get('units/:unitId/resources')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  resources(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string) {
    return this.admin.listResources(p, unitId);
  }

  @Post('units/:unitId/resources')
  @StaffAuth(LIBRARY_DESK, { unitParam: 'unitId' })
  @Audit({ action: 'LIBRARY_RESOURCES_ADDED', entity: 'unit', idParam: 'unitId' })
  addResources(@CurrentPrincipal() p: Principal, @Param('unitId', ParseUUIDPipe) unitId: string, @Body() dto: ResourcesBulkDto) {
    return this.admin.addResources(p, unitId, dto.resources);
  }

  @Patch('resources/:id')
  @StaffAuth(LIBRARY_DESK)
  @Audit({ action: 'LIBRARY_RESOURCE_UPDATED', entity: 'library_resource', idParam: 'id' })
  updateResource(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateResourceDto) {
    return this.admin.updateResource(p, id, dto);
  }
}
