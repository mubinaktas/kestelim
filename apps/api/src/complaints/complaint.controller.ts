import { Body, Controller, Get, Header, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CitizenAuth, CurrentPrincipal, Principal } from '../authz';
import { ApiError } from '../common/api-error';
import {
  CategoryListDto,
  CitizenComplaintDetailDto,
  CitizenComplaintPageDto,
  CommentDto,
  CreateComplaintDto,
  PageQueryDto,
  PrecheckDto,
  PrecheckResultDto,
  RateDto,
  ReopenDto,
  SimilarListDto,
  SimilarQueryDto,
  SupportResultDto,
} from './complaint.dto';
import { ComplaintService, SimilarComplaint } from './complaint.service';
import { COMPLAINT_TEXTS_TR } from './complaint.texts.tr';
import {
  CategoryListView,
  citizenComplaintView,
  CitizenComplaintDetailView,
  CitizenComplaintView,
  categoryListView,
  citizenDetailView,
} from './complaint.views';

/** Client-generated retry key: 8–128 URL-safe characters (a UUID is ideal). */
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,128}$/;

@ApiTags('complaints')
@Controller()
export class ComplaintController {
  constructor(private readonly complaints: ComplaintService) {}

  @Get('complaint-categories')
  @Header('Cache-Control', 'public, max-age=300')
  @ApiOperation({ summary: 'Şikayet/talep konuları, başka kuruma yönlendirmeler ve 112 uyarısı' })
  @ApiOkResponse({ type: CategoryListDto })
  async categories(): Promise<CategoryListView> {
    return categoryListView(await this.complaints.listCategories());
  }

  @Post('complaints')
  @CitizenAuth()
  @ApiOperation({ summary: 'Şikayet / talep / öneri gönder (takip numarası döner)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Same key on retry → same complaint, 200' })
  @ApiCreatedResponse({ type: CitizenComplaintDetailDto })
  @ApiOkResponse({ type: CitizenComplaintDetailDto, description: 'Retry of an already accepted submission' })
  async create(
    @CurrentPrincipal() p: Principal,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: CreateComplaintDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CitizenComplaintDetailView> {
    if (!key || !IDEMPOTENCY_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { complaint, created } = await this.complaints.create(p, { kind: body.kind ?? 'COMPLAINT', ...body }, key);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return citizenDetailView(await this.complaints.detailForCitizen(p, complaint.trackingNo));
  }

  @Post('complaints/precheck')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Göndermeden önce metin ön denetimi (kırıcı ifade, kişisel bilgi uyarısı)' })
  @ApiOkResponse({ type: PrecheckResultDto })
  precheck(@Body() body: PrecheckDto): { flagged: boolean; reasons: string[]; messages: string[] } {
    const r = this.complaints.precheck(body.title, body.description);
    return {
      ...r,
      messages: r.reasons.map((reason) =>
        reason === 'PROFANITY' ? COMPLAINT_TEXTS_TR.precheckProfanity : COMPLAINT_TEXTS_TR.precheckPersonalData,
      ),
    };
  }

  @Get('complaints/similar')
  @CitizenAuth()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Yakındaki benzer açık bildirimler ("Ben de yaşıyorum" önerisi için)' })
  @ApiOkResponse({ type: SimilarListDto })
  async similar(@CurrentPrincipal() p: Principal, @Query() q: SimilarQueryDto): Promise<{ items: SimilarComplaint[] }> {
    return { items: await this.complaints.similar(p, q.categoryId, q.lat, q.lng) };
  }

  @Post('complaints/:id/support')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ben de yaşıyorum (aynı sorunu yaşayan vatandaş desteği)' })
  @ApiOkResponse({ type: SupportResultDto })
  support(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ supportCount: number; alreadySupported: boolean }> {
    return this.complaints.support(p, id);
  }

  @Get('complaints/mine')
  @CitizenAuth()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Gönderdiğim bildirimler (yeniden eskiye)' })
  @ApiOkResponse({ type: CitizenComplaintPageDto })
  async mine(
    @CurrentPrincipal() p: Principal,
    @Query() q: PageQueryDto,
  ): Promise<{ items: CitizenComplaintView[]; total: number; page: number; pageSize: number }> {
    const { items, total } = await this.complaints.listMine(p, q.page, q.pageSize);
    return { items: items.map(citizenComplaintView), total, page: q.page, pageSize: q.pageSize };
  }

  @Get('complaints/:trackingNo')
  @CitizenAuth()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Bildirim ayrıntısı ve durum zaman çizelgesi (yalnızca sahibine)' })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async detail(@CurrentPrincipal() p: Principal, @Param('trackingNo') trackingNo: string): Promise<CitizenComplaintDetailView> {
    return citizenDetailView(await this.complaints.detailForCitizen(p, trackingNo));
  }

  @Post('complaints/:id/comments')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ek bilgi ekle' })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async comment(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CommentDto,
  ): Promise<CitizenComplaintDetailView> {
    return citizenDetailView(await this.complaints.addCitizenComment(p, id, body.text));
  }

  @Post('complaints/:id/rate')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Çözülen bildirime memnuniyet puanı (1-5) ver; bildirim kapanır' })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async rate(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: RateDto,
  ): Promise<CitizenComplaintDetailView> {
    return citizenDetailView(await this.complaints.rate(p, id, body.score, body.note));
  }

  @Post('complaints/:id/reopen')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Çözülmedi, yeniden aç' })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async reopen(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ReopenDto,
  ): Promise<CitizenComplaintDetailView> {
    return citizenDetailView(await this.complaints.reopen(p, id, body.reason));
  }
}
