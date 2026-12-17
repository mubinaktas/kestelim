import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { OutageUtility } from '../generated/prisma/enums';

export const OUTAGE_UTILITIES = Object.values(OutageUtility);
const STATUSES = ['PLANNED', 'ACTIVE', 'ENDED', 'RESOLVED'] as const;
const PHONE = /^[0-9+() -]{3,20}$/;

export class OutageQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Yalnızca ilçe geneli ve bu mahalleyi etkileyenler' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

  @ApiPropertyOptional({ enum: OUTAGE_UTILITIES })
  @IsOptional()
  @IsEnum(OutageUtility)
  utility?: OutageUtility;
}

export class OutageDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: OUTAGE_UTILITIES })
  utility!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ example: 'BUSKİ' })
  provider!: string;

  @ApiProperty({ type: String, nullable: true, example: '185' })
  providerPhone!: string | null;

  @ApiProperty({ type: [String], description: 'Boş = tüm ilçe' })
  neighborhoodIds!: string[];

  @ApiProperty()
  districtWide!: boolean;

  @ApiProperty({ type: String, nullable: true, description: 'Etkilenen sokak/bölge, serbest metin' })
  affectedArea!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, description: 'Tahmini bitiş; boş = belli değil' })
  endsAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  resolvedAt!: Date | null;

  @ApiProperty({ enum: STATUSES, description: 'ENDED = tahmini bitiş geçti, giderildiği teyit edilmedi' })
  status!: string;

  @ApiProperty()
  urgent!: boolean;
}

export class OutagePageDto {
  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty({ type: [OutageDto] })
  items!: OutageDto[];
}

export class AdminOutageQueryDto {
  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit: number = 50;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}

export class OutageInputDto {
  @ApiProperty({ enum: OUTAGE_UTILITIES })
  @IsEnum(OutageUtility)
  utility!: OutageUtility;

  @ApiProperty({ minLength: 3, maxLength: 150 })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @ApiProperty({ maxLength: 3000 })
  @IsString()
  @MinLength(3)
  @MaxLength(3000)
  description!: string;

  @ApiProperty({ example: 'BUSKİ' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  provider!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '185' })
  @IsOptional()
  @Matches(PHONE)
  providerPhone?: string | null;

  @ApiPropertyOptional({ type: [String], description: 'Boş ya da yok = tüm ilçe' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  neighborhoodIds?: string[];

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  affectedArea?: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString({ strict: true })
  startsAt!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  @IsOptional()
  @IsDateString({ strict: true })
  endsAt?: string | null;

  @ApiProperty({ description: 'Kurum duyurusunun bağlantısı ya da yazılı bildirim (zorunlu, §0.2)' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  source!: string;

  @ApiPropertyOptional({ default: false, description: 'Ani/acil kesinti: listede ve bildirimde öne çıkar' })
  @IsOptional()
  @IsBoolean()
  urgent?: boolean;

  @ApiPropertyOptional({ default: false, description: 'Etkilenen mahallelere bildirim gönderilsin' })
  @IsOptional()
  @IsBoolean()
  requestPush?: boolean;
}

/** All optional; push is requested with its own endpoint after creation. */
export class OutagePatchDto extends PartialType(OmitType(OutageInputDto, ['requestPush'] as const)) {}

export class AdminOutageDto extends OutageDto {
  @ApiProperty()
  source!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  pushRequestedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  pushSentAt!: Date | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Bildirimin ulaştığı cihaz sayısı' })
  pushRecipients!: number | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class AdminOutagePageDto {
  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [AdminOutageDto] })
  items!: AdminOutageDto[];
}
