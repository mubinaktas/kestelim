import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { COMPLAINT_KINDS, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from './complaint.types';

export class InboxQueryDto {
  @ApiPropertyOptional({ enum: ['VISIBLE', 'FLAGGED', 'HIDDEN'], default: 'VISIBLE', description: 'FLAGGED = moderation queue' })
  @IsOptional()
  @IsIn(['VISIBLE', 'FLAGGED', 'HIDDEN'])
  moderation: 'VISIBLE' | 'FLAGGED' | 'HIDDEN' = 'VISIBLE';

  @ApiPropertyOptional({ enum: COMPLAINT_STATUSES })
  @IsOptional()
  @IsIn(COMPLAINT_STATUSES)
  status?: (typeof COMPLAINT_STATUSES)[number];

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;

  @ApiPropertyOptional({ enum: COMPLAINT_PRIORITIES })
  @IsOptional()
  @IsIn(COMPLAINT_PRIORITIES)
  priority?: (typeof COMPLAINT_PRIORITIES)[number];

  @ApiPropertyOptional({ description: 'Only open complaints past their SLA' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true' || value === '1')
  @IsBoolean()
  slaBreached?: boolean;

  @ApiPropertyOptional({ description: 'Tracking number or words of the title' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  q?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 25, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 25;
}

export class AssignDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Move to another unit (managers only)' })
  @IsOptional()
  @IsUUID()
  unitId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, type: String, description: 'Staff member of the unit; null to clear' })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  assigneeId?: string | null;
}

export class StatusChangeDto {
  @ApiProperty({ enum: COMPLAINT_STATUSES })
  @IsIn(COMPLAINT_STATUSES)
  to!: (typeof COMPLAINT_STATUSES)[number];

  @ApiPropertyOptional({ maxLength: 2000, description: 'Shown to the citizen; required for RESOLVED and REJECTED' })
  @IsOptional()
  @IsString()
  @Length(1, 2000)
  message?: string;
}

export class TextDto {
  @ApiProperty({ minLength: 2, maxLength: 2000 })
  @IsString()
  @Length(2, 2000)
  text!: string;
}

export class PriorityDto {
  @ApiProperty({ enum: COMPLAINT_PRIORITIES })
  @IsIn(COMPLAINT_PRIORITIES)
  priority!: (typeof COMPLAINT_PRIORITIES)[number];
}

export class ModerationDecisionDto {
  @ApiProperty({ enum: ['APPROVE', 'HIDE'] })
  @IsIn(['APPROVE', 'HIDE'])
  decision!: 'APPROVE' | 'HIDE';

  @ApiPropertyOptional({ maxLength: 1000, description: 'Explanation to the citizen when hiding' })
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  message?: string;
}

export class MergeDto {
  @ApiProperty({ format: 'uuid', description: 'The complaint that stays open' })
  @IsUUID()
  intoId!: string;
}

export class PhotoKindQueryDto {
  @ApiProperty({ enum: ['BEFORE', 'AFTER'], description: 'Çözüm öncesi / sonrası' })
  @IsIn(['BEFORE', 'AFTER'])
  kind!: 'BEFORE' | 'AFTER';
}

export class OnBehalfComplaintDto {
  @ApiProperty({ enum: ['PHONE', 'WALK_IN'] })
  @IsIn(['PHONE', 'WALK_IN'])
  channel!: 'PHONE' | 'WALK_IN';

  @ApiPropertyOptional({ enum: COMPLAINT_KINDS, default: 'COMPLAINT' })
  @IsOptional()
  @IsIn(COMPLAINT_KINDS)
  kind?: (typeof COMPLAINT_KINDS)[number];

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ minLength: 5, maxLength: 120 })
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

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @Length(1, 300)
  addressText?: string;

  @ApiPropertyOptional({ maxLength: 120, description: 'Caller name, for call-backs only' })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  contactName?: string;

  @ApiPropertyOptional({ example: '0532 123 45 67', description: 'Mobile links to an existing app account; landlines are kept for call-backs' })
  @IsOptional()
  @Matches(/^[+\d][\d ()-]{6,19}$/)
  contactPhone?: string;
}
