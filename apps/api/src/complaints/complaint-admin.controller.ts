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
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiError } from '../common/api-error';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { photoUpload } from './complaint.controller';
import type { UploadedFile } from './media/complaint-media.service';
import { Audit } from '../audit/audit.interceptor';
import { CurrentPrincipal, Principal, StaffAuth } from '../authz';
import { Clock } from '../common/clock';
import {
  AssignDto,
  InboxQueryDto,
  MergeDto,
  ModerationDecisionDto,
  OnBehalfComplaintDto,
  PhotoKindQueryDto,
  PriorityDto,
  StatusChangeDto,
  TextDto,
} from './complaint-admin.dto';
import { COMPLAINT_STAFF_ROLES, ComplaintAdminService } from './complaint-admin.service';
import { StaffComplaintDetailView, staffComplaintView, StaffComplaintView, staffDetailView } from './complaint-admin.views';

const Id = () => new ParseUUIDPipe();

/**
 * Panel: complaint inbox and case handling (CLAUDE.md §8.1). Unit-scoped: STAFF / UNIT_MANAGER
 * only ever see their units; other records are 404. Every write is audited.
 */
@ApiTags('admin · complaints')
@Controller('admin/complaints')
@StaffAuth(COMPLAINT_STAFF_ROLES)
export class ComplaintAdminController {
  constructor(
    private readonly service: ComplaintAdminService,
    private readonly clock: Clock,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Gelen kutusu (SLA’sı en yakın önce); moderation=FLAGGED moderasyon kuyruğu' })
  async inbox(
    @CurrentPrincipal() p: Principal,
    @Query() q: InboxQueryDto,
  ): Promise<{ items: StaffComplaintView[]; total: number; page: number; pageSize: number }> {
    const { items, total } = await this.service.inbox(p, q);
    const now = this.clock.now();
    return { items: items.map((c) => staffComplaintView(c, now)), total, page: q.page, pageSize: q.pageSize };
  }

  @Post()
  @Audit({ action: 'COMPLAINT_ENTERED_ON_BEHALF', entity: 'complaint' })
  @ApiOperation({ summary: 'Vatandaş adına şikayet girişi (telefon / yüz yüze); Idempotency-Key zorunlu' })
  async createOnBehalf(
    @CurrentPrincipal() p: Principal,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: OnBehalfComplaintDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!key || !/^[A-Za-z0-9_-]{8,128}$/.test(key)) throw new ApiError('IDEMPOTENCY_KEY_REQUIRED', HttpStatus.BAD_REQUEST);
    const { detail, created } = await this.service.createOnBehalf(p, { kind: body.kind ?? 'COMPLAINT', ...body }, key);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    const view = staffDetailView(detail, this.clock.now());
    return { id: view.complaint.id, ...view };
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @Audit({ action: 'COMPLAINT_VIEWED', entity: 'complaint', idParam: 'id', includeBody: false })
  @ApiOperation({ summary: 'Ayrıntı, tüm zaman çizelgesi (iç notlar dahil) ve vatandaş iletişim bilgisi' })
  async detail(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string): Promise<StaffComplaintDetailView> {
    return staffDetailView(await this.service.detail(p, id), this.clock.now());
  }

  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_ASSIGNED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Birime / personele ata (başka birime taşıma: müdür ve üstü)' })
  async assign(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: AssignDto) {
    return staffDetailView(await this.service.assign(p, id, body), this.clock.now());
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_STATUS_CHANGED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Durum değiştir (çözüldü / reddedildi için vatandaşa açıklama zorunlu)' })
  async status(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: StatusChangeDto) {
    return staffDetailView(await this.service.changeStatus(p, id, body.to, body.message), this.clock.now());
  }

  @Post(':id/replies')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_REPLIED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Vatandaşa yanıt ("Belediye" imzasıyla)' })
  async reply(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: TextDto) {
    return staffDetailView(await this.service.reply(p, id, body.text), this.clock.now());
  }

  @Post(':id/photos')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(photoUpload())
  @ApiConsumes('multipart/form-data')
  @Audit({ action: 'COMPLAINT_PHOTOS_ADDED', entity: 'complaint', idParam: 'id', includeBody: false })
  @ApiOperation({ summary: 'Çözüm öncesi / sonrası fotoğraf (vatandaşa görünür)' })
  async photos(
    @CurrentPrincipal() p: Principal,
    @Param('id', Id()) id: string,
    @Query() q: PhotoKindQueryDto,
    @UploadedFiles() files: UploadedFile[] | undefined,
  ) {
    return staffDetailView(await this.service.addPhotos(p, id, q.kind, files), this.clock.now());
  }

  @Post(':id/notes')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_NOTE_ADDED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'İç not (vatandaşa görünmez)' })
  async note(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: TextDto) {
    return staffDetailView(await this.service.note(p, id, body.text), this.clock.now());
  }

  @Post(':id/priority')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_PRIORITY_CHANGED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Öncelik (müdür ve üstü)' })
  async priority(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: PriorityDto) {
    return staffDetailView(await this.service.setPriority(p, id, body.priority), this.clock.now());
  }

  @Post(':id/moderation')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_MODERATED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Moderasyon kararı: onayla / gizle (müdür ve üstü)' })
  async moderate(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: ModerationDecisionDto) {
    return staffDetailView(await this.service.moderate(p, id, body.decision, body.message), this.clock.now());
  }

  @Post(':id/merge')
  @HttpCode(HttpStatus.OK)
  @Audit({ action: 'COMPLAINT_MERGED', entity: 'complaint', idParam: 'id' })
  @ApiOperation({ summary: 'Yinelenen bildirimi başka bir bildirimle birleştir (müdür ve üstü)' })
  async merge(@CurrentPrincipal() p: Principal, @Param('id', Id()) id: string, @Body() body: MergeDto) {
    return staffDetailView(await this.service.merge(p, id, body.intoId), this.clock.now());
  }
}
