import type { MarketWithRules } from './market-day';

// Abstract class doubles as the Nest DI token; Prisma implementation in ./prisma, in-memory in ./testing.

export abstract class MarketRepository {
  /**
   * Active markets whose weekly rules may apply between `from` and `to` (YYYY-MM-DD, inclusive),
   * with their exceptions in that range.
   */
  abstract findWithRules(from: string, to: string): Promise<MarketWithRules[]>;
  /** True once staff have entered at least one active market with a weekly rule. */
  abstract hasAnySchedule(): Promise<boolean>;
}
