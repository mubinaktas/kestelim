import { Controller, Get, Header, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiProduces, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID, Matches } from 'class-validator';
import type { Response } from 'express';
import { Audit } from '../../audit/audit.interceptor';
import { CurrentPrincipal, Principal, StaffAuth } from '../../authz';
import { download } from '../../common/download';
import { AppointmentReportService } from './appointment-report.service';
import type { ReportPeriod } from './appointment-report.service';

class AppointmentReportQueryDto {
  @ApiPropertyOptional({ enum: ['week', 'month'], default: 'week', description: 'Monday–Sunday week or calendar month containing `date`' })
  @IsOptional()
  @IsIn(['week', 'month'])
  period?: ReportPeriod;

  @ApiPropertyOptional({ example: '2026-12-08', description: 'Any Istanbul day inside the period (default today)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @ApiPropertyOptional({ example: '2026-11-01', description: 'Explicit range start (with `to`; overrides period)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @ApiPropertyOptional({ example: '2026-11-30', description: 'Explicit range end, inclusive; at most 366 days' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;

  @ApiPropertyOptional({ description: 'One unit only (must be in the caller’s scope)' })
  @IsOptional()
  @IsUUID()
  unitId?: string;
}

const REPORT_ROLES = ['UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;

/** Appointment & library usage reports (CLAUDE.md §8.1, docs/KARARLAR.md K-038). */
@ApiTags('admin-appointments')
@Controller('admin/appointment-reports')
@StaffAuth(REPORT_ROLES)
export class AppointmentReportController {
  constructor(private readonly reports: AppointmentReportService) {}

  @Get('summary')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Weekly/monthly summary: status, channel, capacity use, no-show rate, busiest hours, library use' })
  summary(@CurrentPrincipal() p: Principal, @Query() q: AppointmentReportQueryDto) {
    return this.reports.summary(p, q);
  }

  @Get('export.csv')
  @ApiProduces('text/csv')
  @Audit({ action: 'APPOINTMENT_REPORT_EXPORTED', entity: 'appointment', includeBody: false })
  @ApiOperation({ summary: 'Per-service table as CSV (Excel, Turkish locale); aggregates only' })
  async csv(@CurrentPrincipal() p: Principal, @Query() q: AppointmentReportQueryDto, @Res({ passthrough: true }) res: Response): Promise<StreamableFile> {
    const { filename, body } = await this.reports.exportCsv(p, q);
    return download(res, Buffer.from(body, 'utf8'), 'text/csv; charset=utf-8', filename);
  }

  @Get('export.xlsx')
  @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Audit({ action: 'APPOINTMENT_REPORT_EXPORTED', entity: 'appointment', includeBody: false })
  @ApiOperation({ summary: 'Full report as XLSX: summary, units, services, days, hours, library' })
  async xlsx(@CurrentPrincipal() p: Principal, @Query() q: AppointmentReportQueryDto, @Res({ passthrough: true }) res: Response): Promise<StreamableFile> {
    const { filename, body } = await this.reports.exportXlsx(p, q);
    return download(res, body, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename);
  }
}

