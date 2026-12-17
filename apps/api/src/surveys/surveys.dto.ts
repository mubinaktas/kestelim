import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const KINDS = ['SINGLE', 'MULTI'] as const;
const STATUSES = ['UPCOMING', 'OPEN', 'CLOSED'] as const;

export class SurveyQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'İlçe geneli + bu mahalleye yönelik anketler' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;
}

export class SurveyOptionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  text!: string;
}

export class SurveyQuestionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty({ enum: KINDS })
  kind!: string;

  @ApiProperty({ type: Number, nullable: true, description: 'MULTI için en çok seçim' })
  maxChoices!: number | null;

  @ApiProperty()
  required!: boolean;

  @ApiProperty({ type: [SurveyOptionDto] })
  options!: SurveyOptionDto[];
}

export class SurveySummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ type: [String], description: 'Boş = tüm ilçe' })
  neighborhoodIds!: string[];

  @ApiProperty({ type: String, format: 'date-time' })
  opensAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  closesAt!: Date;

  @ApiProperty({ enum: STATUSES })
  status!: string;

  @ApiProperty({ description: 'Sonuçlar görülebilir mi (kapanmış ve herkese açık)' })
  resultsAvailable!: boolean;
}

export class SurveyDetailDto extends SurveySummaryDto {
  @ApiProperty({ type: [SurveyQuestionDto] })
  questions!: SurveyQuestionDto[];
}

export class SurveyOptionResultDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty()
  count!: number;

  @ApiProperty({ description: 'Katılımcıların yüzdesi; çok seçimlide toplam 100’ü aşabilir' })
  percent!: number;
}

export class SurveyQuestionResultDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty({ enum: KINDS })
  kind!: string;

  @ApiProperty({ type: [SurveyOptionResultDto] })
  options!: SurveyOptionResultDto[];
}

export class SurveyNeighborhoodTurnoutDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  neighborhoodId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  name!: string | null;

  @ApiProperty()
  ballots!: number;
}

export class SurveyResultsDto {
  @ApiProperty({ format: 'uuid' })
  surveyId!: string;

  @ApiProperty()
  ballots!: number;

  @ApiProperty({ type: [SurveyQuestionResultDto] })
  questions!: SurveyQuestionResultDto[];

  @ApiPropertyOptional({ type: [SurveyNeighborhoodTurnoutDto], description: 'Yalnızca panelde; 10 kişiden az gruplar "Diğer"de (neighborhoodId null)' })
  byNeighborhood?: SurveyNeighborhoodTurnoutDto[];
}

export class VoteAnswerDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  questionId!: string;

  @ApiProperty({ type: [String], description: 'Tek seçimlide bir seçenek' })
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('all', { each: true })
  optionIds!: string[];
}

export class VoteDto {
  @ApiProperty({ type: [VoteAnswerDto] })
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => VoteAnswerDto)
  answers!: VoteAnswerDto[];
}

export class MyVoteDto {
  @ApiProperty({ format: 'uuid' })
  surveyId!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  votedAt!: Date;
}

// ── Panel ─────────────────────────────────────────────────────────────────────────────────

export class QuestionInputDto {
  @ApiProperty({ minLength: 3, maxLength: 300 })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  text!: string;

  @ApiProperty({ enum: KINDS })
  @IsIn(KINDS)
  kind!: 'SINGLE' | 'MULTI';

  @ApiPropertyOptional({ description: 'Yalnızca MULTI; boşsa sınırsız' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxChoices?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiProperty({ type: [String], minItems: 2, maxItems: 10 })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(200, { each: true })
  options!: string[];
}

export class SurveyInputDto {
  @ApiProperty({ minLength: 3, maxLength: 150 })
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string;

  @ApiProperty({ maxLength: 3000 })
  @IsString()
  @MinLength(3)
  @MaxLength(3000)
  description!: string;

  @ApiPropertyOptional({ type: [String], description: 'Boş = tüm ilçe' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  neighborhoodIds?: string[];

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString({ strict: true })
  opensAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString({ strict: true })
  closesAt!: string;

  @ApiPropertyOptional({ default: true, description: 'Kapanınca sonuçlar vatandaşa açık olsun' })
  @IsOptional()
  @IsBoolean()
  resultsPublic?: boolean;

  @ApiProperty({ type: [QuestionInputDto], minItems: 1, maxItems: 20 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => QuestionInputDto)
  questions!: QuestionInputDto[];
}

/** All optional. Once published only title, description, closesAt and resultsPublic may change. */
export class SurveyPatchDto extends PartialType(SurveyInputDto) {}

export class AdminSurveyDto extends OmitType(SurveyDetailDto, [] as const) {
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt!: Date | null;

  @ApiProperty()
  resultsPublic!: boolean;

  @ApiProperty()
  ballots!: number;
}
