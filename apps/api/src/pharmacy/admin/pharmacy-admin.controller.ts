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
  Req,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../../authz/auth.decorators';
import type { Principal } from '../../authz/principal';
import { ApiError } from '../../common/api-error';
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

function actorOf(p: Principal, req: Request): StaffActor {
  return { actorId: p.userId, ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

/** Pharmacy data is content (CLAUDE.md §8.1 "İçerik yönetimi"), not unit-scoped. */
const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

/** Duty-pharmacy corrections from the staff panel (CLAUDE.md §6.5, §8.1 "İçerik yönetimi"). */
@ApiTags('admin-pharmacies')
@StaffAuth(CONTENT_ROLES)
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
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminPharmacyView> {
    return this.admin.createPharmacy(
      { ...dto, addressNote: dto.addressNote ?? null, lat: dto.lat ?? null, lng: dto.lng ?? null },
      actorOf(p, req),
    );
  }

  @Patch('pharmacies/:id')
  @ApiOkResponse({ type: AdminPharmacyDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PharmacyPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminPharmacyView> {
    return this.admin.updatePharmacy(id, dto, actorOf(p, req));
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
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminShiftView> {
    return this.admin.createShift(
      { pharmacyId: dto.pharmacyId, startsAt: instant(dto.startsAt, 'startsAt')!, endsAt: instant(dto.endsAt, 'endsAt')! },
      actorOf(p, req),
    );
  }

  @Patch('pharmacy-shifts/:id')
  @ApiOkResponse({ type: AdminShiftDto })
  updateShift(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateShiftDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminShiftView> {
    return this.admin.updateShift(
      id,
      { startsAt: instant(dto.startsAt, 'startsAt'), endsAt: instant(dto.endsAt, 'endsAt') },
      actorOf(p, req),
    );
  }

  @Delete('pharmacy-shifts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteShift(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<void> {
    return this.admin.deleteShift(id, actorOf(p, req));
  }
}
