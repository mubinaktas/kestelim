import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class BookAppointmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  slotId!: string;

  @ApiPropertyOptional({ maxLength: 500, description: 'Optional note for the unit (no health or ID data)' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RescheduleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  slotId!: string;
}

export class CancelDto {
  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class MineQueryDto {
  @ApiPropertyOptional({ enum: ['upcoming', 'past'], default: 'upcoming' })
  @IsOptional()
  @IsIn(['upcoming', 'past'])
  scope?: 'upcoming' | 'past';
}

export class SlotQueryDto {
  @ApiPropertyOptional({ example: '2026-12-08', description: 'Local date (Europe/Istanbul); default today' })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-21', description: 'Inclusive; default from + 13 days; max 31 days' })
  @IsOptional()
  @IsString()
  to?: string;
}

class UnitRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) address!: string | null;
  @ApiProperty({ nullable: true, type: String }) phone!: string | null;
  @ApiProperty({ nullable: true, type: Number }) lat!: number | null;
  @ApiProperty({ nullable: true, type: Number }) lng!: number | null;
}

class ServiceRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: [String] }) requiredDocuments!: string[];
}

export class AppointmentDto {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ['BOOKED', 'CANCELLED_BY_USER', 'CANCELLED_BY_UNIT', 'COMPLETED', 'NO_SHOW'] }) status!: string;
  @ApiProperty({ example: 'ACD347' }) code!: string;
  @ApiProperty({ description: 'Render as QR; scanned at the desk' }) qrPayload!: string;
  @ApiProperty() startsAt!: string;
  @ApiProperty() endsAt!: string;
  @ApiProperty({ type: ServiceRefDto }) service!: ServiceRefDto;
  @ApiProperty({ type: UnitRefDto }) unit!: UnitRefDto;
  @ApiProperty({ nullable: true, type: String }) note!: string | null;
  @ApiProperty({ enum: ['APP', 'PHONE', 'WALK_IN'] }) channel!: string;
  @ApiProperty() changeable!: boolean;
  @ApiProperty({ nullable: true, type: String }) changeableUntil!: string | null;
  @ApiProperty({ nullable: true, type: String }) cancelledAt!: string | null;
  @ApiProperty() createdAt!: string;
}

export class SlotDto {
  @ApiProperty() id!: string;
  @ApiProperty() startsAt!: string;
  @ApiProperty() endsAt!: string;
  @ApiProperty() capacity!: number;
  @ApiProperty() available!: number;
  @ApiProperty({ enum: ['AVAILABLE', 'FULL', 'CLOSED', 'PAST'] }) state!: string;
}

export class PublicUnitDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ nullable: true, type: String }) address!: string | null;
  @ApiProperty({ nullable: true, type: String }) phone!: string | null;
  @ApiProperty({ nullable: true, type: Number }) lat!: number | null;
  @ApiProperty({ nullable: true, type: Number }) lng!: number | null;
  @ApiProperty({ type: 'object', additionalProperties: true }) workingHours!: unknown;
}

export class PublicServiceDto {
  @ApiProperty() id!: string;
  @ApiProperty() unitId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ type: [String] }) requiredDocuments!: string[];
  @ApiProperty() durationMinutes!: number;
  @ApiProperty() requiresAppointment!: boolean;
  @ApiProperty() cancelMinMinutes!: number;
  @ApiProperty() bookAheadDays!: number;
}

/** The unit block of a single service (where to go): K-173 found it sent but undocumented. */
export class PublicServiceUnitDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) address!: string | null;
  @ApiProperty({ nullable: true, type: String }) phone!: string | null;
  @ApiProperty({ nullable: true, type: Number }) lat!: number | null;
  @ApiProperty({ nullable: true, type: Number }) lng!: number | null;
}

export class PublicServiceDetailDto extends PublicServiceDto {
  @ApiProperty({ type: PublicServiceUnitDto }) unit!: PublicServiceUnitDto;
}
