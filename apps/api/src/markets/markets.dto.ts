import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class MarketScheduleQueryDto {
  @ApiPropertyOptional({ example: '2026-12-08', description: 'Istanbul calendar day; default today' })
  @IsOptional()
  @Matches(DATE)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-14', description: 'Inclusive; default from + 6 days, at most 31 days' })
  @IsOptional()
  @Matches(DATE)
  to?: string;
}

export class MarketInfoDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '[ÖRNEK] Çarşamba Pazarı' })
  name!: string;

  @ApiProperty({ nullable: true, type: String })
  neighborhoodName!: string | null;

  @ApiProperty({ description: 'Usual location' })
  address!: string;

  @ApiProperty({ nullable: true, type: Number })
  lat!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  lng!: number | null;

  @ApiProperty({ nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ nullable: true, type: String, description: 'Parking / public transport' })
  transportInfo!: string | null;
}

export class MarketOccurrenceDto {
  @ApiProperty({ type: MarketInfoDto })
  market!: MarketInfoDto;

  @ApiProperty({ example: '2026-12-09' })
  date!: string;

  @ApiProperty({
    enum: ['SCHEDULED', 'CANCELLED', 'MOVED', 'TIME_CHANGED'],
    description: 'Anything but SCHEDULED must be shown as a prominent notice with `note`',
  })
  status!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  opensAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  closesAt!: Date | null;

  @ApiProperty({ example: '08:00', nullable: true, type: String })
  opensAtLocal!: string | null;

  @ApiProperty({ example: '18:00', nullable: true, type: String })
  closesAtLocal!: string | null;

  @ApiProperty({ description: 'Where it is set up that day (moved location if MOVED)' })
  address!: string;

  @ApiProperty({ nullable: true, type: Number })
  lat!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  lng!: number | null;

  @ApiProperty({ nullable: true, type: String })
  note!: string | null;
}

export class TodayMarketDto extends MarketOccurrenceDto {
  @ApiProperty()
  openNow!: boolean;
}

export class MarketsTodayDto {
  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty({ example: '2026-12-09' })
  date!: string;

  @ApiProperty({ description: 'False until the municipality schedule is entered; say "not added yet", not "no market"' })
  configured!: boolean;

  @ApiProperty({ type: [TodayMarketDto] })
  markets!: TodayMarketDto[];
}

export class MarketScheduleDayDto {
  @ApiProperty({ example: '2026-12-09' })
  date!: string;

  @ApiProperty({ description: '0 = Monday … 6 = Sunday' })
  weekday!: number;

  @ApiProperty({ type: [MarketOccurrenceDto] })
  markets!: MarketOccurrenceDto[];
}

export class MarketScheduleDto {
  @ApiProperty()
  from!: string;

  @ApiProperty()
  to!: string;

  @ApiProperty()
  configured!: boolean;

  @ApiProperty({ type: [MarketScheduleDayDto] })
  days!: MarketScheduleDayDto[];
}
