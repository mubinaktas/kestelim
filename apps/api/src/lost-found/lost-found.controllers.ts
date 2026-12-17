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
  Req,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CitizenAuth, CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { HOME_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import { COMMUNITY_MAX_UPLOAD_BYTES } from '../community-media/community-media.service';
import {
  AdminLostFoundDto,
  AdminLostFoundListDto,
  AdminLostFoundQueryDto,
  CloseLostFoundDto,
  CreateLostFoundDto,
  LostFoundContactDto,
  LostFoundDetailDto,
  LostFoundListDto,
  LostFoundListQueryDto,
  MyLostFoundDto,
  LostFoundReportReceiptDto,
  RejectLostFoundDto,
  RemoveLostFoundDto,
  ReportLostFoundDto,
} from './lost-found.dto';
import { AdminPost, Detail, LostFoundService, MyPost, Page, Summary } from './lost-found.service';
import { MAX_PHOTOS_PER_POST } from './lost-found-rules';

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,128}$/;

const photoUpload = () =>
  FilesInterceptor('photos', MAX_PHOTOS_PER_POST, {
    limits: { fileSize: COMMUNITY_MAX_UPLOAD_BYTES, files: MAX_PHOTOS_PER_POST, fields: 20, fieldSize: 16 * 1024 },
  });

@ApiTags('lost-found')
@Controller('lost-found')
export class LostFoundController {
  constructor(private readonly posts: LostFoundService) {}

  @Get()
  @Header('Cache-Control', HOME_CACHE)
  @ApiOperation({ summary: 'Açık kayıp / bulunan ilanları (yeniden eskiye). Telefon numarası listede yoktur' })
  @ApiOkResponse({ type: LostFoundListDto })
  list(@Query() q: LostFoundListQueryDto): Promise<Page<Summary>> {
    return this.posts.list(q);
  }

  @Get(':id')
  @Header('Cache-Control', HOME_CACHE)
  @ApiOkResponse({ type: LostFoundDetailDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<Detail> {
    return this.posts.detail(id);
  }

  @Get(':id/contact')
  @CitizenAuth()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'İlan sahibinin paylaştığı telefon (yalnızca giriş yapmış vatandaş)' })
  @ApiOkResponse({ type: LostFoundContactDto })
  contact(@Param('id', ParseUUIDPipe) id: string): Promise<{ phone: string }> {
    return this.posts.contact(id);
  }

  @Post()
  @CitizenAuth()
  @UseInterceptors(photoUpload())
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiOperation({
    summary: 'İlan ver (kayıp / bulundu)',
    description:
      'JSON ya da çok parçalı form; çok parçalıda en çok 3 fotoğraf `photos` alanında. Kırıcı ifade ya da kişisel bilgi içeren ilan yayına girmeden incelemeye alınır (status=PENDING_REVIEW).',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Aynı anahtarla tekrar → aynı ilan, 200' })
  @ApiCreatedResponse({ type: MyLostFoundDto })
  async create(
    @CurrentPrincipal() p: Principal,
    @Headers('idempotency-key') key: string | undefined,
    @Body() dto: CreateLostFoundDto,
    @UploadedFiles() files: { buffer: Buffer }[] | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MyPost> {
    if (!key || !IDEMPOTENCY_KEY.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { post, created } = await this.posts.create(p.userId, dto, key, files);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return post;
  }

  @Post(':id/report')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Yayındaki ilanı bildir (dolandırıcılık, hakaret, başkasının kişisel bilgisi …)',
    description:
      'Kişi başına ilan başına bir bildirim; tekrar aynı yanıtı verir. 3 farklı bildirim ilanı moderatör bakana kadar yayından alır. Kendi ilanı 409 LOST_FOUND_OWN_POST, 24 saatte 10 bildirim sonrası 429.',
  })
  @ApiOkResponse({ type: LostFoundReportReceiptDto })
  report(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReportLostFoundDto): Promise<{ received: true }> {
    return this.posts.report(p.userId, id, dto.reason, dto.note);
  }

  @Post(':id/close')
  @CitizenAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kendi ilanını kapat (eşyaya kavuştum / vazgeçtim); fotoğraflar ve telefon silinir' })
  @ApiOkResponse({ type: MyLostFoundDto })
  close(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CloseLostFoundDto): Promise<MyPost> {
    return this.posts.close(p.userId, id, dto.reason);
  }
}

@ApiTags('lost-found')
@CitizenAuth()
@Controller('me/lost-found')
export class MyLostFoundController {
  constructor(private readonly posts: LostFoundService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Verdiğim ilanlar (durum, inceleme nedeni, red gerekçesi ile)' })
  @ApiOkResponse({ type: [MyLostFoundDto] })
  mine(@CurrentPrincipal() p: Principal): Promise<MyPost[]> {
    return this.posts.mine(p.userId);
  }
}

const MODERATION_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-lost-found')
@StaffAuth(MODERATION_ROLES)
@Controller('admin/lost-found')
export class AdminLostFoundController {
  constructor(private readonly posts: LostFoundService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'İlanlar; status=PENDING_REVIEW moderasyon kuyruğudur (eskiden yeniye)' })
  @ApiOkResponse({ type: AdminLostFoundListDto })
  list(@Query() q: AdminLostFoundQueryDto): Promise<Page<AdminPost>> {
    return this.posts.adminList(q);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminLostFoundDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminPost> {
    return this.posts.adminOne(id);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminLostFoundDto })
  approve(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminPost> {
    return this.posts.approve(id, staffActor(p, req));
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AdminLostFoundDto })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectLostFoundDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminPost> {
    return this.posts.reject(id, dto.reason, staffActor(p, req));
  }

  @Post(':id/dismiss-reports')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yayındaki ilan uygun: bakılmamış bildirimleri kapat (sayaç sıfırlanır)' })
  @ApiOkResponse({ type: AdminLostFoundDto })
  dismissReports(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminPost> {
    return this.posts.dismissReports(id, staffActor(p, req));
  }

  @Post(':id/remove')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yayındaki ya da bekleyen ilanı kaldır (fotoğraf ve telefon silinir)' })
  @ApiOkResponse({ type: AdminLostFoundDto })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RemoveLostFoundDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminPost> {
    return this.posts.remove(id, dto.note, staffActor(p, req));
  }
}
