import { Injectable } from '@nestjs/common';

/**
 * Set when SIGTERM/SIGINT arrived (main.ts, K-112). /health/ready then answers 503 "draining" while the process keeps
 * serving requests for SHUTDOWN_DRAIN_SECONDS, so the load balancer takes this replica out before it closes.
 */
@Injectable()
export class ShutdownState {
  private drainingSince: Date | null = null;

  startDraining(at = new Date()): void {
    this.drainingSince ??= at;
  }

  get draining(): boolean {
    return this.drainingSince !== null;
  }
}
