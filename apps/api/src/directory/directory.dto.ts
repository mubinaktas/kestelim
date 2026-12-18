import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const nullable = ({ value }: { value: unknown }) => (value === '' ? null : value);

export class BusinessQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() neighborhoodId?: string;

  @ApiPropertyOptional({ description: 'Ad içinde arama (en az 2 harf)', minLength: 2, maxLength: 60 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  q?: string;

  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000) page?: number;
  @ApiPropertyOptional({ default: 30, maximum: 100 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class AdminBusinessQueryDto extends BusinessQueryDto {
  @ApiPropertyOptional({ description: 'true: yalnızca pasif olanlar' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  inactiveOnly?: boolean;
}

export class CategoryInputDto {
  @ApiProperty({ minLength: 2, maxLength: 60 }) @IsString() @MinLength(2) @MaxLength(60) name!: string;

  @ApiPropertyOptional({ description: 'Simge anahtarı (küçük harf İngilizce, örn. bakery)', pattern: '^[a-z][a-z0-9_-]{1,30}$' })
  @IsOptional()
  @Transform(nullable)
  @Matches(/^[a-z][a-z0-9_-]{1,30}$/)
  icon?: string | null;

  @ApiPropertyOptional({ default: 0 }) @IsOptional() @Type(() => Number) @IsInt() @Min(-1000) @Max(1000) sortOrder?: number;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() active?: boolean;
}

export class CategoryPatchDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(60) name?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @Matches(/^[a-z][a-z0-9_-]{1,30}$/) icon?: string | null;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(-1000) @Max(1000) sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
}

export class BusinessInputDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() categoryId!: string;
  @ApiProperty({ minLength: 2, maxLength: 100 }) @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(500) description?: string | null;
  @ApiProperty({ minLength: 5, maxLength: 200 }) @IsString() @MinLength(5) @MaxLength(200) address!: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @Transform(nullable) @IsUUID() neighborhoodId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsNumber() lat?: number | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsNumber() lng?: number | null;
  @ApiPropertyOptional({ description: 'Sabit/cep (0224 …, +90 …) ya da 444 kısa numara' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(25) phone?: string | null;
  @ApiPropertyOptional({ description: 'http/https' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(200) website?: string | null;
  @ApiPropertyOptional({ maxLength: 200, example: 'Hafta içi 09:00–19:00, Pazar kapalı' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(200) hoursText?: string | null;

  @ApiProperty({ minLength: 3, maxLength: 200, description: 'Bilginin ve yayın izninin kaynağı (işletme sahibinin onayı, kamu kaydı …)' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  sourceNote!: string;

  @ApiProperty({ example: '2026-12-10', description: 'Bilginin en son doğrulandığı gün (bugünden ileri olamaz)' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  sourceCheckedOn!: string;

  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() active?: boolean;
}

export class BusinessPatchDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(500) description?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(5) @MaxLength(200) address?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsUUID() neighborhoodId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsNumber() lat?: number | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsNumber() lng?: number | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(25) phone?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(200) website?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(200) hoursText?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(3) @MaxLength(200) sourceNote?: string;
  @ApiPropertyOptional({ description: 'Ad, adres, telefon, saat ya da web değişirse zorunlu ve eskisinden yeni olmalı' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) sourceCheckedOn?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
}

export class DirectoryCategoryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) icon!: string | null;
  @ApiProperty({ description: 'Aktif işletme sayısı' }) businessCount!: number;
}

export class AdminCategoryDto extends DirectoryCategoryDto {
  @ApiProperty() sortOrder!: number;
  @ApiProperty() active!: boolean;
}

export class BusinessDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) categoryId!: string;
  @ApiProperty() categoryName!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty() address!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) neighborhoodId!: string | null;
  @ApiProperty({ type: String, nullable: true }) neighborhoodName!: string | null;
  @ApiProperty({ type: Number, nullable: true }) lat!: number | null;
  @ApiProperty({ type: Number, nullable: true }) lng!: number | null;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ type: String, nullable: true }) website!: string | null;
  @ApiProperty({ type: String, nullable: true }) hoursText!: string | null;
  @ApiProperty({ example: '2026-12-10', description: 'Bilginin son doğrulandığı gün; uygulama "… tarihinde kontrol edildi" gösterir' }) checkedOn!: string;
}

export class BusinessListDto {
  @ApiProperty({ type: [BusinessDto] }) items!: BusinessDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class AdminBusinessDto extends BusinessDto {
  @ApiProperty() sourceNote!: string;
  @ApiProperty() active!: boolean;
  @ApiProperty() updatedAt!: Date;
}

export class AdminBusinessListDto {
  @ApiProperty({ type: [AdminBusinessDto] }) items!: AdminBusinessDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
