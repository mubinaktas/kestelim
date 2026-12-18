import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCreatedResponse, ApiHeader, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { HOME_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { COMMUNITY_MAX_UPLOAD_BYTES } from '../community-media/community-media.service';
import {
  AdminContestDto,
  AdminEntriesQueryDto,
  AdminEntryDto,
  AdminEntryListDto,
  ContestDto,
  ContestEntryListDto,
  ContestInputDto,
  ContestPatchDto,
  ContestResultsDto,
  MyEntryDto,
  MyContestVoteDto,
  PageQueryDto,
  RejectEntryDto,
  SubmitEntryDto,
  ContestVoteDto,
  GalleryPromotionDto,
  PromoteToGalleryDto,
} from './photo-contest.dto';
import {
  AdminContestView,
  AdminEntryView,
  ContestView,
  EntryView,
  GalleryPromotionView,
  MyEntryView,
  Page,
  PhotoContestService,
} from './photo-contest.service';

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,128}$/;

const photoUpload = () =>
  FilesInterceptor('photo', 1, { limits: { fileSize: COMMUNITY_MAX_UPLOAD_BYTES, files: 1, fields: 20, fieldSize: 16 * 1024 } });

@ApiTags('photo-contests')
@Controller('photo-contests')
export class PhotoContestsController {
  constructor(private readonly contests: PhotoContestService) {}

  @Get()
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Yayındaki fotoğraf yarışmaları (aşama `phase` ile); biteli bir yıldan az olanlar da listelenir' })
  @ApiOkResponse({ type: [ContestDto] })
  list(): Promise<ContestView[]> {
    return this.contests.list();
  }

