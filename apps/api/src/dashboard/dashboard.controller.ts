import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { DashboardService } from './dashboard.service';

class SummaryQueryDto {
  @ApiPropertyOptional({ example: '2026-12-08', description: 'Local date (Europe/Istanbul); default today' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;
}

@ApiTags('admin-dashboard')
@Controller('admin/dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @StaffAuth(['STAFF', 'UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'])
  @ApiOperation({ summary: 'Panel home: today’s appointments, open/overdue complaints, satisfaction (unit-scoped)' })
  summary(@CurrentPrincipal() p: Principal, @Query() q: SummaryQueryDto) {
    return this.dashboard.summary(p, q.date);
  }
}
