import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PictureAddress } from '../common/picture-address';
import { EventCategory } from '../generated/prisma/enums';
import { REMINDER_MINUTES } from './event-rules';

export const EVENT_CATEGORIES = Object.values(EventCategory);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^[0-9+() -]{3,20}$/;

// ── Public ──────────────────────────────────────────────────────────────────────────────────

export class EventQueryDto {
  @ApiPropertyOptional({ enum: EVENT_CATEGORIES })
  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @ApiPropertyOptional({ example: '2026-12-09', description: 'İstanbul günü; varsayılan: şu an (sona ermemiş olanlar)' })
  @IsOptional()
  @Matches(DATE)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'İstanbul günü (dahil); aralık en çok 366 gün' })
  @IsOptional()
  @Matches(DATE)
  to?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Yalnızca bu mahalledeki etkinlikler' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}

export class EventNeighborhoodDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;
}

export class EventDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ enum: EVENT_CATEGORIES })
  category!: string;

  @ApiProperty()
  venueName!: string;

  @ApiProperty({ type: String, nullable: true })
  address!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  lat!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  lng!: number | null;

  @ApiProperty({ type: EventNeighborhoodDto, nullable: true })
  neighborhood!: EventNeighborhoodDto | null;

  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, description: 'Boşsa 3 saat sürdüğü varsayılır' })
  endsAt!: Date | null;

  @ApiProperty()
  organizer!: string;

  @ApiProperty()
  isFree!: boolean;

  @ApiProperty({ type: String, nullable: true })
  priceNote!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  externalUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  imageUrl!: string | null;

  @ApiProperty({ enum: ['UPCOMING', 'ONGOING', 'ENDED', 'CANCELLED'] })
  status!: string;

  @ApiProperty({ type: String, nullable: true })
  cancelReason!: string | null;
}

export class EventPageDto {
  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [EventDto] })
  items!: EventDto[];
}

// ── Citizen reminders ───────────────────────────────────────────────────────────────────────

export class SetEventReminderDto {
  @ApiPropertyOptional({ enum: REMINDER_MINUTES, default: 1440, description: 'Etkinlikten kaç dakika önce' })
  @IsOptional()
  @IsIn(REMINDER_MINUTES)
  minutesBefore: number = 1440;
}

export class EventReminderDto {
  @ApiProperty({ format: 'uuid' })
  eventId!: string;

  @ApiProperty()
  minutesBefore!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  remindAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  sentAt!: Date | null;

  @ApiProperty({ type: EventDto })
  event!: EventDto;
}

// ── Panel ───────────────────────────────────────────────────────────────────────────────────

export class AdminEventQueryDto {
  @ApiPropertyOptional({ description: 'Başlık, mekân ya da düzenleyicide arama' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED', 'CANCELLED', 'ENDED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'CANCELLED', 'ENDED'])
  state?: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'ENDED';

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

export class EventInputDto {
  @ApiProperty({ minLength: 3, maxLength: 150 })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @ApiProperty({ maxLength: 5000 })
  @IsString()
  @MinLength(3)
  @MaxLength(5000)
  description!: string;

  @ApiProperty({ enum: EVENT_CATEGORIES })
  @IsEnum(EventCategory)
  category!: EventCategory;

  @ApiProperty({ maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  venueName!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsNumber()
  lat?: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsNumber()
  lng?: number | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString({ strict: true })
  startsAt!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  @IsOptional()
  @IsDateString({ strict: true })
  endsAt?: string | null;

  @ApiProperty({ maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  organizer!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  priceNote?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '0224 000 00 00' })
  @IsOptional()
  @Matches(PHONE)
  contactPhone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @MaxLength(500)
  externalUrl?: string | null;

  @PictureAddress()
  imageUrl?: string | null;

  @ApiProperty({ description: 'Bilginin kaynağı: resmî duyuru bağlantısı ya da yazılı bildirim' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  source!: string;

  @ApiPropertyOptional({ description: 'true: yayınla. Yayınlanmış etkinlik geri alınamaz (iptal edilir).' })
  @IsOptional()
  @IsBoolean()
  published?: boolean;
}


/** Same fields, all optional; `undefined` = unchanged. */
export class EventPatchDto extends PartialType(EventInputDto) {}

export class CancelEventDto {
  @ApiProperty({ minLength: 3, maxLength: 300, description: 'Vatandaşa gösterilir' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}

export class AdminEventDto extends EventDto {
  @ApiProperty()
  source!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  cancelledAt!: Date | null;

  @ApiProperty({ description: 'Gönderilmemiş hatırlatma isteği sayısı' })
  pendingReminders!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class AdminEventPageDto {
  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [AdminEventDto] })
  items!: AdminEventDto[];
}
