import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A weekly opening rule. Times are "HH:MM" local (Europe/Istanbul); weekday 0 = Monday. */
export class MarketRuleDto {
  @IsInt() @Min(0) @Max(6) weekday!: number;
  @Matches(CLOCK) opens!: string;
  @Matches(CLOCK) closes!: string;
  @Matches(DAY) activeFrom!: string;
  @IsOptional() @Matches(DAY) activeTo?: string;
}

export class CreateMarketDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsString() @MinLength(3) @MaxLength(300) address!: string;
  @IsOptional() @IsUUID() neighborhoodId?: string;
  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
  @IsOptional() @IsString() @MaxLength(500) transportInfo?: string;
  /** Where the schedule comes from (a municipality announcement), CLAUDE.md §0.2. */
  @IsString() @MinLength(3) @MaxLength(300) source!: string;
  @IsArray() @ArrayMaxSize(14) @ValidateNested({ each: true }) @Type(() => MarketRuleDto) rules!: MarketRuleDto[];
}

export class PatchMarketDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(300) address?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateExceptionDto {
  @Matches(DAY) date!: string;
  @IsIn(['CANCELLED', 'MOVED', 'TIME_CHANGED']) type!: 'CANCELLED' | 'MOVED' | 'TIME_CHANGED';
  @IsString() @MinLength(3) @MaxLength(300) note!: string;
  @IsOptional() @IsString() @MaxLength(300) movedAddress?: string;
  @IsOptional() @Matches(CLOCK) newOpens?: string;
  @IsOptional() @Matches(CLOCK) newCloses?: string;
}
