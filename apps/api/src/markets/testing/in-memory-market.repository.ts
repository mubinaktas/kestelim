import { randomUUID } from 'node:crypto';
import type { MarketException, MarketInfo, MarketWithRules, WeeklyRule } from '../market-day';
import { MarketRepository } from '../markets.repositories';

/** Test double with the Prisma repository's filtering semantics. */
export class InMemoryMarketRepository extends MarketRepository {
  readonly entries: Array<MarketWithRules & { active: boolean }> = [];

  /** Test helper: what a content editor would enter in the panel. */
  add(
    market: Omit<MarketInfo, 'id'>,
    rules: WeeklyRule[],
    exceptions: MarketException[] = [],
    active = true,
  ): MarketInfo {
    const info: MarketInfo = { id: randomUUID(), ...market };
    this.entries.push({ market: info, rules, exceptions, active });
    return info;
  }

  findWithRules(from: string, to: string): Promise<MarketWithRules[]> {
    const inRange = (r: WeeklyRule) => r.activeFrom <= to && (r.activeTo === null || r.activeTo >= from);
    return Promise.resolve(
      this.entries
        .filter((e) => e.active && e.rules.some(inRange))
        .map((e) => ({
          market: e.market,
          rules: e.rules.filter(inRange),
          exceptions: e.exceptions.filter((x) => x.date >= from && x.date <= to),
        })),
    );
  }

  hasAnySchedule(): Promise<boolean> {
    return Promise.resolve(this.entries.some((e) => e.active && e.rules.length > 0));
  }
}
