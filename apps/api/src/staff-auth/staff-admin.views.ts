import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { STAFF_ROLES } from '../authz/principal';

/** OpenAPI response shapes of /admin/staff and /admin/audit-logs (panel types are generated from these, K-103). */
export class StaffAccountDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ nullable: true, type: String, format: 'email' }) email!: string | null;
  @ApiProperty({ nullable: true, type: String }) fullName!: string | null;
  @ApiProperty({ enum: STAFF_ROLES }) role!: string;
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED', 'DELETED'] }) status!: string;
  @ApiProperty({ type: [String], format: 'uuid' }) unitIds!: string[];
  @ApiProperty() totpEnabled!: boolean;
  @ApiProperty() mustChangePassword!: boolean;
  @ApiProperty({ description: 'Locked after 5 failed sign-ins (15 min)' }) locked!: boolean;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) lastLoginAt!: string | null;
}

/** What a unit manager sees of their own team (GET /admin/staff?unitId=…, K-122). */
export class UnitTeamMemberDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ nullable: true, type: String }) fullName!: string | null;
  @ApiProperty({ enum: ['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF'] }) role!: string;
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED'] }) status!: string;
}

export class CreatedStaffAccountDto extends StaffAccountDto {
  @ApiProperty({ description: 'Shown once; must be changed at first sign-in' }) temporaryPassword!: string;
}

export class TemporaryPasswordDto {
  @ApiProperty({ description: 'Shown once; must be changed at next sign-in' }) temporaryPassword!: string;
}

export class AuditLogEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ nullable: true, type: String, format: 'uuid' }) actorId!: string | null;
  @ApiProperty({ example: 'STAFF_CREATED' }) action!: string;
  @ApiProperty({ example: 'user' }) entity!: string;
  @ApiProperty({ nullable: true, type: String }) entityId!: string | null;
  @ApiPropertyOptional({ nullable: true, type: Object, description: 'Redacted change set (secrets removed, phones masked)' })
  diff!: Record<string, unknown> | null;
  @ApiProperty({ nullable: true, type: String }) ip!: string | null;
  @ApiProperty({ nullable: true, type: String }) userAgent!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class AuditLogPageDto {
  @ApiProperty({ type: [AuditLogEntryDto] }) items!: AuditLogEntryDto[];
  @ApiProperty({ nullable: true, type: String, format: 'uuid', description: 'Pass as `before` for the next (older) page' })
  nextBefore!: string | null;
}
