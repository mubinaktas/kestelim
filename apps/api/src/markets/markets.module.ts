import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { MarketQueryService } from './market-query.service';
import { MarketsController } from './markets.controller';
import { MarketRepository } from './markets.repositories';
import { PrismaMarketRepository } from './prisma/prisma-market.repository';

/**
 * Semt pazarı (CLAUDE.md §6.6). The schedule's single owner is the municipality: content editors
 * enter it in the panel; nothing is scraped. Until then `configured` is false.
 */
@Module({
  controllers: [MarketsController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: MarketRepository, useClass: PrismaMarketRepository },
    MarketQueryService,
  ],
  exports: [MarketQueryService],
})
export class MarketsModule {}
