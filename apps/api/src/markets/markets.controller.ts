import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PUBLIC_CACHE } from '../common/cache';
import { MarketQueryService, MarketSchedule, MarketsToday } from './market-query.service';
import { MarketScheduleDto, MarketScheduleQueryDto, MarketsTodayDto } from './markets.dto';

@ApiTags('markets')
@Controller('markets')
export class MarketsController {
  constructor(private readonly query: MarketQueryService) {}

  @Get('today')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Bugün kurulan semt pazarları (iptal/taşınma uyarılarıyla)' })
  @ApiOkResponse({ type: MarketsTodayDto })
  today(): Promise<MarketsToday> {
    return this.query.today();
  }

  @Get('schedule')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Gün gün pazar takvimi (varsayılan 7 gün, en çok 31)' })
  @ApiOkResponse({ type: MarketScheduleDto })
  schedule(@Query() q: MarketScheduleQueryDto): Promise<MarketSchedule> {
    return this.query.schedule(q.from, q.to);
  }
}
