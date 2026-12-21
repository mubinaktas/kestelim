import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export const SITE_ITEM_KINDS = ['NEWS', 'ANNOUNCEMENT'] as const;

export class SiteItemQueryDto {
  @ApiProperty({ enum: SITE_ITEM_KINDS })
  @IsIn(SITE_ITEM_KINDS)
  kind!: (typeof SITE_ITEM_KINDS)[number];

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;
}

export class SiteItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
  @ApiProperty({ enum: SITE_ITEM_KINDS })
  kind!: string;
  @ApiProperty({ description: 'Full text lives on the municipality site; the app links here' })
  url!: string;
  @ApiProperty()
  title!: string;
  @ApiProperty({ nullable: true, type: String })
  summary!: string | null;
  @ApiProperty({ nullable: true, type: String })
  imageUrl!: string | null;
  @ApiProperty({ example: '2026-12-20' })
  publishedOn!: string;
}

export class SiteItemPageDto {
  @ApiProperty()
  total!: number;
  @ApiProperty({ type: [SiteItemDto] })
  items!: SiteItemDto[];
}
