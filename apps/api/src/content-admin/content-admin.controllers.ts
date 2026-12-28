import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { ApiError } from '../common/api-error';
import { MAX_UPLOAD_BYTES } from '../complaints/media/complaint-media.service';
import {
  AdminAnnouncementQueryDto,
  AnnouncementInputDto,
  AnnouncementPatchDto,
  ContactInputDto,
  ContactPatchDto,
  GalleryInputDto,
  GalleryPatchDto,
  MarketExceptionDto,
  MarketExceptionPatchDto,
  MarketInputDto,
  MarketPatchDto,
  NeighborhoodInputDto,
  NeighborhoodPatchDto,
  ScheduleRuleDto,
  ScheduleRulePatchDto,
} from './content-admin.dto';
import {
  AdminAnnouncementView,
  AdminContactView,
  AdminGalleryView,
  AdminMarketView,
  AdminNeighborhoodView,
  ContentAdminService,
  StaffActor,
} from './content-admin.service';

/** Content is district-wide, not unit-scoped (CLAUDE.md §2 CONTENT_EDITOR, §8.1 "İçerik yönetimi"). */
export const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

function actorOf(p: Principal, req: Request): StaffActor {
  return { actorId: p.userId, ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null };
}

function instant(value: string | null | undefined, field: string): Date | null | undefined {
  if (value === undefined || value === null) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError('VALIDATION_FAILED', HttpStatus.BAD_REQUEST, { fields: [field] });
  return date;
}

