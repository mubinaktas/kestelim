import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PoiCategory } from '../generated/prisma/enums';
import { PictureAddress } from '../common/picture-address';

export const POI_CATEGORIES = Object.values(PoiCategory);
/** Map layers: POI categories plus pharmacies and market places from their own tables. */
export const MAP_CATEGORIES = [...POI_CATEGORIES, 'PHARMACY', 'MARKET_PLACE'] as const;
export type MapCategory = (typeof MAP_CATEGORIES)[number];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^[0-9+() -]{3,20}$/;

export class MapQueryDto {
  @ApiPropertyOptional({ enum: MAP_CATEGORIES, isArray: true, description: 'Virgülle ayrılmış; boşsa hepsi' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsIn(MAP_CATEGORIES, { each: true })
  category?: MapCategory[];

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;
}

export class MapNeighborhoodDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class MapItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['POI', 'PHARMACY', 'MARKET'], description: 'Hangi tablodan geldiği; ayrıntı ucu buna göre seçilir' })
  kind!: string;

  @ApiProperty({ enum: MAP_CATEGORIES })
  category!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  address!: string | null;

  @ApiProperty()
  lat!: number;

  @ApiProperty()
  lng!: number;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Serbest metin, ör. "Hafta içi 08:00-17:00"' })
  openingHours!: string | null;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true })
  imageUrl!: string | null;

  @ApiProperty({ type: MapNeighborhoodDto, nullable: true })
  neighborhood!: MapNeighborhoodDto | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-17', description: 'Bilginin son doğrulandığı gün' })
  sourceCheckedOn!: string | null;
}

export class MapPageDto {
  @ApiProperty({ description: 'false: önemli yerler henüz girilmedi (eczane/pazar yine gelebilir)' })
  configured!: boolean;

  @ApiProperty({ type: [MapItemDto] })
  items!: MapItemDto[];
}

export class AdminPoiQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: POI_CATEGORIES })
  @IsOptional()
  @IsEnum(PoiCategory)
  category?: PoiCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ default: 100, minimum: 1, maximum: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit: number = 100;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}

export class PoiInputDto {
  @ApiProperty({ minLength: 2, maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name!: string;

  @ApiProperty({ enum: POI_CATEGORIES })
  @IsEnum(PoiCategory)
  category!: PoiCategory;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string | null;

  @ApiProperty()
  @IsNumber()
  lat!: number;

  @ApiProperty()
  @IsNumber()
  lng!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(PHONE)
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  openingHours?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 3000 })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string | null;

  @PictureAddress()
  imageUrl?: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string | null;

  @ApiProperty({ description: 'Bilginin kaynağı (zorunlu, CLAUDE.md §0.2)' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  source!: string;

  @ApiProperty({ example: '2026-12-17', description: 'Kaynağın kontrol edildiği gün; gelecek olamaz' })
  @Matches(DATE)
  sourceCheckedOn!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

/** All optional. Changing location, phone, address or hours needs a new `sourceCheckedOn`. */
export class PoiPatchDto extends PartialType(PoiInputDto) {}

export class AdminPoiDto extends MapItemDto {
  @ApiProperty()
  source!: string;

  @ApiProperty()
  active!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class AdminPoiPageDto {
  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [AdminPoiDto] })
  items!: AdminPoiDto[];
}
