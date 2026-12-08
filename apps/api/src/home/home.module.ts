import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../common/clock';
import { LocalInfoModule } from '../local-info/local-info.module';
import { MarketsModule } from '../markets/markets.module';
import { PharmacyModule } from '../pharmacy/pharmacy.module';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [MarketsModule, PharmacyModule, LocalInfoModule],
  controllers: [HomeController],
  providers: [{ provide: Clock, useClass: SystemClock }, HomeService],
})
export class HomeModule {}
