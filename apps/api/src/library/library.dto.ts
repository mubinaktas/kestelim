import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AvailabilityQueryDto {
  @ApiProperty({ example: '2026-12-08' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @ApiProperty({ example: 600 }) @Type(() => Number) @IsInt() @Min(0) @Max(1440) startMinute!: number;
  @ApiProperty({ example: 720 }) @Type(() => Number) @IsInt() @Min(0) @Max(1440) endMinute!: number;
}

export class ReserveDto {
  @ApiPropertyOptional({ description: 'Library unit; required when resourceId is omitted' }) @IsOptional() @IsUUID() unitId?: string;
  @ApiPropertyOptional({ description: 'Omit to get the best free desk' }) @IsOptional() @IsUUID() resourceId?: string;
  @ApiProperty({ example: '2026-12-08' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @ApiProperty({ example: 600 }) @IsInt() @Min(0) @Max(1440) startMinute!: number;
  @ApiProperty({ example: 720 }) @IsInt() @Min(0) @Max(1440) endMinute!: number;
  @ApiPropertyOptional({ type: [String], example: ['POWER'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) zone?: string;
}

export class LibraryCheckInDto {
  @ApiProperty() @IsString() @MaxLength(200) qrPayload!: string;
}

export class DayQueryDto {
  @ApiProperty({ example: '2026-12-08' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
}

export class ResourceDto {
  @ApiProperty({ enum: ['DESK', 'ROOM', 'EVENT'] }) @IsIn(['DESK', 'ROOM', 'EVENT']) type!: 'DESK' | 'ROOM' | 'EVENT';
  @ApiProperty({ example: 'Masa 12' }) @IsString() @Length(1, 80) name!: string;
  @ApiPropertyOptional({ example: 'Üst okuma salonu' }) @IsOptional() @IsString() @MaxLength(80) zone?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(-5) @Max(50) floor?: number;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() @Min(1) @Max(500) capacity?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(10) @IsString({ each: true }) features?: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) layoutX?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000) layoutY?: number;
}

export class UpdateResourceDto extends ResourceDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(['DESK', 'ROOM', 'EVENT']) declare type: 'DESK' | 'ROOM' | 'EVENT';
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 80) declare name: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
}

export class ResourcesBulkDto {
  @ApiProperty({ type: [ResourceDto] })
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ResourceDto)
  resources!: ResourceDto[];
}

class ExamPeriodDto {
  @ApiProperty() @Matches(/^\d{4}-\d{2}-\d{2}$/) from!: string;
  @ApiProperty() @Matches(/^\d{4}-\d{2}-\d{2}$/) to!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(30) @Max(1440) maxMinutesPerDay?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(30) @Max(1440) maxBlockMinutes?: number;
}

export class LibraryRulesDto {
  @ApiProperty() @IsInt() @Min(0) @Max(1439) openMinute!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(1440) closeMinute!: number;
  @ApiProperty() @IsIn([15, 30, 60]) slotGranularityMin!: number;
  @ApiProperty() @IsInt() @Min(15) @Max(1440) maxBlockMinutes!: number;
  @ApiProperty() @IsInt() @Min(15) @Max(1440) maxMinutesPerDay!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(14) bookAheadDays!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(60) checkinEarlyMinutes!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(120) checkinGraceMinutes!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(50) noShowLimit!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(365) noShowWindowDays!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(365) noShowBlockDays!: number;
  @ApiProperty({ type: [ExamPeriodDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ExamPeriodDto)
  examPeriods!: ExamPeriodDto[];
}

// ───────────── events (K-037) ─────────────

export class LibraryEventDto {
  @ApiProperty() @IsString() @Length(3, 120) title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) place?: string;
  @ApiPropertyOptional({ example: '7–12 yaş, bir veli ile' }) @IsOptional() @IsString() @MaxLength(200) audienceNote?: string;
  @ApiProperty() @IsDateString() startsAt!: string;
  @ApiProperty() @IsDateString() endsAt!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(2000) capacity!: number;
  @ApiPropertyOptional({ default: 10 }) @IsOptional() @IsInt() @Min(0) @Max(500) waitlistCapacity?: number;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() @Min(1) @Max(6) maxSeatsPerRegistration?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() registrationOpensAt?: string;
}

export class UpdateLibraryEventDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(3, 120) title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) place?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) audienceNote?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(2000) capacity?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(500) waitlistCapacity?: number;
}

export class CancelLibraryEventDto {
  @ApiProperty() @IsString() @Length(3, 300) reason!: string;
}

export class RegisterEventDto {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() @Min(1) @Max(6) seats?: number;
}

// ───────────── public rules summary (K-108) ─────────────

export class ExamPeriodViewDto {
  @ApiProperty({ example: '2027-01-04', description: 'Istanbul day, inclusive' }) from!: string;
  @ApiProperty({ example: '2027-01-22' }) to!: string;
  @ApiPropertyOptional() maxMinutesPerDay?: number;
  @ApiPropertyOptional() maxBlockMinutes?: number;
}

export class LibraryTodayRulesDto {
  @ApiProperty({ example: '2026-12-11' }) date!: string;
  @ApiProperty({ description: 'Daily limit in effect today (exam period applied)' }) maxMinutesPerDay!: number;
  @ApiProperty({ description: 'Longest single booking today' }) maxBlockMinutes!: number;
  @ApiProperty({ type: ExamPeriodViewDto, nullable: true }) examPeriod!: ExamPeriodViewDto | null;
}

export class LibraryPublicRulesDto {
  @ApiProperty({ description: 'Opening, minutes after local midnight (540 = 09:00)' }) openMinute!: number;
  @ApiProperty({ description: 'Closing (1440 = 24:00)' }) closeMinute!: number;
  @ApiProperty({ description: 'Bookings start and end on this grid' }) slotGranularityMin!: number;
  @ApiProperty() maxBlockMinutes!: number;
  @ApiProperty() maxMinutesPerDay!: number;
  @ApiProperty({ description: 'How many days ahead one may book (0 = today only)' }) bookAheadDays!: number;
  @ApiProperty({ description: 'QR check-in opens this many minutes before the start' }) checkinEarlyMinutes!: number;
  @ApiProperty({ description: 'Unclaimed bookings are released this many minutes after the start' }) checkinGraceMinutes!: number;
  @ApiProperty({ description: 'No-shows within noShowWindowDays that trigger a booking block' }) noShowLimit!: number;
  @ApiProperty() noShowWindowDays!: number;
  @ApiProperty({ description: 'Length of the booking block' }) noShowBlockDays!: number;
  @ApiProperty({ type: [ExamPeriodViewDto] }) examPeriods!: ExamPeriodViewDto[];
  @ApiProperty({ type: LibraryTodayRulesDto }) today!: LibraryTodayRulesDto;
}