const nullable = <T>(v: T | null | undefined): T | null => v ?? null;

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/markets')
export class MarketAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Tüm pazarlar (pasifler dahil), haftalık kurallar ve son 7 günden itibaren istisnalar' })
  list(): Promise<AdminMarketView[]> {
    return this.content.listMarkets();
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminMarketView> {
    return this.content.market(id);
  }

  @Post()
  @ApiCreatedResponse()
  create(@Body() dto: MarketInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminMarketView> {
    return this.content.createMarket(
      {
        ...dto,
        neighborhoodId: nullable(dto.neighborhoodId),
        lat: nullable(dto.lat),
        lng: nullable(dto.lng),
        description: nullable(dto.description),
        transportInfo: nullable(dto.transportInfo),
      },
      actorOf(p, req),
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarketPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminMarketView> {
    return this.content.updateMarket(id, dto, actorOf(p, req));
  }

  @Post(':id/schedule')
  @ApiOperation({ summary: 'Haftalık kural ekler (0 = Pazartesi). Aynı gün + aynı başlangıç tarihi: MARKET_RULE_EXISTS' })
  addRule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ScheduleRuleDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminMarketView> {
    return this.content.addScheduleRule(id, { ...dto, activeTo: nullable(dto.activeTo) }, actorOf(p, req));
  }

  @Post(':id/exceptions')
  @ApiOperation({ summary: 'Gün istisnası: iptal / taşındı / saat değişti. Aynı gün ikinci kez: MARKET_EXCEPTION_EXISTS' })
  addException(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarketExceptionDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminMarketView> {
    return this.content.addException(id, dto, actorOf(p, req));
  }
}

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin')
export class MarketScheduleAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Patch('market-schedules/:id')
  updateRule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ScheduleRulePatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminMarketView> {
    return this.content.updateScheduleRule(id, dto, actorOf(p, req));
  }

  @Delete('market-schedules/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteRule(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.deleteScheduleRule(id, actorOf(p, req));
  }

  @Patch('market-exceptions/:id')
  updateException(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarketExceptionPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminMarketView> {
    return this.content.updateException(id, dto, actorOf(p, req));
  }

  @Delete('market-exceptions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  deleteException(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.deleteException(id, actorOf(p, req));
  }
}

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/announcements')
export class AnnouncementAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Silinmemiş tüm duyurular (planlı, yayında, bitmiş), yeni başlayan önce' })
  list(@Query() q: AdminAnnouncementQueryDto) {
    return this.content.listAnnouncements(q);
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminAnnouncementView> {
    return this.content.announcement(id);
  }

  @Post()
  @ApiCreatedResponse()
  create(@Body() dto: AnnouncementInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminAnnouncementView> {
    return this.content.createAnnouncement(
      {
        title: dto.title,
        body: dto.body,
        imageUrl: nullable(dto.imageUrl),
        type: dto.type,
        publishStartAt: instant(dto.publishStartAt, 'publishStartAt')!,
        publishEndAt: instant(dto.publishEndAt, 'publishEndAt') ?? null,
        targetNeighborhoodIds: dto.targetNeighborhoodIds ?? [],
        requestPush: dto.requestPush ?? false,
      },
      actorOf(p, req),
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AnnouncementPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminAnnouncementView> {
    return this.content.updateAnnouncement(
      id,
      {
        title: dto.title,
        body: dto.body,
        imageUrl: dto.imageUrl,
        type: dto.type,
        publishStartAt: instant(dto.publishStartAt, 'publishStartAt') ?? undefined,
        publishEndAt: instant(dto.publishEndAt, 'publishEndAt'),
        targetNeighborhoodIds: dto.targetNeighborhoodIds,
        requestPush: dto.requestPush,
      },
      actorOf(p, req),
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.deleteAnnouncement(id, actorOf(p, req));
  }
}

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/emergency-contacts')
export class EmergencyContactAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(): Promise<AdminContactView[]> {
    return this.content.listContacts();
  }

  @Post()
  @ApiCreatedResponse()
  create(@Body() dto: ContactInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminContactView> {
    return this.content.createContact(dto, actorOf(p, req));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Numara değişirse yeni sourceCheckedOn zorunlu' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ContactPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminContactView> {
    return this.content.updateContact(id, dto, actorOf(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.deleteContact(id, actorOf(p, req));
  }
}

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/neighborhoods')
export class NeighborhoodAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(): Promise<AdminNeighborhoodView[]> {
    return this.content.listNeighborhoods();
  }

  @Post()
  @ApiCreatedResponse()
  create(@Body() dto: NeighborhoodInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminNeighborhoodView> {
    return this.content.createNeighborhood(
      {
        ...dto,
        muhtarName: nullable(dto.muhtarName),
        muhtarPhone: nullable(dto.muhtarPhone),
        muhtarAddress: nullable(dto.muhtarAddress),
        muhtarPhotoUrl: nullable(dto.muhtarPhotoUrl),
        lat: nullable(dto.lat),
        lng: nullable(dto.lng),
      },
      actorOf(p, req),
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Muhtar bilgisi değişirse yeni sourceCheckedOn zorunlu' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: NeighborhoodPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminNeighborhoodView> {
    return this.content.updateNeighborhood(id, dto, actorOf(p, req));
  }
}

const photoUpload = () =>
  FileInterceptor('photo', { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 20, fieldSize: 16 * 1024 } });

@ApiTags('admin-content')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/gallery')
export class GalleryAdminController {
  constructor(private readonly content: ContentAdminService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(): Promise<AdminGalleryView[]> {
    return this.content.listGallery();
  }

  @Post()
  @UseInterceptors(photoUpload())
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Fotoğraf yükler (alan: photo; JPEG/PNG/WebP ≤ 8 MB). Fotoğrafçı ve lisans zorunlu; EXIF temizlenir' })
  @ApiCreatedResponse()
  create(
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Body() dto: GalleryInputDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminGalleryView> {
    return this.content.addPhoto(
      file?.buffer,
      {
        ...dto,
        locationName: nullable(dto.locationName),
        licenseNote: nullable(dto.licenseNote),
        sourceUrl: nullable(dto.sourceUrl),
        lat: nullable(dto.lat),
        lng: nullable(dto.lng),
      },
      actorOf(p, req),
    );
  }

  @Patch(':id')
  @ApiOkResponse()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GalleryPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminGalleryView> {
    return this.content.updatePhoto(id, dto, actorOf(p, req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.content.deletePhoto(id, actorOf(p, req));
  }
}
