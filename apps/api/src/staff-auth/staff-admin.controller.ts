import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags, ApiExtraModels } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsEmail, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type { Request } from 'express';
import type { Role } from '../auth/auth.types';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import { Principal, STAFF_ROLES } from '../authz/principal';
import { StaffAdminService } from './staff-admin.service';
import { ApiError } from '../common/api-error';
import { AuditLogPageDto, CreatedStaffAccountDto, StaffAccountDto, TemporaryPasswordDto, UnitTeamMemberDto } from './staff-admin.views';

class CreateStaffDto {
  @ApiProperty() @IsEmail() @MaxLength(254) email!: string;
  @ApiProperty() @IsString() @Length(2, 100) fullName!: string;
  @ApiProperty({ enum: STAFF_ROLES }) @IsIn(STAFF_ROLES as Role[]) role!: Role;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true }) unitIds!: string[];
}

class UpdateStaffDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 100) fullName?: string;
  @ApiPropertyOptional({ enum: STAFF_ROLES }) @IsOptional() @IsIn(STAFF_ROLES as Role[]) role?: Role;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(50) @IsUUID('all', { each: true }) unitIds?: string[];
  @ApiPropertyOptional({ enum: ['ACTIVE', 'SUSPENDED'] }) @IsOptional() @IsIn(['ACTIVE', 'SUSPENDED']) status?: 'ACTIVE' | 'SUSPENDED';
}

class StaffListQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Birim müdürü için zorunlu ve yalnızca kendi birimi; yöneticiler için süzgeç' })
  @IsOptional()
  @IsUUID()
  unitId?: string;
}

class AuditQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() actorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) entity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) entityId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(64) action?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() from?: string;
  @ApiPropertyOptional() @IsOptional() @IsISO8601() to?: string;
  @ApiPropertyOptional({ description: 'Cursor: nextBefore of the previous page' }) @IsOptional() @IsUUID() before?: string;
  @ApiPropertyOptional({ default: 50, maximum: 200 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit?: number;
}

const ADMINS = ['ADMIN', 'SUPER_ADMIN'] as const;

function meta(req: Request) {
  return { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

/** Panel user & role management and the audit trail (CLAUDE.md §8.1). */
@ApiTags('admin-staff')
@ApiExtraModels(UnitTeamMemberDto)
@Controller('admin')
@StaffAuth(ADMINS)
export class StaffAdminController {
  constructor(private readonly staff: StaffAdminService) {}

  @Get('staff')
  @StaffAuth(['UNIT_MANAGER', ...ADMINS])
  @ApiOperation({
    summary: 'Panel hesapları (yönetici) · kendi biriminin ekibi (birim müdürü)',
    description:
      'ADMIN/SUPER_ADMIN: tüm hesaplar (`unitId` süzgeç), `StaffAccountDto[]`. UNIT_MANAGER: `unitId` zorunlu (yoksa 400) ve yalnızca kendi birimi (başka birim 404); yalnızca birim rolleri (STAFF, UNIT_MANAGER, LIBRARY_STAFF) ve yalnızca `UnitTeamMemberDto[]` alanları (e-posta, 2FA, kilit, diğer birimler yok).',
  })
  @ApiOkResponse({ type: [StaffAccountDto], description: 'ADMIN/SUPER_ADMIN şekli. UNIT_MANAGER yanıtı `UnitTeamMemberDto[]` (id, fullName, role, status).' })
  list(@CurrentPrincipal() p: Principal, @Query() q: StaffListQueryDto) {
    if (p.role === 'UNIT_MANAGER') {
      if (!q.unitId) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['unitId'] });
      return this.staff.unitTeam(p, q.unitId);
    }
    return this.staff.list(q.unitId);
  }

  @Post('staff')
  @ApiOperation({ summary: 'Create a panel account; returns a one-time temporary password (must be changed)' })
  @ApiCreatedResponse({ type: CreatedStaffAccountDto })
  create(@CurrentPrincipal() p: Principal, @Body() dto: CreateStaffDto, @Req() req: Request) {
    return this.staff.create(p, dto, meta(req));
  }

  @Get('staff/:userId')
  @ApiOkResponse({ type: StaffAccountDto })
  @ApiNotFoundResponse({ description: 'NOT_FOUND (no panel account with this id)' })
  one(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.staff.one(userId);
  }

  @Patch('staff/:userId')
  @ApiOkResponse({ type: StaffAccountDto })
  update(@CurrentPrincipal() p: Principal, @Param('userId', ParseUUIDPipe) userId: string, @Body() dto: UpdateStaffDto, @Req() req: Request) {
    return this.staff.update(p, userId, dto, meta(req));
  }

  @Post('staff/:userId/reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TemporaryPasswordDto })
  resetPassword(@CurrentPrincipal() p: Principal, @Param('userId', ParseUUIDPipe) userId: string, @Req() req: Request) {
    return this.staff.resetPassword(p, userId, meta(req));
  }

  @Post('staff/:userId/reset-2fa')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffAccountDto })
  resetTwoFactor(@CurrentPrincipal() p: Principal, @Param('userId', ParseUUIDPipe) userId: string, @Req() req: Request) {
    return this.staff.resetTwoFactor(p, userId, meta(req));
  }

  @Post('staff/:userId/unlock')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: StaffAccountDto })
  unlock(@CurrentPrincipal() p: Principal, @Param('userId', ParseUUIDPipe) userId: string, @Req() req: Request) {
    return this.staff.unlock(p, userId, meta(req));
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Audit trail, newest first (append-only table)' })
  @ApiOkResponse({ type: AuditLogPageDto })
  auditLogs(@Query() q: AuditQueryDto) {
    return this.staff.auditLogs(q);
  }
}
