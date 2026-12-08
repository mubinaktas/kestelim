import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DataSourceRunRepository, FinishedRunStatus } from '../pharmacy.repositories';

@Injectable()
export class PrismaDataSourceRunRepository extends DataSourceRunRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  start(source: string, at: Date): Promise<{ id: string }> {
    return this.prisma.dataSourceRun.create({
      data: { source, startedAt: at, status: 'RUNNING' },
      select: { id: true },
    });
  }

  async finish(
    id: string,
    data: { status: FinishedRunStatus; finishedAt: Date; recordCount: number | null; error: string | null },
  ): Promise<void> {
    await this.prisma.dataSourceRun.update({ where: { id }, data });
  }

  async lastSavedAt(source: string): Promise<Date | null> {
    const run = await this.prisma.dataSourceRun.findFirst({
      where: { source, status: { in: ['SUCCESS', 'PARTIAL'] }, finishedAt: { not: null } },
      orderBy: { finishedAt: 'desc' },
      select: { finishedAt: true },
    });
    return run?.finishedAt ?? null;
  }
}
