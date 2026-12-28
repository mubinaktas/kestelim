import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsLatitude, IsLongitude, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from 'class-validator';
import { COMPLAINT_KINDS, COMPLAINT_STATUSES } from './complaint.types';

export class CreateComplaintDto {
  @ApiPropertyOptional({ enum: COMPLAINT_KINDS, default: 'COMPLAINT' })
  @IsOptional()
  @IsIn(COMPLAINT_KINDS)
  kind?: (typeof COMPLAINT_KINDS)[number];

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ minLength: 5, maxLength: 120, example: 'Sokak lambası yanmıyor' })
  @IsString()
  @Length(5, 120)
  title!: string;

  @ApiProperty({ minLength: 10, maxLength: 2000 })
  @IsString()
  @Length(10, 2000)
  description!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

  @ApiPropertyOptional({ example: 40.1987 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ example: 29.2123 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @Length(1, 300)
  addressText?: string;
}

/** The app's own form (K-247): names instead of ids, so that it also works when the lists could not be read. */
export class GuestComplaintDto {
  @ApiProperty({ example: 'Yol ve kaldırım', description: 'Aynı adlı konu yoksa "Diğer" konusuna düşer' })
  @IsString()
  @Length(2, 80)
  topic!: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @Length(1, 80)
  neighborhood?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @Length(1, 300)
  addressText?: string;

  @ApiProperty({ minLength: 10, maxLength: 4000 })
  @IsString()
  @Length(10, 4000)
  text!: string;

  @ApiProperty({ minLength: 3, maxLength: 120 })
  @IsString()
  @Length(3, 120)
  name!: string;

  @ApiPropertyOptional({ example: '0555 000 00 00' })
  @IsOptional()
  @Matches(/^[0-9+() -]{10,20}$/)
  phone?: string;

  @ApiPropertyOptional({ example: 40.1987 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ example: 29.2123 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;
}

export class CommentDto {
  @ApiProperty({ minLength: 2, maxLength: 2000 })
  @IsString()
  @Length(2, 2000)
  text!: string;
}

export class RateDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  score!: number;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  note?: string;
}

export class ReopenDto {
  @ApiProperty({ minLength: 5, maxLength: 1000, description: 'Why the problem is not solved' })
  @IsString()
  @Length(5, 1000)
  reason!: string;
}

export class PrecheckDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @Length(0, 120)
  title!: string;

  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @Length(0, 2000)
  description!: string;
}

export class SimilarQueryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 40.1987 })
  @Type(() => Number)
  @IsLatitude()
  lat!: number;

  @ApiProperty({ example: 29.2123 })
  @Type(() => Number)
  @IsLongitude()
  lng!: number;
}

export class PageQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 20;
}

// ── Response documentation ──

export class CategoryRedirectDto {
  @ApiProperty({ nullable: true, type: String, example: 'UEDAŞ' }) agency!: string | null;
  @ApiProperty({ nullable: true, type: String, example: '186' }) phone!: string | null;
  @ApiProperty({ nullable: true, type: String }) note!: string | null;
}

export class CategoryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ nullable: true, type: String }) icon!: string | null;
  @ApiProperty() acceptsSubmissions!: boolean;
  @ApiProperty({ nullable: true, type: CategoryRedirectDto }) redirect!: CategoryRedirectDto | null;
  @ApiProperty() slaHours!: number;
}

export class CategoryListDto {
  @ApiProperty({ description: 'Red banner above the form (112)' }) emergencyNotice!: string;
  @ApiProperty({ type: [CategoryDto] }) categories!: CategoryDto[];
}

export class CategoryRefDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}

export class SatisfactionDto {
  @ApiProperty() score!: number;
  @ApiProperty({ nullable: true, type: String }) note!: string | null;
}

