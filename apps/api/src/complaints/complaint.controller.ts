import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CitizenAuth, CurrentPrincipal, Principal } from '../authz';
import { ApiError } from '../common/api-error';
import { USER_LIMITS, UserRateLimit } from '../rate-limit/user-rate-limit';
import {
  CategoryListDto,
  CitizenComplaintDetailDto,
  CreatedComplaintDto,
  CitizenComplaintPageDto,
  CommentDto,
  CreateComplaintDto,
  GuestComplaintDto,
  PageQueryDto,
  PrecheckDto,
  PrecheckResultDto,
  RateDto,
  ReopenDto,
  SimilarListDto,
  SimilarQueryDto,
  SupportResultDto,
} from './complaint.dto';
import { GUEST_MAX_BYTES, GuestReportGuard } from './guest-report.guard';
import { ComplaintService, SimilarComplaint } from './complaint.service';
import { COMPLAINT_TEXTS_TR } from './complaint.texts.tr';
import { MAX_PHOTOS_PER_KIND, MAX_UPLOAD_BYTES, UploadedFile } from './media/complaint-media.service';
import {
  CategoryListView,
  citizenComplaintView,
  CitizenComplaintDetailView,
  CitizenComplaintView,
  categoryListView,
  citizenDetailView,
} from './complaint.views';

/** Multipart field `photos`: at most 5 files of at most 8 MB each, read into memory only. */
export const photoUpload = () =>
  FilesInterceptor('photos', MAX_PHOTOS_PER_KIND, {
    limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_PHOTOS_PER_KIND, fields: 20, fieldSize: 16 * 1024 },
  });

/** The films of a guest report are longer than a photo; the guard has already bounded the whole request. */
const guestUpload = () =>
  FilesInterceptor('files', MAX_PHOTOS_PER_KIND, {
    limits: { fileSize: GUEST_MAX_BYTES, files: MAX_PHOTOS_PER_KIND, fields: 20, fieldSize: 16 * 1024 },
  });

/** A random UUID: 122 bits nobody can guess, since it also opens the status of the report. */
const REPORT_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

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
  @UseInterceptors(photoUpload())
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiOperation({
    summary: 'Şikayet / talep / öneri gönder (takip numarası döner)',
    description: 'JSON ya da çok parçalı form; çok parçalıda en çok 5 fotoğraf `photos` alanında (JPEG/PNG/WebP, 8 MB).',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Same key on retry → same complaint, 200' })
  @ApiCreatedResponse({ type: CreatedComplaintDto })
  @ApiOkResponse({ type: CreatedComplaintDto, description: 'Retry of an already accepted submission' })
  async create(
    @CurrentPrincipal() p: Principal,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: CreateComplaintDto,
    @UploadedFiles() files: UploadedFile[] | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CitizenComplaintDetailView & { photoUploadFailed: boolean }> {
    if (!key || !IDEMPOTENCY_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { complaint, created, photoUploadFailed } = await this.complaints.create(
      p,
      { kind: body.kind ?? 'COMPLAINT', ...body },
      key,
      files,
    );
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return { ...citizenDetailView(await this.complaints.detailForCitizen(p, complaint.trackingNo)), photoUploadFailed };
  }

  @Post('complaints/guest')
  @UseGuards(GuestReportGuard)
  @UseInterceptors(guestUpload())
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Üye olmadan başvuru gönder (K-279): panelin gelen kutusuna düşer',
    description: 'En çok 5 dosya `files` alanında (JPEG/PNG/WebP, MP4/MOV), toplam 20 MB; konum bilgisi silinir.',
  })
  @ApiHeader({ name: 'X-Report-Key', required: true, description: 'Uygulamanın ürettiği UUID: yinelenen gönderim aynı başvurudur; durum da bununla sorulur' })
  @ApiCreatedResponse({ type: CreatedComplaintDto })
  @ApiOkResponse({ type: CreatedComplaintDto, description: 'Retry of an already accepted submission' })
  async createGuest(
    @Headers('x-report-key') key: string | undefined,
    @Body() body: GuestComplaintDto,
    @UploadedFiles() files: UploadedFile[] | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CitizenComplaintDetailView & { photoUploadFailed: boolean }> {
    if (!key || !REPORT_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { detail, created, photoUploadFailed } = await this.complaints.createGuest(body, key, files);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return { ...citizenDetailView(detail), photoUploadFailed };
  }

  @Get('complaints/guest')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Üye olmadan gönderilen başvurunun durumu (X-Report-Key ile)' })
  @ApiHeader({ name: 'X-Report-Key', required: true })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async guestDetail(@Headers('x-report-key') key: string | undefined): Promise<CitizenComplaintDetailView> {
    if (!key || !REPORT_KEY.test(key)) throw new ApiError('NOT_FOUND', HttpStatus.NOT_FOUND);
    return citizenDetailView(await this.complaints.detailForGuest(key));
  }

  @Post('complaints/:id/photos')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(photoUpload())
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Bildirime fotoğraf ekle (en çok 5; konum bilgisi sunucuda silinir)' })
  @ApiOkResponse({ type: CitizenComplaintDetailDto })
  async photos(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @UploadedFiles() files: UploadedFile[] | undefined,
  ): Promise<CitizenComplaintDetailView> {
    return citizenDetailView(await this.complaints.addPhotos(p, id, files));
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
  @UserRateLimit(USER_LIMITS.complaintComment)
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
