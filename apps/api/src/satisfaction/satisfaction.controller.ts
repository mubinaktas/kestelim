import { Body, Controller, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Audit } from '../audit/audit.interceptor';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import type { TrendPeriod } from './satisfaction-periods';
import { SatisfactionService, TrendView } from './satisfaction.service';

export class RateVisitDto {
  @ApiProperty({ minimum: 1, maximum: 5, description: '1 = hiç memnun değilim … 5 = çok memnunum. Yorum alanı yok (KVKK)' })
  @IsInt()
  @Min(1)
  @Max(5)
  score!: number;
}

export class VisitRatingDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() score!: number;
  @ApiProperty() ratedAt!: Date;
}

export class TrendQueryDto {
  @ApiPropertyOptional({ enum: ['week', 'month'], default: 'month' })
  @IsOptional()
  @IsIn(['week', 'month'])
  period?: TrendPeriod;

  @ApiPropertyOptional({ default: 6, minimum: 1, maximum: 24, description: 'Kaç dönem (en eskiden bugüne)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  count?: number;

  @ApiPropertyOptional({ format: 'uuid', description: 'Tek birim (yetki kapsamında olmalı)' })
  @IsOptional()
  @IsUUID()
  unitId?: string;
}

class ScoreDto {
  @ApiProperty() count!: number;
  @ApiProperty({ type: Number, nullable: true, description: '1–5 ortalama, 2 basamak; puan yoksa null' }) avg!: number | null;
}
class TrendPeriodDto {
  @ApiProperty({ example: '2026-12-01' }) from!: string;
  @ApiProperty({ example: '2026-12-31' }) to!: string;
  @ApiProperty({ type: ScoreDto }) complaints!: ScoreDto;
  @ApiProperty({ type: ScoreDto }) appointments!: ScoreDto;
  @ApiProperty({ type: ScoreDto }) library!: ScoreDto;
}
class TrendUnitDto {
  @ApiProperty({ format: 'uuid' }) unitId!: string;
  @ApiProperty() unitName!: string;
  @ApiProperty({ type: ScoreDto }) complaints!: ScoreDto;
  @ApiProperty({ type: ScoreDto }) appointments!: ScoreDto;
  @ApiProperty({ type: ScoreDto }) library!: ScoreDto;
}
class TrendCategoryDto {
  @ApiProperty({ format: 'uuid' }) categoryId!: string;
  @ApiProperty() categoryName!: string;
  @ApiProperty() count!: number;
  @ApiProperty({ type: Number, nullable: true }) avg!: number | null;
}
export class SatisfactionTrendDto {
  @ApiProperty({ enum: ['week', 'month'] }) period!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) unitId!: string | null;
  @ApiProperty({ type: [TrendPeriodDto] }) periods!: TrendPeriodDto[];
  @ApiProperty({ type: [TrendUnitDto] }) byUnit!: TrendUnitDto[];
  @ApiProperty({ type: [TrendCategoryDto] }) byCategory!: TrendCategoryDto[];
}

@ApiTags('satisfaction')
@CitizenAuth()
@Controller()
export class VisitRatingController {
  constructor(private readonly satisfaction: SatisfactionService) {}

  @Post('appointments/:id/rate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Tamamlanan randevuyu 1–5 puanla (ziyaretten sonra 14 gün; bir kez). 409 RATING_NOT_ALLOWED / RATING_ALREADY_GIVEN' })
  @ApiOkResponse({ type: VisitRatingDto })
  rateAppointment(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RateVisitDto) {
    return this.satisfaction.rateAppointment(p, id, dto.score);
  }

  @Post('library/reservations/:id/rate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kullanılmış kütüphane rezervasyonunu 1–5 puanla (bitişten sonra 14 gün; bir kez)' })
  @ApiOkResponse({ type: VisitRatingDto })
  rateLibrary(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RateVisitDto) {
    return this.satisfaction.rateLibraryReservation(p, id, dto.score);
  }
}

const REPORT_ROLES = ['UNIT_MANAGER', 'LIBRARY_STAFF', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-reports')
@StaffAuth(REPORT_ROLES)
@Controller('admin/satisfaction')
export class SatisfactionAdminController {
  constructor(private readonly satisfaction: SatisfactionService) {}

  @Get('trend')
  @Header('Cache-Control', 'private, no-store')
  @Audit({ action: 'SATISFACTION_TREND_VIEWED', entity: 'report', includeBody: false })
  @ApiOperation({
    summary: 'Memnuniyet eğilimi: son N hafta/ay için şikayet, randevu ve kütüphane puanları; birim ve kategori kırılımı (birim kapsamlı)',
  })
  @ApiOkResponse({ type: SatisfactionTrendDto })
  trend(@CurrentPrincipal() p: Principal, @Query() q: TrendQueryDto): Promise<TrendView> {
    return this.satisfaction.trend(p, q);
  }
}
