import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { RequestMeta } from '../../audit/audit.types';
import { ApiError } from '../../common/api-error';
import { ReqMeta } from '../../common/request-meta.decorator';
import { CurrentStaff, StaffGuard, StaffPrincipal, StaffRoles } from '../../staff/staff.guard';
import {
  AdminPharmacyDto,
  AdminPharmacyQueryDto,
  AdminShiftDto,
  CreateShiftDto,
  PharmacyInputDto,
  PharmacyPatchDto,
  ShiftDateQueryDto,
  UpdateShiftDto,
} from './pharmacy-admin.dto';
import { AdminPharmacyView, AdminShiftView } from './pharmacy-admin.repository';
import { PharmacyAdminService, StaffActor } from './pharmacy-admin.service';

function instant(value: string | undefined, field: string): Date | undefined {
  if (value === undefined) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: [field] });
  return date;
}

const actorOf = (staff: StaffPrincipal, meta: RequestMeta): StaffActor => ({ actorId: staff.id, ...meta });

/** Duty-pharmacy corrections from the staff panel (CLAUDE.md §6.5, §8.1 "İçerik yönetimi"). */
@ApiTags('admin-pharmacies')
@ApiBearerAuth()
@UseGuards(StaffGuard)
@StaffRoles('CONTENT_EDITOR', 'ADMIN')
@Controller('admin')
export class PharmacyAdminController {
  constructor(private readonly admin: PharmacyAdminService) {}

  @Get('pharmacies')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminPharmacyDto] })
  list(@Query() query: AdminPharmacyQueryDto): Promise<AdminPharmacyView[]> {
    return this.admin.listPharmacies(query.q);
  }

  @Post('pharmacies')
  @ApiCreatedResponse({ type: AdminPharmacyDto })
  create(
    @Body() dto: PharmacyInputDto,
    @CurrentStaff() staff: StaffPrincipal,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminPharmacyView> {
    return this.admin.createPharmacy(
      { ...dto, addressNote: dto.addressNote ?? null, lat: dto.lat ?? null, lng: dto.lng ?? null },
      actorOf(staff, meta),
    );
  }

  @Patch('pharmacies/:id')
  @ApiOkResponse({ type: AdminPharmacyDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PharmacyPatchDto,
    @CurrentStaff() staff: StaffPrincipal,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminPharmacyView> {
    return this.admin.updatePharmacy(id, dto, actorOf(staff, meta));
  }

  @Get('pharmacy-shifts')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminShiftDto] })
  shifts(@Query() query: ShiftDateQueryDto): Promise<AdminShiftView[]> {
    return this.admin.listShifts(query.date);
  }

  @Post('pharmacy-shifts')
  @ApiCreatedResponse({ type: AdminShiftDto })
  createShift(
    @Body() dto: CreateShiftDto,
    @CurrentStaff() staff: StaffPrincipal,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminShiftView> {
    return this.admin.createShift(
      { pharmacyId: dto.pharmacyId, startsAt: instant(dto.startsAt, 'startsAt')!, endsAt: instant(dto.endsAt, 'endsAt')! },
      actorOf(staff, meta),
    );
  }

  @Patch('pharmacy-shifts/:id')
  @ApiOkResponse({ type: AdminShiftDto })
  updateShift(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateShiftDto,
    @CurrentStaff() staff: StaffPrincipal,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminShiftView> {
    return this.admin.updateShift(
      id,
      { startsAt: instant(dto.startsAt, 'startsAt'), endsAt: instant(dto.endsAt, 'endsAt') },
      actorOf(staff, meta),
    );
  }

  @Delete('pharmacy-shifts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteShift(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff: StaffPrincipal,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.admin.deleteShift(id, actorOf(staff, meta));
  }
}
