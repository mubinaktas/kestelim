import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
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
import { PictureAddress } from '../common/picture-address';

/** ISO-8601 instant with an explicit offset, e.g. 2026-12-08T18:30:00+03:00. */
export const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^\d{2}:\d{2}$/;
/** Short codes (112, 185) and landline/mobile numbers with spaces or dashes. */
const PHONE = /^[0-9 ()+-]{3,20}$/;

const ANNOUNCEMENT_TYPES = ['ANNOUNCEMENT', 'OUTAGE', 'EVENT', 'EMERGENCY'] as const;
const EXCEPTION_TYPES = ['CANCELLED', 'MOVED', 'TIME_CHANGED'] as const;
const LICENSES = ['OWN_WORK', 'MUNICIPALITY_PERMISSION', 'CONTEST_CONSENT', 'CC0', 'CC_BY', 'CC_BY_SA'] as const;

/** Multipart sends text: "" means "not given", "true"/"false" are booleans. */
const emptyToNull = () => Transform(({ value }: { value: unknown }) => (value === '' ? null : value));
const toBool = () => Transform(({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value));

// Bounds of Turkey: catch swapped latitude/longitude.
class Coordinates {
  @ApiPropertyOptional({ nullable: true, type: Number, example: 40.2 })
  @IsOptional()
  @emptyToNull()
  @Type(() => Number)
  @IsNumber()
  @Min(35.8)
  @Max(42.2)
  lat!: number | null;

  @ApiPropertyOptional({ nullable: true, type: Number, example: 29.2 })
  @IsOptional()
  @emptyToNull()
  @Type(() => Number)
  @IsNumber()
  @Min(25.6)
  @Max(44.9)
  lng!: number | null;
}

class SourcedFact extends Coordinates {
  @ApiProperty({ description: 'Bilginin kaynağı (ör. "Kestel Belediyesi Zabıta Md. yazısı 2026/45")', example: 'Belediye web sitesi' })
  @IsString()
  @Length(3, 300)
  source!: string;

  @ApiProperty({ description: 'Kaynağın kontrol edildiği gün (YYYY-MM-DD, gelecekte olamaz)', example: '2026-12-08' })
  @Matches(DAY)
  sourceCheckedOn!: string;
}

// ─── markets ─────────────────────────────────────────────────────────────────────────────────

export class MarketInputDto extends SourcedFact {
  @ApiProperty({ example: '[ÖRNEK] Salı Pazarı' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId!: string | null;

  @ApiProperty()
  @IsString()
  @Length(5, 300)
  address!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'Otopark / ulaşım bilgisi' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  transportInfo!: string | null;
}

export class MarketPatchDto extends PartialType(MarketInputDto) {
  @ApiPropertyOptional({ description: 'false: pazar listeden kalkar (silinmez)' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ScheduleRuleDto {
  @ApiProperty({ minimum: 0, maximum: 6, description: '0 = Pazartesi … 6 = Pazar' })
  @IsInt()
  @Min(0)
  @Max(6)
  weekday!: number;

  @ApiProperty({ example: '08:00' })
  @Matches(CLOCK)
  opensAt!: string;

  @ApiProperty({ example: '18:00', description: '24:00 = gün sonu' })
  @Matches(CLOCK)
  closesAt!: string;

  @ApiProperty({ example: '2026-01-01' })
  @Matches(DAY)
  activeFrom!: string;

  @ApiPropertyOptional({ nullable: true, type: String, example: null, description: 'Boş: süresiz' })
  @IsOptional()
  @Matches(DAY)
  activeTo!: string | null;
}

export class ScheduleRulePatchDto extends PartialType(ScheduleRuleDto) {}

export class MarketExceptionDto {
  @ApiProperty({ example: '2026-12-15' })
  @Matches(DAY)
  date!: string;

  @ApiProperty({ enum: EXCEPTION_TYPES })
  @IsIn(EXCEPTION_TYPES)
  type!: (typeof EXCEPTION_TYPES)[number];

  @ApiProperty({ description: 'Vatandaşa gösterilecek açıklama', example: 'Bayram nedeniyle pazar kurulmayacaktır.' })
  @IsString()
  @Length(3, 300)
  note!: string;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'Yalnızca MOVED' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  movedAddress?: string | null;

  @ApiPropertyOptional({ nullable: true, type: Number })
  @IsOptional()
  @IsNumber()
  @Min(35.8)
  @Max(42.2)
  movedLat?: number | null;

  @ApiPropertyOptional({ nullable: true, type: Number })
  @IsOptional()
  @IsNumber()
  @Min(25.6)
  @Max(44.9)
  movedLng?: number | null;

  @ApiPropertyOptional({ nullable: true, type: String, example: '08:00', description: 'Yalnızca TIME_CHANGED' })
  @IsOptional()
  @Matches(CLOCK)
  newOpensAt?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String, example: '13:00', description: 'Yalnızca TIME_CHANGED' })
  @IsOptional()
  @Matches(CLOCK)
  newClosesAt?: string | null;
}

export class MarketExceptionPatchDto extends PartialType(MarketExceptionDto) {}

// ─── announcements ──────────────────────────────────────────────────────────────────────────

export class AnnouncementInputDto {
  @ApiProperty()
  @IsString()
  @Length(3, 160)
  title!: string;

  @ApiProperty()
  @IsString()
  @Length(1, 5000)
  body!: string;

  @PictureAddress()
  imageUrl?: string | null;

  @ApiProperty({ enum: ANNOUNCEMENT_TYPES })
  @IsIn(ANNOUNCEMENT_TYPES)
  type!: (typeof ANNOUNCEMENT_TYPES)[number];

  @ApiProperty({ example: '2026-12-08T09:00:00+03:00' })
  @Matches(INSTANT)
  publishStartAt!: string;

  @ApiPropertyOptional({ nullable: true, type: String, example: '2026-12-10T18:00:00+03:00' })
  @IsOptional()
  @Matches(INSTANT)
  publishEndAt!: string | null;

  @ApiPropertyOptional({ type: [String], description: 'Boş: tüm ilçe' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  targetNeighborhoodIds?: string[];

  @ApiPropertyOptional({
    description:
      'Yayın başlayınca hedef kitleye bildirim gönderilsin mi (bildirim merkezi gönderir; K-080). Gönderildikten sonra geri alınamaz.',
  })
  @IsOptional()
  @IsBoolean()
  requestPush?: boolean;
}

export class AnnouncementPatchDto extends PartialType(AnnouncementInputDto) {}

export class AdminAnnouncementQueryDto {
  @ApiPropertyOptional({ enum: ANNOUNCEMENT_TYPES })
  @IsOptional()
  @IsIn(ANNOUNCEMENT_TYPES)
  type?: (typeof ANNOUNCEMENT_TYPES)[number];

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 25, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 25;
}

// ─── emergency contacts ─────────────────────────────────────────────────────────────────────

export class ContactInputDto {
  @ApiProperty({ example: 'Acil Çağrı' })
  @IsString()
  @Length(2, 120)
  name!: string;

  @ApiProperty({ example: '112' })
  @Matches(PHONE)
  number!: string;

  @ApiProperty({ example: 'ACIL', description: 'Serbest grup adı (ör. ACIL, ALTYAPI, SAGLIK, BELEDIYE)' })
  @IsString()
  @Length(2, 40)
  category!: string;

  @ApiPropertyOptional({ default: 0, description: 'Küçük önce; verilmezse 0' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;

  @ApiProperty({ description: 'Numaranın doğrulandığı kaynak', example: 'BUSKİ resmî web sitesi, iletişim sayfası' })
  @IsString()
  @Length(3, 300)
  source!: string;

  @ApiProperty({ example: '2026-12-08' })
  @Matches(DAY)
  sourceCheckedOn!: string;
}

export class ContactPatchDto extends PartialType(ContactInputDto) {}

// ─── neighborhoods ──────────────────────────────────────────────────────────────────────────

export class NeighborhoodInputDto extends SourcedFact {
  @ApiProperty({ example: '[ÖRNEK] Merkez' })
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  muhtarName!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @Matches(PHONE)
  muhtarPhone!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  muhtarAddress!: string | null;

  @PictureAddress()
  muhtarPhotoUrl?: string | null;
}

export class NeighborhoodPatchDto extends PartialType(NeighborhoodInputDto) {}

// ─── gallery (multipart: text fields + `photo` file) ────────────────────────────────────────

export class GalleryInputDto extends Coordinates {
  @ApiProperty()
  @IsString()
  @Length(2, 120)
  title!: string;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'Çekim yeri' })
  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(120)
  locationName!: string | null;

  @ApiProperty({ description: 'Zorunlu (CLAUDE.md §7)' })
  @IsString()
  @Length(2, 120)
  photographer!: string;

  @ApiProperty({ enum: LICENSES })
  @IsIn(LICENSES)
  license!: (typeof LICENSES)[number];

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    description: 'MUNICIPALITY_PERMISSION / CONTEST_CONSENT için zorunlu: iznin kaydı (yazı no, rıza formu)',
  })
  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  licenseNote!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String, description: 'CC lisanslarında zorunlu: özgün bağlantı' })
  @IsOptional()
  @emptyToNull()
  @IsString()
  @MaxLength(500)
  sourceUrl!: string | null;

  @ApiPropertyOptional({ default: 0, description: 'Küçük önce; verilmezse 0' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;
}

export class GalleryPatchDto extends PartialType(GalleryInputDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @toBool()
  @IsBoolean()
  active?: boolean;
}
