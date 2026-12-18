import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsLatitude, IsLongitude, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { LostFoundPhotoDto } from '../lost-found/lost-found.dto';

const PHASES = ['DRAFT', 'UPCOMING', 'SUBMISSIONS', 'JUDGING', 'VOTING', 'COUNTING', 'RESULTS'] as const;
const ENTRY_STATUSES = ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'WITHDRAWN'] as const;

export class PageQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class AdminEntriesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: ENTRY_STATUSES })
  @IsOptional()
  @IsIn(ENTRY_STATUSES)
  status?: (typeof ENTRY_STATUSES)[number];
}

export class ContestInputDto {
  @ApiProperty({ minLength: 3, maxLength: 100 })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  title!: string;

  @ApiProperty({ maxLength: 2000, description: 'Tema, kurallar, ödül; sade dille' })
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  description!: string;

  @ApiProperty({ format: 'date-time' }) @IsDateString() submissionsOpenAt!: string;
  @ApiProperty({ format: 'date-time' }) @IsDateString() submissionsCloseAt!: string;
  @ApiProperty({ format: 'date-time', description: 'Gönderim kapanışından önce olamaz' }) @IsDateString() votingOpensAt!: string;
  @ApiProperty({ format: 'date-time' }) @IsDateString() votingClosesAt!: string;

  @ApiPropertyOptional({ default: 3, minimum: 1, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  maxEntriesPerUser?: number;
}

export class ContestPatchDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(3) @MaxLength(100) title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(10) @MaxLength(2000) description?: string;
  @ApiPropertyOptional({ format: 'date-time', description: 'Yalnızca taslakta' }) @IsOptional() @IsDateString() submissionsOpenAt?: string;
  @ApiPropertyOptional({ format: 'date-time', description: 'Yalnızca taslakta' }) @IsOptional() @IsDateString() submissionsCloseAt?: string;
  @ApiPropertyOptional({ format: 'date-time', description: 'Yalnızca taslakta' }) @IsOptional() @IsDateString() votingOpensAt?: string;
  @ApiPropertyOptional({ format: 'date-time', description: 'Yalnızca taslakta' }) @IsOptional() @IsDateString() votingClosesAt?: string;
  @ApiPropertyOptional({ description: 'Yalnızca taslakta' }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10) maxEntriesPerUser?: number;
}

export class SubmitEntryDto {
  @ApiProperty({ minLength: 3, maxLength: 80 }) @IsString() @MinLength(3) @MaxLength(80) title!: string;

  @ApiPropertyOptional({ maxLength: 300 }) @IsOptional() @IsString() @MaxLength(300) caption?: string;

