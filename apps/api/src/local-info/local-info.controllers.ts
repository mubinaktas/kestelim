import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PUBLIC_CACHE } from '../common/cache';
import {
  AnnouncementDto,
  AnnouncementPageDto,
  AnnouncementQueryDto,
  EmergencyContactDto,
  GalleryPhotoDto,
  NeighborhoodDto,
} from './local-info.dto';
import { EmergencyContactView } from './local-info.repositories';
import { AnnouncementItem, AnnouncementPage, GalleryItem, LocalInfoService, NeighborhoodItem } from './local-info.service';

// Public, read-only endpoints open to guests (CLAUDE.md §6.2: no login wall for local info).

@ApiTags('announcements')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly info: LocalInfoService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Yayındaki duyurular, kesintiler ve etkinlikler (acil olanlar önce)' })
  @ApiOkResponse({ type: AnnouncementPageDto })
  list(@Query() q: AnnouncementQueryDto): Promise<AnnouncementPage> {
    return this.info.announcements(q);
  }

  @Get(':id')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOkResponse({ type: AnnouncementDto })
  one(@Param('id', new ParseUUIDPipe()) id: string): Promise<AnnouncementItem> {
    return this.info.announcement(id);
  }
}

@ApiTags('emergency-contacts')
@Controller('emergency-contacts')
export class EmergencyContactsController {
  constructor(private readonly info: LocalInfoService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Acil ve önemli numaralar (kaynak ve son kontrol tarihiyle)' })
  @ApiOkResponse({ type: [EmergencyContactDto] })
  list(): Promise<EmergencyContactView[]> {
    return this.info.emergencyContacts();
  }
}

@ApiTags('neighborhoods')
@Controller('neighborhoods')
export class NeighborhoodsController {
  constructor(private readonly info: LocalInfoService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Mahalleler ve muhtar bilgileri' })
  @ApiOkResponse({ type: [NeighborhoodDto] })
  list(): Promise<NeighborhoodItem[]> {
    return this.info.neighborhoods();
  }
}

@ApiTags('gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly info: LocalInfoService) {}

  @Get()
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Ana sayfa manzara fotoğrafları (fotoğrafçı ve lisansıyla)' })
  @ApiOkResponse({ type: [GalleryPhotoDto] })
  list(): Promise<GalleryItem[]> {
    return this.info.gallery();
  }
}