  @Get(':id')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOkResponse({ type: ContestDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<ContestView> {
    return this.contests.detail(id);
  }

  @Get(':id/entries')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({
    summary: 'Onaylı fotoğraflar (oylama başlayınca). Sıra yarışmaya özgü, sabit ve gönderim sırasından bağımsızdır; oy sayısı yoktur',
  })
  @ApiOkResponse({ type: ContestEntryListDto })
  entries(@Param('id', ParseUUIDPipe) id: string, @Query() q: PageQueryDto): Promise<Page<EntryView>> {
    return this.contests.entries(id, q.page, q.limit);
  }

  @Get(':id/results')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Sıralama ve oy sayıları; yalnızca personel açıkladıktan sonra (yoksa 409 CONTEST_RESULTS_NOT_READY)' })
  @ApiOkResponse({ type: ContestResultsDto })
  results(@Param('id', ParseUUIDPipe) id: string): ReturnType<PhotoContestService['results']> {
    return this.contests.results(id);
  }
}

@ApiTags('photo-contests')
@CitizenAuth()
@Controller()
export class PhotoContestParticipationController {
  constructor(private readonly contests: PhotoContestService) {}

  @Post('photo-contests/:id/entries')
  @UseInterceptors(photoUpload())
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Fotoğraf gönder (alan: photo; JPEG/PNG/WebP ≤ 8 MB, konum bilgisi sunucuda silinir)',
    description: 'Yalnızca gönderim döneminde; her gönderi yayına girmeden incelenir. `rightsConsent=true` zorunlu.',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Aynı anahtarla tekrar → aynı gönderi, 200' })
  @ApiCreatedResponse({ type: MyEntryDto })
  async submit(
    @CurrentPrincipal() p: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Body() dto: SubmitEntryDto,
    @UploadedFiles() files: { buffer: Buffer }[] | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MyEntryView> {
    if (!key || !IDEMPOTENCY_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { entry, created } = await this.contests.submit(p.userId, id, dto, key, files);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return entry;
  }

  @Post('photo-contests/:id/vote')
  @ApiOperation({ summary: 'Oy ver (yarışma başına bir oy, değiştirilemez; kendi fotoğrafına verilemez)' })
  @ApiCreatedResponse({ type: MyContestVoteDto })
  vote(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ContestVoteDto): ReturnType<PhotoContestService['vote']> {
    return this.contests.vote(p.userId, id, dto.entryId);
  }

  @Post('photo-contest-entries/:id/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Gönderimi geri çek (oylama başlayana kadar); fotoğraf silinir' })
  @ApiOkResponse({ type: MyEntryDto })
  withdraw(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string): Promise<MyEntryView> {
    return this.contests.withdraw(p.userId, id);
  }

  @Get('me/photo-contest-entries')
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: [MyEntryDto] })
  myEntries(@CurrentPrincipal() p: Principal): Promise<MyEntryView[]> {
    return this.contests.myEntries(p.userId);
  }

  @Get('me/photo-contest-votes')
  @Header('Cache-Control', 'private, no-store')
  @ApiOkResponse({ type: [MyContestVoteDto] })
  myVotes(@CurrentPrincipal() p: Principal): ReturnType<PhotoContestService['myVotes']> {
    return this.contests.myVotes(p.userId);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-photo-contests')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/photo-contests')
export class AdminPhotoContestsController {
  constructor(private readonly contests: PhotoContestService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminContestDto] })
  list(): Promise<AdminContestView[]> {
    return this.contests.adminList();
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminContestDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminContestView> {
    return this.contests.adminOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: AdminContestDto })
  create(@Body() dto: ContestInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminContestView> {
    return this.contests.create(dto, staffActor(p, req));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Taslakta her alan; yayından sonra yalnızca başlık ve açıklama (409 CONTEST_PUBLISHED)' })
  @ApiOkResponse({ type: AdminContestDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ContestPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminContestView> {
    return this.contests.update(id, dto, staffActor(p, req));
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminContestDto })
  publish(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminContestView> {
    return this.contests.publish(id, staffActor(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yalnızca yayınlanmamış taslak' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.contests.remove(id, staffActor(p, req));
  }

  @Get(':id/entries')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Gönderiler; status=PENDING_REVIEW inceleme kuyruğudur (eskiden yeniye). Oy sayısı personele açıktır' })
  @ApiOkResponse({ type: AdminEntryListDto })
  entries(@Param('id', ParseUUIDPipe) id: string, @Query() q: AdminEntriesQueryDto): Promise<Page<AdminEntryView>> {
    return this.contests.adminEntries(id, q);
  }

  @Get(':id/results')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Anlık sıralama (personel, her zaman)' })
  @ApiOkResponse({ type: ContestResultsDto })
  results(@Param('id', ParseUUIDPipe) id: string): ReturnType<PhotoContestService['adminResults']> {
    return this.contests.adminResults(id);
  }

  @Post(':id/publish-results')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sıralamayı herkese aç (yalnızca oylama bittikten sonra, 409 CONTEST_PHASE)' })
  @ApiOkResponse({ type: AdminContestDto })
  publishResults(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminContestView> {
    return this.contests.publishResults(id, staffActor(p, req));
  }

  @Post('entries/:entryId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminEntryDto })
  approve(@Param('entryId', ParseUUIDPipe) entryId: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminEntryView> {
    return this.contests.approve(entryId, staffActor(p, req));
  }

  @Post('entries/:entryId/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bekleyen gönderiyi reddeder ya da onaylıyı geri çeker (oyları silinir, oy verenler tekrar oy verebilir); fotoğraf silinir' })
  @ApiOkResponse({ type: AdminEntryDto })
  reject(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: RejectEntryDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminEntryView> {
    return this.contests.reject(entryId, dto.reason, staffActor(p, req));
  }

  @Post('entries/:entryId/promote-to-gallery')
  @ApiOperation({
    summary: 'Gönderiyi manzara galerisine al (sonuç açıklandıktan sonra; katılımcının ayrı galeri izni şart)',
    description:
      'Fotoğraf galeri için kopyalanır, lisans CONTEST_CONSENT, fotoğrafçı gönderideki ad. 409: CONTEST_PHASE, CONTEST_ENTRY_NOT_APPROVED, ' +
      'CONTEST_GALLERY_CONSENT_MISSING, CONTEST_ALREADY_IN_GALLERY, MEDIA_SCAN_PENDING, MEDIA_REJECTED',
  })
  @ApiCreatedResponse({ type: GalleryPromotionDto })
  promote(
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: PromoteToGalleryDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<GalleryPromotionView> {
    return this.contests.promoteToGallery(entryId, dto, staffActor(p, req));
  }
}
