import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PharmacyDto } from '../pharmacy.dto';

/** ISO-8601 instant with an explicit offset, e.g. 2026-12-08T18:30:00+03:00 — no ambiguous local times. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const PHONE = /^[0-9 ()+-]{7,20}$/;

export class AdminPharmacyQueryDto {
  @ApiPropertyOptional({ description: 'Part of the name' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}

export class PharmacyInputDto {
  @ApiProperty({ example: '[ÖRNEK] ECZANESİ' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty()
  @IsString()
  @Length(5, 300)
  address!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressNote!: string | null;

  @ApiProperty({ type: [String], example: ['0224 000 00 00'] })
  @IsArray()
  @ArrayMaxSize(5)
  @Matches(PHONE, { each: true })
  phones!: string[];

  // Bounds of Turkey: catches swapped latitude/longitude.
  @ApiPropertyOptional({ nullable: true, type: Number, example: 40.2 })
  @IsOptional()
  @IsNumber()
  @Min(35.8)
  @Max(42.2)
  lat!: number | null;

  @ApiPropertyOptional({ nullable: true, type: Number, example: 29.21 })
  @IsOptional()
  @IsNumber()
  @Min(25.6)
  @Max(44.9)
  lng!: number | null;
}

export class PharmacyPatchDto extends PartialType(PharmacyInputDto) {
  @ApiPropertyOptional({ description: 'false hides the pharmacy from the app (also for source-managed ones)' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class AdminPharmacyDto extends PharmacyDto {
  @ApiProperty()
  active!: boolean;

  @ApiProperty({ description: 'Kept up to date by the official source; only `active` can be changed' })
  sourceManaged!: boolean;
}

export class ShiftDateQueryDto {
  @ApiProperty({ example: '2026-12-08', description: 'Istanbul day; shifts that start on it' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;
}

export class CreateShiftDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  pharmacyId!: string;

  @ApiProperty({ example: '2026-12-08T18:30:00+03:00' })
  @Matches(INSTANT)
  startsAt!: string;

  @ApiProperty({ example: '2026-12-09T08:30:00+03:00', description: 'Exclusive; at most 48 hours after the start' })
  @Matches(INSTANT)
  endsAt!: string;
}

export class UpdateShiftDto {
  @ApiPropertyOptional({ example: '2026-12-08T18:30:00+03:00' })
  @IsOptional()
  @Matches(INSTANT)
  startsAt?: string;

  @ApiPropertyOptional({ example: '2026-12-09T08:30:00+03:00' })
  @IsOptional()
  @Matches(INSTANT)
  endsAt?: string;
}

class ShiftPharmacyDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class AdminShiftDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: ShiftPharmacyDto })
  pharmacy!: ShiftPharmacyDto;

  @ApiProperty({ example: '2026-12-08' })
  date!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  endsAt!: Date;

  @ApiProperty({ enum: ['SCRAPER', 'MANUAL'] })
  source!: 'SCRAPER' | 'MANUAL';

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
