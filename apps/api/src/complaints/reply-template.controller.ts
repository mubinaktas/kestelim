import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsUUID, Length, ValidateIf } from 'class-validator';
import { Audit } from '../audit/audit.interceptor';
import { CurrentPrincipal, Principal, StaffAuth } from '../authz';
import { COMPLAINT_MANAGER_ROLES, COMPLAINT_STAFF_ROLES } from './complaint-admin.service';
import type { ReplyTemplateRecord } from './complaint.repositories';
import { ReplyTemplateService } from './reply-template.service';

class TemplateQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;
}

class CreateTemplateDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @Length(2, 120)
  title!: string;

  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @Length(2, 2000)
  body!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, type: String, description: 'null = shared by all units (ADMIN)' })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  unitId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, type: String })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  categoryId?: string | null;
}

class UpdateTemplateDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  title?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @Length(2, 2000)
  body?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, type: String })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  categoryId?: string | null;

  @ApiPropertyOptional({ description: 'false = archive' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

@ApiTags('admin · complaints')
@Controller('admin/complaint-reply-templates')
export class ReplyTemplateController {
  constructor(private readonly service: ReplyTemplateService) {}

  @Get()
  @StaffAuth(COMPLAINT_STAFF_ROLES)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Yanıt şablonları (birimim + ortak)' })
  list(@CurrentPrincipal() p: Principal, @Query() q: TemplateQueryDto): Promise<ReplyTemplateRecord[]> {
    return this.service.list(p, q.categoryId);
  }

  @Post()
  @StaffAuth(COMPLAINT_MANAGER_ROLES)
  @Audit({ action: 'COMPLAINT_TEMPLATE_CREATED', entity: 'complaint_reply_template' })
  @ApiOperation({ summary: 'Şablon ekle (birim müdürü kendi birimine; ortak şablon: ADMIN)' })
  create(@CurrentPrincipal() p: Principal, @Body() body: CreateTemplateDto): Promise<ReplyTemplateRecord> {
    return this.service.create(p, body);
  }

  @Patch(':id')
  @StaffAuth(COMPLAINT_MANAGER_ROLES)
  @Audit({ action: 'COMPLAINT_TEMPLATE_UPDATED', entity: 'complaint_reply_template', idParam: 'id' })
  @ApiOperation({ summary: 'Şablonu düzenle / arşivle' })
  update(
    @CurrentPrincipal() p: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateTemplateDto,
  ): Promise<ReplyTemplateRecord> {
    return this.service.update(p, id, body);
  }
}
