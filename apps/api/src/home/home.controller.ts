import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { HOME_CACHE } from '../common/cache';
import { AnnouncementPageDto, GalleryPhotoDto } from '../local-info/local-info.dto';
import { MarketsTodayDto } from '../markets/markets.dto';
import { DutyListingDto } from '../pharmacy/pharmacy.dto';
import { HomeService, HomeSummary } from './home.service';

export class HomeQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'The user’s neighborhood ("Mahallem") for announcements' })
  @IsOptional()
  @IsUUID()
  neighborhoodId?: string;
}

export class HomeSummaryDto {
  @ApiProperty({ type: String, format: 'date-time' })
  at!: Date;

  @ApiProperty({ example: '2026-12-09' })
  date!: string;

  @ApiProperty({ type: MarketsTodayDto, nullable: true })
  markets!: MarketsTodayDto | null;

  @ApiProperty({ type: DutyListingDto, nullable: true, description: 'On duty now, or today’s shifts during the day' })
  pharmacies!: DutyListingDto | null;

  @ApiProperty({ type: AnnouncementPageDto, nullable: true, description: 'At most 3, urgent first' })
  announcements!: AnnouncementPageDto | null;

  @ApiProperty({ type: [GalleryPhotoDto], nullable: true })
  gallery!: GalleryPhotoDto[] | null;

  @ApiProperty({ type: [String], enum: ['markets', 'pharmacies', 'announcements', 'gallery'] })
  unavailable!: string[];
}

@ApiTags('home')
@Controller('home')
export class HomeController {
  constructor(private readonly home: HomeService) {}

  @Get()
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Ana sayfa özeti: bugün pazar, nöbetçi eczane, duyurular, galeri' })
  @ApiOkResponse({ type: HomeSummaryDto })
  summary(@Query() q: HomeQueryDto): Promise<HomeSummary> {
    return this.home.summary(q.neighborhoodId);
  }
}
