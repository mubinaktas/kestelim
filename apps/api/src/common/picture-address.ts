import { applyDecorators } from '@nestjs/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

/** Where a picture lies: an https address, or "places/name.jpg", a picture that comes with the app itself (K-278). */
export const PICTURE_ADDRESS = /^(https:\/\/[^\s"'<>]+|places\/[a-z0-9-]+\.jpg)$/;

export function PictureAddress(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({ type: String, nullable: true, description: 'https adresi ya da uygulamayla gelen resim: places/ad.jpg' }),
    IsOptional(),
    IsString(),
    MaxLength(1000),
    Matches(PICTURE_ADDRESS),
  );
}
