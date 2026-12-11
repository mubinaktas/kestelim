import { Controller, Get, Header, HttpStatus, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { MetricsService } from './metrics.service';

/**
 * Prometheus scrape endpoint, outside /api/v1 (K-102). Needs `Authorization: Bearer
 * $METRICS_TOKEN`; without a configured token, or with a wrong one, it answers 404 like any
 * unknown path. The reverse proxy should not route /metrics from the internet at all.
 */
@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly metrics: MetricsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async scrape(@Req() req: Request, @Res() res: Response): Promise<void> {
    const token = this.config.get('METRICS_TOKEN', { infer: true });
    const given = /^Bearer (.+)$/.exec(req.header('authorization') ?? '')?.[1];
    if (!token || !given || !sameSecret(token, given)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    res.setHeader('Content-Type', this.metrics.contentType());
    res.send(await this.metrics.render());
  }
}

function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
