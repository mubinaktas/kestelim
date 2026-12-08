import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

export class DutyQueryDto {
  @ApiPropertyOptional({
    example: '2026-12-08',
    description: 'Istanbul calendar day; shifts that start on it. Omit for pharmacies on duty right now.',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;
}

export class PharmacyDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'ÖRNEK ECZANESİ' })
  name!: string;

  @ApiProperty()
  address!: string;

  @ApiProperty({ nullable: true, type: String, description: 'Directions from the source, e.g. "(… ASM KARŞISI)"' })
  addressNote!: string | null;

  @ApiProperty({ type: [String], example: ['0224 000 00 00'] })
  phones!: string[];

  @ApiProperty({ nullable: true, type: Number })
  lat!: number | null;

  @ApiProperty({ nullable: true, type: Number })
  lng!: number | null;
}

export class DutyPharmacyDto extends PharmacyDto {
  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', description: 'Exclusive; a shift may end the next day' })
  endsAt!: Date;

  @ApiProperty()
  onDutyNow!: boolean;
}

export class DutySourceDto {
  @ApiProperty({ example: 'Bursa Eczacı Odası' })
  name!: string;

  @ApiProperty({ example: 'https://www.beo.org.tr/nobetci-eczaneler' })
  url!: string;
}

export class DutyListingDto {
  @ApiProperty({ enum: ['now', 'date'] })
  mode!: 'now' | 'date';

  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty({ example: '2026-12-08', description: 'Istanbul calendar day of the listing' })
  date!: string;

  @ApiProperty({ type: DutySourceDto })
  source!: DutySourceDto;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  dataUpdatedAt!: Date | null;

  @ApiProperty({ description: 'Show the "may be out of date" warning when true' })
  stale!: boolean;

  @ApiProperty({ type: [DutyPharmacyDto] })
  pharmacies!: DutyPharmacyDto[];
}
