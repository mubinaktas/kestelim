import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { AppContentSection } from '../generated/prisma/enums';

export const APP_CONTENT_SECTIONS = Object.values(AppContentSection);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^[0-9+() -]{3,20}$/;
const HTTPS = /^https:\/\/[^\s"'<>]+$/;

export class AppContentQueryDto {
  @ApiPropertyOptional({ enum: APP_CONTENT_SECTIONS, description: 'Boşsa bütün bölümler' })
  @IsOptional()
  @IsEnum(AppContentSection)
  section?: AppContentSection;
}

export class AppContentItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, nullable: true, description: 'Uygulamanın kendi kaydının anahtarı; panelde eklenen kayıtta yoktur' })
  key!: string | null;

  @ApiProperty({ enum: APP_CONTENT_SECTIONS })
  section!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ type: String, nullable: true })
  imageUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Her satırda "Yazı | adres"; adres bir https adresi, tel:numara, uygulamanın bir ekranı (w/…) ya da ödeme sayfasıdır (pay)' })
  links!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Kestelim’e Sor bu sözcüklerden yanıtı bulur' })
  keywords!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Mahalle adı' })
  place!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2027-04-23' })
  startsOn!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2027-04-23' })
  endsOn!: string | null;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class AppContentPageDto {
  @ApiProperty({ type: [AppContentItemDto] })
  items!: AppContentItemDto[];
}

export class AdminAppContentItemDto extends AppContentItemDto {
  @ApiProperty()
  source!: string;

  @ApiProperty({ example: '2026-12-28' })
  sourceCheckedOn!: string;

  @ApiProperty()
  active!: boolean;
}

export class AppContentCountDto {
  @ApiProperty({ enum: APP_CONTENT_SECTIONS })
  section!: string;

  @ApiProperty()
  total!: number;

  @ApiProperty({ description: 'Uygulamada görünmeyenler' })
  hidden!: number;
}

export class AdminAppContentPageDto {
  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [AdminAppContentItemDto] })
  items!: AdminAppContentItemDto[];

  @ApiProperty({ type: [AppContentCountDto], description: 'Bölüm başına kayıt sayısı; süzgeçten etkilenmez' })
  sections!: AppContentCountDto[];
}

export class AdminAppContentQueryDto extends AppContentQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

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

export class AppContentInputDto {
  @ApiProperty({ enum: APP_CONTENT_SECTIONS })
  @IsEnum(AppContentSection)
  section!: AppContentSection;

  @ApiProperty({ minLength: 2, maxLength: 200 })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ minLength: 2, maxLength: 6000 })
  @IsString()
  @MinLength(2)
  @MaxLength(6000)
  body!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 1000 })
  @IsOptional()
  @MaxLength(1000)
  @Matches(HTTPS)
  imageUrl?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(PHONE)
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  links?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  keywords?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  place?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-04-23' })
  @IsOptional()
  @Matches(DATE)
  startsOn?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-04-23' })
  @IsOptional()
  @Matches(DATE)
  endsOn?: string | null;

  @ApiPropertyOptional({ minimum: 0, maximum: 100000, description: 'Boşsa bölümün sonuna eklenir' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  sortOrder?: number;

  @ApiProperty({ description: 'Bilginin kaynağı (zorunlu, CLAUDE.md §0.2)' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  source!: string;

  @ApiProperty({ example: '2026-12-28', description: 'Kaynağın kontrol edildiği gün; gelecek olamaz' })
  @Matches(DATE)
  sourceCheckedOn!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class AppContentPatchDto extends PartialType(AppContentInputDto) {}