  @ApiPropertyOptional({ maxLength: 80, description: 'Çekildiği yer, örn. "Kestel Göleti"' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  locationName?: string;

  @ApiProperty({ minLength: 2, maxLength: 60, description: 'Fotoğrafın altında görünecek ad (takma ad olabilir)' })
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  photographerName!: string;

  @ApiProperty({ description: 'Fotoğrafın bana ait olduğunu ve belediyenin yarışma kapsamında göstermesine izin verdiğimi onaylıyorum (true olmalı)' })
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  rightsConsent!: boolean;

  @ApiPropertyOptional({
    default: false,
    description:
      'İsteğe bağlı, ayrı izin: fotoğraf yarışmadan sonra da uygulamanın manzara galerisinde fotoğrafçı adıyla gösterilebilir. Hesap silinince fotoğraf galeriden kaldırılır',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  galleryConsent?: boolean;
}

export class PromoteToGalleryDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120, description: 'Verilmezse gönderinin başlığı' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120, description: 'Verilmezse gönderideki yer adı' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  locationName?: string | null;

  @ApiPropertyOptional({ default: 0, minimum: 0, maximum: 10_000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;

  @ApiPropertyOptional({ default: true, description: 'false: galeriye gizli eklenir, sonra panelden açılır' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: -90, maximum: 90, description: 'lng ile birlikte' })
  @IsOptional()
  @IsLatitude()
  lat?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true, minimum: -180, maximum: 180, description: 'lat ile birlikte' })
  @IsOptional()
  @IsLongitude()
  lng?: number | null;
}

export class GalleryPromotionDto {
  @ApiProperty({ format: 'uuid' }) galleryPhotoId!: string;
  @ApiProperty({ format: 'uuid' }) entryId!: string;
  @ApiProperty({ format: 'uuid' }) contestId!: string;
  @ApiProperty({ description: 'Yarışmadaki sıra (eşit oyda aynı sıra)' }) rank!: number;
  @ApiProperty() votes!: number;
  @ApiProperty() title!: string;
  @ApiProperty() photographer!: string;
  @ApiProperty({ enum: ['CONTEST_CONSENT'] }) license!: 'CONTEST_CONSENT';
  @ApiProperty() licenseNote!: string;
  @ApiProperty() active!: boolean;
}

export class ContestVoteDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() entryId!: string;
}

export class RejectEntryDto {
  @ApiProperty({ minLength: 3, maxLength: 300, description: 'Gönderen kişiye gösterilir' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}

export class ContestDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ enum: PHASES }) phase!: string;
  @ApiProperty() submissionsOpenAt!: Date;
  @ApiProperty() submissionsCloseAt!: Date;
  @ApiProperty() votingOpensAt!: Date;
  @ApiProperty() votingClosesAt!: Date;
  @ApiProperty() maxEntriesPerUser!: number;
}

export class AdminContestDto extends ContestDto {
  @ApiProperty({ type: Date, nullable: true }) publishedAt!: Date | null;
  @ApiProperty({ type: Date, nullable: true }) resultsPublishedAt!: Date | null;
  @ApiProperty({ description: 'Durumlara göre gönderi sayıları' }) entryCounts!: Record<string, number>;
  @ApiProperty() votes!: number;
}

export class ContestEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: String, nullable: true }) caption!: string | null;
  @ApiProperty({ type: String, nullable: true }) locationName!: string | null;
  @ApiProperty() photographerName!: string;
  @ApiProperty({ type: LostFoundPhotoDto, nullable: true }) photo!: LostFoundPhotoDto | null;
}

export class ContestEntryListDto {
  @ApiProperty({ type: [ContestEntryDto] }) items!: ContestEntryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class MyEntryDto extends ContestEntryDto {
  @ApiProperty({ format: 'uuid' }) contestId!: string;
  @ApiProperty({ enum: ENTRY_STATUSES }) status!: string;
  @ApiProperty({ type: String, nullable: true }) rejectionReason!: string | null;
  @ApiProperty({ description: 'Galeri izni verildi mi' }) galleryConsent!: boolean;
  @ApiProperty() createdAt!: Date;
}

export class AdminEntryDto extends MyEntryDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) userId!: string | null;
  @ApiProperty() votes!: number;
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Galeriye alındıysa galeri fotoğrafı' }) galleryPhotoId!: string | null;
}

export class AdminEntryListDto {
  @ApiProperty({ type: [AdminEntryDto] }) items!: AdminEntryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class RankedEntryDto extends ContestEntryDto {
  @ApiProperty({ description: '1 = birinci; eşit oyda aynı sıra' }) rank!: number;
  @ApiProperty() votes!: number;
}

export class ContestResultsDto {
  @ApiProperty({ format: 'uuid' }) contestId!: string;
  @ApiProperty() totalVotes!: number;
  @ApiProperty({ type: [RankedEntryDto] }) ranking!: RankedEntryDto[];
}

export class MyContestVoteDto {
  @ApiProperty({ format: 'uuid' }) contestId!: string;
  @ApiProperty({ format: 'uuid' }) entryId!: string;
  @ApiProperty() votedAt!: Date;
}
