import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { ANNOUNCEMENT_TYPES } from './local-info.repositories';

export class AnnouncementQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Only district-wide announcements and those for this neighborhood' })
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

export class AnnouncementDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ type: String, nullable: true })
  imageUrl!: string | null;

  @ApiProperty({ enum: ANNOUNCEMENT_TYPES, description: 'EMERGENCY and OUTAGE are listed first' })
  type!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  publishStartAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishEndAt!: Date | null;

  @ApiProperty({ type: [String], description: 'Empty = whole district' })
  targetNeighborhoodIds!: string[];

  @ApiProperty()
  districtWide!: boolean;

  @ApiProperty({ description: 'False once the publish window has ended' })
  active!: boolean;
}

export class AnnouncementPageDto {
  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty()
  total!: number;

  @ApiProperty({ type: [AnnouncementDto] })
  items!: AnnouncementDto[];
}

export class EmergencyContactDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Acil Çağrı Merkezi' })
  name!: string;

  @ApiProperty({ example: '112' })
  number!: string;

  @ApiProperty({ example: 'ACIL' })
  category!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty({ nullable: true, type: String, description: 'Where the number was verified' })
  source!: string | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  sourceCheckedAt!: Date | null;
}

export class MuhtarDto {
  @ApiProperty({ nullable: true, type: String })
  name!: string | null;

  @ApiProperty({ nullable: true, type: String })
  phone!: string | null;

  @ApiProperty({ nullable: true, type: String })
  address!: string | null;

  @ApiProperty({ nullable: true, type: String })
  photoUrl!: string | null;
}

export class NeighborhoodDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: MuhtarDto, nullable: true })
  muhtar!: MuhtarDto | null;

  @ApiProperty({ nullable: true, type: Number })
  lat!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  lng!: number | null;

  @ApiProperty({ nullable: true, type: String })
  source!: string | null;

  @ApiProperty({ nullable: true, type: String, format: 'date-time' })
  sourceCheckedAt!: Date | null;
}

export class GalleryPhotoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ nullable: true, type: String })
  locationName!: string | null;

  @ApiProperty({ description: 'Always shown as the caption credit' })
  photographer!: string;

  @ApiProperty({ enum: ['OWN_WORK', 'MUNICIPALITY_PERMISSION', 'CONTEST_CONSENT', 'CC0', 'CC_BY', 'CC_BY_SA'] })
  license!: string;

  @ApiProperty({ nullable: true, type: String })
  licenseNote!: string | null;

  @ApiProperty({ nullable: true, type: String })
  sourceUrl!: string | null;

  @ApiProperty({ nullable: true, type: String, description: 'Null until the media CDN is configured' })
  url!: string | null;
}
