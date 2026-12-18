import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentPrincipal, StaffAuth } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { PUBLIC_CACHE } from '../common/cache';
import { staffActor } from '../common/tx-audit';
import {
  AdminBusinessDto,
  AdminBusinessListDto,
  AdminBusinessQueryDto,
  AdminCategoryDto,
  BusinessDto,
  BusinessInputDto,
  BusinessListDto,
  BusinessPatchDto,
  BusinessQueryDto,
  DirectoryCategoryDto,
  CategoryInputDto,
  CategoryPatchDto,
} from './directory.dto';
import { AdminBusinessView, AdminCategoryView, BusinessView, CategoryView, DirectoryService, Page } from './directory.service';

@ApiTags('directory')
@Controller('directory')
export class DirectoryController {
  constructor(private readonly directory: DirectoryService) {}

  @Get('categories')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'Esnaf rehberi kategorileri (aktif işletme sayısıyla)' })
  @ApiOkResponse({ type: [DirectoryCategoryDto] })
  categories(): Promise<CategoryView[]> {
    return this.directory.categories();
  }

  @Get('businesses')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOperation({ summary: 'İşletmeler (ada göre); kategori, mahalle ve ad araması süzgeçleri' })
  @ApiOkResponse({ type: BusinessListDto })
  list(@Query() q: BusinessQueryDto): Promise<Page<BusinessView>> {
    return this.directory.list(q);
  }

  @Get('businesses/:id')
  @Header('Cache-Control', PUBLIC_CACHE)
  @ApiOkResponse({ type: BusinessDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<BusinessView> {
    return this.directory.detail(id);
  }
}

const CONTENT_ROLES = ['CONTENT_EDITOR', 'ADMIN', 'SUPER_ADMIN'] as const;

@ApiTags('admin-directory')
@StaffAuth(CONTENT_ROLES)
@Controller('admin/directory')
export class AdminDirectoryController {
  constructor(private readonly directory: DirectoryService) {}

  @Get('categories')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: [AdminCategoryDto] })
  categories(): Promise<AdminCategoryView[]> {
    return this.directory.adminCategories();
  }

  @Post('categories')
  @ApiCreatedResponse({ type: AdminCategoryDto })
  createCategory(@Body() dto: CategoryInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminCategoryView> {
    return this.directory.createCategory(dto, staffActor(p, req));
  }

  @Patch('categories/:id')
  @ApiOkResponse({ type: AdminCategoryDto })
  updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminCategoryView> {
    return this.directory.updateCategory(id, dto, staffActor(p, req));
  }

  @Delete('categories/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Yalnızca içinde işletme olmayan kategori (409 DIRECTORY_CATEGORY_NOT_EMPTY)' })
  @ApiNoContentResponse()
  deleteCategory(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.directory.deleteCategory(id, staffActor(p, req));
  }

  @Get('businesses')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminBusinessListDto })
  list(@Query() q: AdminBusinessQueryDto): Promise<Page<AdminBusinessView>> {
    return this.directory.adminList(q);
  }

  @Get('businesses/:id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ type: AdminBusinessDto })
  one(@Param('id', ParseUUIDPipe) id: string): Promise<AdminBusinessView> {
    return this.directory.adminOne(id);
  }

  @Post('businesses')
  @ApiOperation({ summary: 'İşletme ekle; kaynak notu ve kontrol tarihi zorunlu (CLAUDE.md §0.2)' })
  @ApiCreatedResponse({ type: AdminBusinessDto })
  create(@Body() dto: BusinessInputDto, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<AdminBusinessView> {
    return this.directory.create(dto, staffActor(p, req));
  }

  @Patch('businesses/:id')
  @ApiOperation({ summary: 'Ad, adres, telefon, saat ya da web değişirse yeni (eskisinden geri olmayan) sourceCheckedOn zorunlu' })
  @ApiOkResponse({ type: AdminBusinessDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BusinessPatchDto,
    @CurrentPrincipal() p: Principal,
    @Req() req: Request,
  ): Promise<AdminBusinessView> {
    return this.directory.update(id, dto, staffActor(p, req));
  }

  @Delete('businesses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'İşletmeyi kaldır (işletme sahibinin talebi dahil); herkese açık yerlerden hemen düşer' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: Request): Promise<void> {
    return this.directory.remove(id, staffActor(p, req));
  }
}
