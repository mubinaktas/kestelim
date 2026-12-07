import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { istanbulDate } from '../common/istanbul-time';
import { addDays, isOpenAt, isValidDate, MarketOccurrence, occurrencesOn, weekdayOf } from './market-day';
import { MarketRepository } from './markets.repositories';

export interface TodayMarket extends MarketOccurrence {
  openNow: boolean;
}

export interface MarketsToday {
  at: Date;
  date: string;
  /**
   * False until the municipality's schedule has been entered in the panel. Clients then say
   * "takvim henüz eklenmedi" instead of "bugün pazar yok" (CLAUDE.md §0.2: no invented data).
   */
  configured: boolean;
  markets: TodayMarket[];
}

export interface MarketScheduleDay {
  date: string;
  weekday: number;
  markets: MarketOccurrence[];
}

export interface MarketSchedule {
  from: string;
  to: string;
  configured: boolean;
  days: MarketScheduleDay[];
}

/** Longest range one schedule request may ask for (a month view). */
export const MAX_SCHEDULE_DAYS = 31;
export const DEFAULT_SCHEDULE_DAYS = 7;

@Injectable()
export class MarketQueryService {
  constructor(
    private readonly markets: MarketRepository,
    private readonly clock: Clock,
  ) {}

  async today(): Promise<MarketsToday> {
    const at = this.clock.now();
    const date = istanbulDate(at);
    const [entries, configured] = await Promise.all([
      this.markets.findWithRules(date, date),
      this.markets.hasAnySchedule(),
    ]);
    return {
      at,
      date,
      configured,
      markets: occurrencesOn(entries, date).map((o) => ({ ...o, openNow: isOpenAt(o, at) })),
    };
  }

  async schedule(from?: string, to?: string): Promise<MarketSchedule> {
    const start = from ?? istanbulDate(this.clock.now());
    const end = to ?? addDays(start, DEFAULT_SCHEDULE_DAYS - 1);
    if (!isValidDate(start) || !isValidDate(end)) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: ['from/to must be YYYY-MM-DD'] });
    }
    if (end < start || addDays(start, MAX_SCHEDULE_DAYS - 1) < end) {
      throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, {
        fields: [`to must be on or after from, at most ${MAX_SCHEDULE_DAYS} days`],
      });
    }

    const [entries, configured] = await Promise.all([
      this.markets.findWithRules(start, end),
      this.markets.hasAnySchedule(),
    ]);
    const days: MarketScheduleDay[] = [];
    for (let date = start; date <= end; date = addDays(date, 1)) {
      days.push({ date, weekday: weekdayOf(date), markets: occurrencesOn(entries, date) });
    }
    return { from: start, to: end, configured, days };
  }
}
