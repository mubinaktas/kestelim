import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { HOME_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { AdminSurveyDto, MyVoteDto, SurveyDetailDto, SurveyInputDto, SurveyPatchDto, SurveyQueryDto, SurveyResultsDto, SurveySummaryDto, VoteDto } from './surveys.dto';
import { AdminSurvey, SurveyDetail, SurveyResults, SurveysService, SurveySummary } from './surveys.service';

@ApiTags('surveys')
@Controller('surveys')
export class SurveysController {
  constructor(private readonly surveys: SurveysService) {}

  @Get()
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Açık anketler (bitişe göre) ve son 30 günde kapananlar' })
  @ApiOkResponse({ type: [SurveySummaryDto] })
  list(@Query() q: SurveyQueryDto): Promise<SurveySummary[]> {
    return this.surveys.list(q.neighborhoodId);
  }

  @Get(':id')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOkResponse({ type: SurveyDetailDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<SurveyDetail> {
    return this.surveys.detail(id);
  }

  @Get(':id/results')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Sonuçlar: yalnızca anket kapandıktan sonra ve sonuçlar açıksa' })
  @ApiOkResponse({ type: SurveyResultsDto })
  results(@Param('id', ParseUUIDPipe) id: string): Promise<SurveyResults> {
    return this.surveys.publicResults(id);
  }
}

@ApiTags('surveys')
@CitizenAuth()
@Controller()
export class SurveyVotesController {
  constructor(private readonly surveys: SurveysService) {}

  @Post('surveys/:id/votes')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Oy ver (hesap başına bir kez; seçimler kişiyle ilişkilendirilmez)' })
  @ApiCreatedResponse({ type: MyVoteDto })
  vote(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VoteDto, @CurrentPrincipal() p: Principal): Promise<{ surveyId: string; votedAt: Date }> {
    return this.surveys.vote(p.userId, id, dto.answers);
  }

  @Get('me/survey-votes')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [MyVoteDto] })
  mine(@CurrentPrincipal() p: Principal): Promise<{ surveyId: string; votedAt: Date }[]> {
    return this.surveys.myVotes(p.userId);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-surveys')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/surveys')
export class AdminSurveysController {
  constructor(private readonly surveys: SurveysService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminSurveyDto] })
  list(): Promise<AdminSurvey[]> {
    return this.surveys.adminList();
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminSurveyDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminSurvey> {
    return this.surveys.adminOne(id);
  }

  @Get(':id/results')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: SurveyResultsDto })
  results(@Param('id', ParseUUIDPipe) id: string): Promise<SurveyResults> {
    return this.surveys.adminResults(id);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminSurveyDto })
  create(@Body() dto: SurveyInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminSurvey> {
    return this.surveys.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @ApiOkResponse({ type: AdminSurveyDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SurveyPatchDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminSurvey> {
    return this.surveys.update(id, dto, staffActor(p, req));
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminSurveyDto })
  publish(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminSurvey> {
    return this.surveys.publish(id, staffActor(p, req));
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminSurveyDto })
  close(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminSurvey> {
    return this.surveys.close(id, staffActor(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.surveys.remove(id, staffActor(p, req));
  }
}
