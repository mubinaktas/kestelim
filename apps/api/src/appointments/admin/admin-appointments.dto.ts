import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsObject,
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

export class CreateUnitDto {
  @ApiProperty() @IsString() @Length(2, 120) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(32) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsLatitude() lat?: number;
  @ApiPropertyOptional() @IsOptional() @IsLongitude() lng?: number;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true }) @IsOptional() @IsObject() workingHours?: Record<string, unknown>;
  @ApiPropertyOptional({ description: 'Where the data comes from (CLAUDE.md §0.2)' }) @IsOptional() @IsString() @MaxLength(300) source?: string;
}

export class UpdateUnitDto extends CreateUnitDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 120) declare name: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateServiceDto {
  @ApiProperty() @IsString() @Length(2, 120) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  requiredDocuments?: string[];
  @ApiProperty({ example: 20 }) @IsInt() @Min(5) @Max(480) durationMinutes!: number;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() requiresAppointment?: boolean;
  @ApiPropertyOptional({ type: 'object', additionalProperties: { type: 'integer' }, description: 'K-031 rule overrides' })
  @IsOptional()
  @IsObject()
  bookingRules?: Record<string, number>;
}

export class UpdateServiceDto extends CreateServiceDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 120) declare name: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(5) @Max(480) declare durationMinutes: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
}

export class SlotTemplateDto {
  @ApiProperty({ minimum: 0, maximum: 6, description: '0 = Monday' }) @IsInt() @Min(0) @Max(6) weekday!: number;
  @ApiProperty({ example: 510, description: 'Minutes after local midnight (08:30 = 510)' }) @IsInt() @Min(0) @Max(1439) startMinute!: number;
  @ApiProperty({ example: 720 }) @IsInt() @Min(1) @Max(1440) endMinute!: number;
  @ApiProperty({ example: 20 }) @IsInt() @Min(5) @Max(480) slotMinutes!: number;
  @ApiProperty({ example: 2 }) @IsInt() @Min(1) @Max(500) capacity!: number;
  @ApiProperty({ example: '2026-12-08' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) activeFrom!: string;
  @ApiPropertyOptional({ example: '2027-06-30' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) activeTo?: string;
}

export class ReplaceTemplatesDto {
  @ApiProperty({ type: [SlotTemplateDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SlotTemplateDto)
  templates!: SlotTemplateDto[];
}

export class GenerateSlotsDto {
  @ApiPropertyOptional({ description: 'Days ahead; default = the service booking horizon' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(180)
  days?: number;
}

export class DayListQueryDto {
  @ApiProperty({ example: '2026-12-08' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() serviceId?: string;
}

export class CheckInDto {
  @ApiPropertyOptional({ description: 'Scanned QR content' }) @IsOptional() @IsString() @MaxLength(200) qrPayload?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() appointmentId?: string;
  @ApiPropertyOptional({ example: 'ACD347', description: 'Code read out by the citizen' })
  @IsOptional()
  @Matches(/^[A-Za-z0-9]{6}$/)
  code?: string;
}

export class UnitCancelDto {
  @ApiProperty({ example: 'Personel izni' }) @IsString() @Length(3, 300) reason!: string;
}

export class CreateSlotExceptionDto {
  @ApiProperty() @IsUUID() unitId!: string;
  @ApiPropertyOptional({ description: 'Only this service; omit for the whole unit' }) @IsOptional() @IsUUID() serviceId?: string;
  @ApiProperty({ example: '2026-12-31T21:00:00.000Z' }) @IsDateString() startsAt!: string;
  @ApiProperty({ example: '2027-01-01T21:00:00.000Z' }) @IsDateString() endsAt!: string;
  @ApiProperty({ example: 'Yılbaşı tatili' }) @IsString() @Length(3, 300) reason!: string;
}

export class PhoneBookingDto {
  @ApiProperty({ example: '0532 123 45 67' }) @IsString() @MaxLength(32) phone!: string;
  @ApiPropertyOptional({ example: 'Ayşe Yılmaz' }) @IsOptional() @IsString() @Length(2, 100) fullName?: string;
  @ApiProperty() @IsUUID() slotId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class ExceptionRangeQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01T00:00:00.000Z' }) @IsOptional() @IsDateString() from?: string;
  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' }) @IsOptional() @IsDateString() to?: string;
}
