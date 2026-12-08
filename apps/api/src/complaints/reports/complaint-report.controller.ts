import { Controller, Get, Header, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional, ApiProduces, ApiTags } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';
import type { Response } from 'express';
import { Audit } from '../../audit/audit.interceptor';
import { CurrentPrincipal, Principal, StaffAuth } from '../../authz';
import { COMPLAINT_STAFF_ROLES } from '../complaint-admin.service';
import type { ComplaintStats } from './complaint-stats';
import { ComplaintReportService, ReportRange } from './complaint-report.service';

class ReportRangeDto {
  @ApiPropertyOptional({ example: '2026-11-08', description: 'Istanbul day, inclusive (default: 29 days before `to`)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-07', description: 'Istanbul day, inclusive (default: today); at most 366 days' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;
}

@ApiTags('admin · complaints')
@Controller('admin/complaint-reports')
@StaffAuth(COMPLAINT_STAFF_ROLES)
export class ComplaintReportController {
  constructor(private readonly reports: ComplaintReportService) {}

  @Get('summary')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Özet rapor: durum/konu/birim/mahalle dağılımı, çözüm süresi, SLA uyumu, memnuniyet' })
  summary(@CurrentPrincipal() p: Principal, @Query() q: ReportRangeDto): Promise<ReportRange & ComplaintStats> {
    return this.reports.stats(p, q);
  }

  @Get('export.csv')
  @ApiProduces('text/csv')
  @Audit({ action: 'COMPLAINT_EXPORTED', entity: 'complaint', includeBody: false })
  @ApiOperation({ summary: 'Dışa aktarma (CSV, Excel uyumlu; metin ve kişisel veri içermez)' })
  async export(@CurrentPrincipal() p: Principal, @Query() q: ReportRangeDto, @Res() res: Response): Promise<void> {
    const { filename, csv } = await this.reports.exportCsv(p, q);
    res
      .status(200)
      .setHeader('Content-Type', 'text/csv; charset=utf-8')
      .setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      .setHeader('Cache-Control', 'private, no-store')
      .send(csv);
  }
}
