import { Controller, Get, Header, HttpCode, HttpStatus, Optional, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { Env } from '../config/env';
import { JobsService } from '../jobs/jobs.service';
import { PrismaService } from '../prisma/prisma.service';
import { RateLimiter } from '../rate-limit/rate-limiter';
import { ShutdownState } from './shutdown-state';

const DB_TIMEOUT_MS = 2000;

export interface ReadinessView {
  status: 'ok' | 'degraded' | 'draining';
  /** Kept at the top level for existing probes; same as checks.db. */
  db: 'up' | 'down';
  /** Only `db` (and draining) decides readiness; Redis and the scheduler have fallbacks and are informational. */
  checks: { db: 'up' | 'down'; redis: 'up' | 'down' | 'off'; scheduler: 'bullmq' | 'in-process' | 'off' };
  version: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly version: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly shutdown: ShutdownState,
    private readonly limiter: RateLimiter,
    config: ConfigService<Env, true>,
    @Optional() private readonly jobs?: JobsService,
  ) {
    this.version = config.get('APP_VERSION', { infer: true }) ?? 'unknown';
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Liveness: the process is up (no dependency checks; restart only if this fails)' })
  live(): { status: 'ok'; time: string; version: string; uptimeSeconds: number } {
    return { status: 'ok', time: new Date().toISOString(), version: this.version, uptimeSeconds: Math.round(process.uptime()) };
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Readiness: 200 when the database answers; 503 when it does not or the replica is shutting down (draining)',
  })
  async ready(@Res({ passthrough: true }) res: Response): Promise<ReadinessView> {
    const db = await this.dbUp();
    const checks: ReadinessView['checks'] = {
      db,
      redis: this.limiter.redisState(),
      scheduler: this.jobs?.runnerKind ?? 'off',
    };
    const status: ReadinessView['status'] = this.shutdown.draining ? 'draining' : db === 'up' ? 'ok' : 'degraded';
    if (status !== 'ok') res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return { status, db, checks, version: this.version };
  }

  private async dbUp(): Promise<'up' | 'down'> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS);
        }),
      ]);
      return 'up';
    } catch {
      return 'down';
    } finally {
      clearTimeout(timer);
    }
  }
}
