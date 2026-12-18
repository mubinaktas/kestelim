import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { WasteType } from '../generated/prisma/enums';

export const WASTE_TYPES = Object.values(WasteType);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class WasteQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  neighborhoodId!: string;

  @ApiPropertyOptional({ example: '2026-12-17', description: 'İstanbul günü; varsayılan bugün' })
  @IsOptional()
  @Matches(DATE)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-23', description: 'Dahil; varsayılan from + 6, en çok 31 gün' })
  @IsOptional()
  @Matches(DATE)
  to?: string;
}

export class WasteItemDto {
  @ApiProperty({ enum: WASTE_TYPES })
  type!: string;

  @ApiProperty({ type: String, nullable: true, example: "20:00'den sonra çıkarın" })
  timeNote!: string | null;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ enum: ['SCHEDULED', 'CANCELLED', 'MOVED_AWAY', 'MOVED_HERE'] })
  status!: string;

  @ApiProperty({ type: String, nullable: true })
  reason!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'MOVED_AWAY: yeni gün; MOVED_HERE: asıl gün' })
  otherDate!: string | null;
}

export class WasteDayDto {
  @ApiProperty({ example: '2026-12-17' })
  date!: string;

  @ApiProperty({ type: [WasteItemDto] })
  items!: WasteItemDto[];
}

export class WasteNeighborhoodDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class WasteCalendarDto {
  @ApiProperty({ description: 'false: bu mahallenin takvimi henüz girilmedi' })
  configured!: boolean;

  @ApiProperty({ type: WasteNeighborhoodDto })
  neighborhood!: WasteNeighborhoodDto;

  @ApiProperty({ type: [WasteDayDto] })
  days!: WasteDayDto[];
}

// ── Panel ─────────────────────────────────────────────────────────────────────────────────

export class AdminWasteScheduleQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;
}

export class WasteScheduleInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  neighborhoodId!: string;

  @ApiProperty({ enum: WASTE_TYPES })
  @IsEnum(WasteType)
  type!: WasteType;

  @ApiProperty({ minimum: 0, maximum: 6, description: '0 = Pazartesi … 6 = Pazar' })
  @IsInt()
  @Min(0)
  @Max(6)
  weekday!: number;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  timeNote?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @ApiProperty({ example: '2026-12-01' })
  @Matches(DATE)
  activeFrom!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-03-31' })
  @IsOptional()
  @Matches(DATE)
  activeTo?: string | null;

  @ApiProperty({ description: 'Kaynak (zorunlu, CLAUDE.md §0.2)' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  source!: string;

  @ApiProperty({ example: '2026-12-17' })
  @Matches(DATE)
  sourceCheckedOn!: string;
}

/** All optional. A new day or time needs a new `sourceCheckedOn`. */
export class WasteSchedulePatchDto extends PartialType(WasteScheduleInputDto) {}

export class AdminWasteScheduleDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: WasteNeighborhoodDto })
  neighborhood!: WasteNeighborhoodDto;

  @ApiProperty({ enum: WASTE_TYPES })
  type!: string;

  @ApiProperty()
  weekday!: number;

  @ApiProperty({ type: String, nullable: true })
  timeNote!: string | null;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty()
  activeFrom!: string;

  @ApiProperty({ type: String, nullable: true })
  activeTo!: string | null;

  @ApiProperty()
  source!: string;

  @ApiProperty()
  sourceCheckedOn!: string;
}

export class AdminWasteExceptionQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01', description: 'Varsayılan bugün − 7' })
  @IsOptional()
  @Matches(DATE)
  from?: string;

  @ApiPropertyOptional({ example: '2027-01-31', description: 'Varsayılan from + 90' })
  @IsOptional()
  @Matches(DATE)
  to?: string;
}

export class WasteExceptionInputDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true, description: 'Boş: tüm ilçe' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string | null;

  @ApiPropertyOptional({ enum: WASTE_TYPES, nullable: true, description: 'Boş: tüm türler' })
  @IsOptional()
  @IsEnum(WasteType)
  type?: WasteType | null;

  @ApiProperty({ example: '2027-03-30' })
  @Matches(DATE)
  date!: string;

  @ApiProperty({ enum: ['CANCELLED', 'MOVED'] })
  @IsIn(['CANCELLED', 'MOVED'])
  kind!: 'CANCELLED' | 'MOVED';

  @ApiPropertyOptional({ example: '2027-03-31', description: 'MOVED için zorunlu; asıl günden en çok 14 gün uzakta' })
  @ValidateIf((o: WasteExceptionInputDto) => o.kind === 'MOVED' || o.movedTo !== undefined)
  @Matches(DATE)
  movedTo?: string;

  @ApiProperty({ minLength: 3, maxLength: 300, description: 'Vatandaşa gösterilir, ör. "Ramazan Bayramı"' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}

export class WasteExceptionPatchDto extends PartialType(WasteExceptionInputDto) {}

export class AdminWasteExceptionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: WasteNeighborhoodDto, nullable: true })
  neighborhood!: WasteNeighborhoodDto | null;

  @ApiProperty({ enum: WASTE_TYPES, nullable: true })
  type!: string | null;

  @ApiProperty()
  date!: string;

  @ApiProperty({ enum: ['CANCELLED', 'MOVED'] })
  kind!: string;

  @ApiProperty({ type: String, nullable: true })
  movedTo!: string | null;

  @ApiProperty()
  reason!: string;
}