export class CitizenComplaintDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'KST-2026-000123' }) trackingNo!: string;
  @ApiProperty({ enum: COMPLAINT_KINDS }) kind!: string;
  @ApiProperty({ type: CategoryRefDto }) category!: CategoryRefDto;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ enum: COMPLAINT_STATUSES }) status!: string;
  @ApiProperty({ nullable: true, type: String }) unitName!: string | null;
  @ApiProperty({ nullable: true, type: String, format: 'uuid' }) neighborhoodId!: string | null;
  @ApiProperty({ nullable: true, type: Number }) lat!: number | null;
  @ApiProperty({ nullable: true, type: Number }) lng!: number | null;
  @ApiProperty({ nullable: true, type: String }) addressText!: string | null;
  @ApiProperty({ nullable: true, type: String, format: 'date-time', description: 'Expected response (SLA) while open' })
  expectedBy!: Date | null;
  @ApiProperty() supportCount!: number;
  @ApiProperty({ nullable: true, type: SatisfactionDto }) satisfaction!: SatisfactionDto | null;
  @ApiProperty({ nullable: true, type: String }) moderationNotice!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ format: 'date-time' }) updatedAt!: Date;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) resolvedAt!: Date | null;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) closedAt!: Date | null;
  @ApiProperty({ description: 'Son açılıştan beri bildirim gönderilen bir değişiklik var (uygulama içi "yeni" işareti)' })
  hasUpdate!: boolean;
}

export class CitizenComplaintPageDto {
  @ApiProperty({ type: [CitizenComplaintDto] }) items!: CitizenComplaintDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}

export class CitizenEventDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() type!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ enum: ['CITIZEN', 'MUNICIPALITY', 'SYSTEM'] }) author!: string;
  @ApiProperty({ nullable: true, enum: COMPLAINT_STATUSES, type: String }) from!: string | null;
  @ApiProperty({ nullable: true, enum: COMPLAINT_STATUSES, type: String }) to!: string | null;
  @ApiProperty({ nullable: true, type: String }) text!: string | null;
  @ApiProperty({ nullable: true, type: Number }) score!: number | null;
}

export class CitizenActionsDto {
  @ApiProperty() canComment!: boolean;
  @ApiProperty() canRate!: boolean;
  @ApiProperty() canReopen!: boolean;
}

/** A photo on a complaint (K-068, K-081). Documented in K-173: it was sent but missing from the schema. */
export class ComplaintPhotoDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['CITIZEN', 'BEFORE', 'AFTER'], description: 'CITIZEN: sent with the complaint; BEFORE/AFTER: staff photos of the fix' })
  kind!: string;
  @ApiProperty() mime!: string;
  @ApiProperty({ nullable: true, type: Number }) width!: number | null;
  @ApiProperty({ nullable: true, type: Number }) height!: number | null;
  @ApiProperty({ nullable: true, type: String, description: 'Short-lived signed link (10 min); null if storage is unavailable' })
  url!: string | null;
  @ApiProperty({ nullable: true, type: String, description: 'Small JPEG for lists; null until processed, for WebP, or if storage is unavailable' })
  thumbUrl!: string | null;
  @ApiProperty({ enum: ['PENDING', 'CLEAN', 'FAILED', 'UNSCANNED'], description: 'Virus scan state (infected files are never listed)' })
  scanStatus!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
}

export class CitizenComplaintDetailDto {
  @ApiProperty({ type: CitizenComplaintDto }) complaint!: CitizenComplaintDto;
  @ApiProperty({ type: [CitizenEventDto] }) timeline!: CitizenEventDto[];
  @ApiProperty({ type: CitizenActionsDto }) actions!: CitizenActionsDto;
  @ApiProperty({ type: [ComplaintPhotoDto] }) photos!: ComplaintPhotoDto[];
}

/** Answer of POST /complaints: the detail plus whether the photos of a multipart submission failed to store. */
export class CreatedComplaintDto extends CitizenComplaintDetailDto {
  @ApiProperty({ description: 'True: the complaint is saved but its photos are not; retry them with POST /complaints/{id}/photos' })
  photoUploadFailed!: boolean;
}

export class PrecheckResultDto {
  @ApiProperty() flagged!: boolean;
  @ApiProperty({ type: [String], enum: ['PROFANITY', 'PERSONAL_DATA'] }) reasons!: string[];
  @ApiProperty({ type: [String], description: 'Polite Turkish warnings to show before sending' }) messages!: string[];
}

export class SimilarComplaintDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() categoryName!: string;
  @ApiProperty({ enum: COMPLAINT_STATUSES }) status!: string;
  @ApiProperty({ description: 'Rounded to 10 m' }) distanceMeters!: number;
  @ApiProperty() supportCount!: number;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty() supportedByMe!: boolean;
}

export class SimilarListDto {
  @ApiProperty({ type: [SimilarComplaintDto] }) items!: SimilarComplaintDto[];
}

export class SupportResultDto {
  @ApiProperty() supportCount!: number;
  @ApiProperty({ description: 'True if this citizen had already supported it (idempotent)' }) alreadySupported!: boolean;
}
