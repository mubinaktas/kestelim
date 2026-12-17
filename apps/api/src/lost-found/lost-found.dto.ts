import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { CATEGORIES, REPORT_REASONS } from './lost-found-rules';

const KINDS = ['LOST', 'FOUND'] as const;
const STATUSES = ['PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'CLOSED'] as const;
const CLOSE_REASONS = ['RESOLVED', 'WITHDRAWN', 'EXPIRED', 'REMOVED'] as const;

export class CreateLostFoundDto {
  @ApiProperty({ enum: KINDS, description: 'LOST: kaybettim, FOUND: buldum' })
  @IsIn(KINDS)
  kind!: (typeof KINDS)[number];

  @ApiProperty({ enum: CATEGORIES })
  @IsIn(CATEGORIES)
  category!: (typeof CATEGORIES)[number];

  @ApiProperty({ minLength: 3, maxLength: 80 })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  title!: string;

  @ApiProperty({ minLength: 10, maxLength: 1000 })
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  description!: string;

  @ApiProperty({ example: '2026-12-16', description: 'Kaybedildiği / bulunduğu gün (Türkiye saati, en çok 60 gün önce)' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  eventDate!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

  @ApiPropertyOptional({ maxLength: 120, description: 'Serbest yer tarifi; açık ev adresi yazmayın' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  placeText?: string;

  @ApiPropertyOptional({
    description: 'İsteğe bağlı iletişim numarası (cep). Yalnızca giriş yapmış vatandaşlar görür; ilan kapanınca silinir',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  contactPhone?: string;
}

export class LostFoundListQueryDto {
  @ApiPropertyOptional({ enum: KINDS })
  @IsOptional()
  @IsIn(KINDS)
  kind?: (typeof KINDS)[number];

  @ApiPropertyOptional({ enum: CATEGORIES })
  @IsOptional()
  @IsIn(CATEGORIES)
  category?: (typeof CATEGORIES)[number];

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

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

export class AdminLostFoundQueryDto extends LostFoundListQueryDto {
  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];

  @ApiPropertyOptional({ description: 'true: yalnızca bakılmamış vatandaş bildirimi olan ilanlar, en çok bildirilen önce (K-126)' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  reported?: boolean;
}

export class CloseLostFoundDto {
  @ApiProperty({ enum: ['RESOLVED', 'WITHDRAWN'], description: 'RESOLVED: eşyaya kavuştum / sahibine ulaştı; WITHDRAWN: vazgeçtim' })
  @IsIn(['RESOLVED', 'WITHDRAWN'])
  reason!: 'RESOLVED' | 'WITHDRAWN';
}

export class RejectLostFoundDto {
  @ApiProperty({ minLength: 3, maxLength: 300, description: 'İlan sahibine gösterilir' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}

export class RemoveLostFoundDto {
  @ApiPropertyOptional({ maxLength: 300, description: 'Denetim kaydına yazılır' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class ReportLostFoundDto {
  @ApiProperty({ enum: REPORT_REASONS, description: 'SPAM, SCAM (dolandırıcılık), OFFENSIVE, PERSONAL_DATA (başkasının kişisel bilgisi), OTHER' })
  @IsIn(REPORT_REASONS)
  reason!: (typeof REPORT_REASONS)[number];

  @ApiPropertyOptional({ maxLength: 300, description: 'Yalnızca moderatör görür' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class LostFoundReportReceiptDto {
  @ApiProperty({ example: true }) received!: boolean;
}

export class LostFoundReportDto {
  @ApiProperty({ enum: REPORT_REASONS }) reason!: string;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty() createdAt!: Date;
  @ApiProperty({ type: Date, nullable: true }) reviewedAt!: Date | null;
}

export class LostFoundPhotoDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() mime!: string;
  @ApiProperty({ type: Number, nullable: true }) width!: number | null;
  @ApiProperty({ type: Number, nullable: true }) height!: number | null;
  @ApiProperty({ type: String, nullable: true, description: 'Kısa süreli bağlantı' }) url!: string | null;
  @ApiProperty({ type: String, nullable: true }) thumbUrl!: string | null;
}

export class LostFoundSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: KINDS }) kind!: string;
  @ApiProperty({ enum: CATEGORIES }) category!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: String, nullable: true }) placeText!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) neighborhoodId!: string | null;
  @ApiProperty({ type: String, nullable: true }) neighborhoodName!: string | null;
  @ApiProperty({ example: '2026-12-16' }) eventDate!: string;
  @ApiProperty({ type: Date, nullable: true }) publishedAt!: Date | null;
  @ApiProperty({ description: 'Telefonla ulaşılabilir (numara için /contact)' }) hasContact!: boolean;
  @ApiProperty({ type: LostFoundPhotoDto, nullable: true }) cover!: LostFoundPhotoDto | null;
}

export class LostFoundListDto {
  @ApiProperty({ type: [LostFoundSummaryDto] }) items!: LostFoundSummaryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class LostFoundDetailDto extends LostFoundSummaryDto {
  @ApiProperty() description!: string;
  @ApiProperty({ enum: STATUSES }) status!: string;
  @ApiProperty({ enum: CLOSE_REASONS, nullable: true, type: String }) closeReason!: string | null;
  @ApiProperty({ type: [LostFoundPhotoDto] }) photos!: LostFoundPhotoDto[];
}

export class MyLostFoundDto extends LostFoundDetailDto {
  @ApiProperty({ type: String, nullable: true }) contactPhone!: string | null;
  @ApiProperty({ type: [String], description: 'PROFANITY / PERSONAL_DATA: neden incelemeye alındı' }) moderationReasons!: string[];
  @ApiProperty({ type: String, nullable: true }) rejectionReason!: string | null;
  @ApiProperty() expiresAt!: Date;
  @ApiProperty() createdAt!: Date;
}

export class AdminLostFoundDto extends MyLostFoundDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Anonimleştirilmiş hesapta null' }) userId!: string | null;
  @ApiProperty({ description: 'Moderatörün henüz bakmadığı vatandaş bildirimi sayısı (K-126)' }) openReportCount!: number;
  @ApiProperty({ type: [LostFoundReportDto], description: 'Bildirimler, yeniden eskiye; bildiren kişi gösterilmez' })
  reports!: LostFoundReportDto[];
}

export class AdminLostFoundListDto {
  @ApiProperty({ type: [AdminLostFoundDto] }) items!: AdminLostFoundDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class LostFoundContactDto {
  @ApiProperty({ example: '+905321234567' }) phone!: string;
}
