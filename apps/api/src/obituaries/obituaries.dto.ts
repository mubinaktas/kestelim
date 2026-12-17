import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const nullable = ({ value }: { value: unknown }) => (value === '' ? null : value);
const STATUSES = ['DRAFT', 'PUBLISHED', 'WITHDRAWN'] as const;

export class ObituaryInputDto {
  @ApiProperty({ minLength: 3, maxLength: 100 }) @IsString() @MinLength(3) @MaxLength(100) deceasedName!: string;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @Type(() => Number) @IsInt() @Min(1850) @Max(2100) birthYear?: number | null;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @Transform(nullable) @IsUUID() neighborhoodId?: string | null;
  @ApiPropertyOptional({ maxLength: 300, description: 'Ailenin seçtiği kısa metin; iletişim bilgisi içeremez' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(300) message?: string | null;
  @ApiPropertyOptional({ format: 'date-time', description: 'Cenaze namazı zamanı' }) @IsOptional() @Transform(nullable) @IsDateString() funeralAt?: string | null;
  @ApiPropertyOptional({ maxLength: 150, example: 'Kestel Merkez Camii' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) funeralPlace?: string | null;
  @ApiPropertyOptional({ maxLength: 150 }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) burialPlace?: string | null;
  @ApiPropertyOptional({ maxLength: 150, description: 'Taziye yeri; ev adresi yerine genel bir yer önerilir' }) @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) condolencePlace?: string | null;

  @ApiProperty({ minLength: 3, maxLength: 200, description: 'Ailenin yazılı talebi: başvuru/tutanak numarası' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  familyConsentNote!: string;

  @ApiProperty({ example: '2026-12-17', description: 'Talebin tarihi (bugünden ileri olamaz)' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  familyConsentOn!: string;
}

export class ObituaryPatchDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(3) @MaxLength(100) deceasedName?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @Type(() => Number) @IsInt() @Min(1850) @Max(2100) birthYear?: number | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsUUID() neighborhoodId?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(300) message?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsDateString() funeralAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) funeralPlace?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) burialPlace?: string | null;
  @ApiPropertyOptional() @IsOptional() @Transform(nullable) @IsString() @MaxLength(150) condolencePlace?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(3) @MaxLength(200) familyConsentNote?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) familyConsentOn?: string;
}

export class WithdrawDto {
  @ApiProperty({ minLength: 3, maxLength: 200, description: 'Örn. "Aile talebiyle geri çekildi" (denetim kaydına yazılır)' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  reason!: string;
}

export class ObituaryQueryDto {
  @ApiPropertyOptional({ enum: STATUSES }) @IsOptional() @IsIn(STATUSES) status?: (typeof STATUSES)[number];
}

export class FeatureInputDto {
  @ApiProperty() @IsBoolean() enabled!: boolean;

  @ApiPropertyOptional({ minLength: 3, maxLength: 200, description: 'Açarken zorunlu: belediyenin yazılı onayının sayısı/tarihi' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  approvalNote?: string;
}

export class ObituaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() deceasedName!: string;
  @ApiProperty({ type: Number, nullable: true }) birthYear!: number | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) neighborhoodId!: string | null;
  @ApiProperty({ type: String, nullable: true }) neighborhoodName!: string | null;
  @ApiProperty({ type: String, nullable: true }) message!: string | null;
  @ApiProperty({ type: Date, nullable: true }) funeralAt!: Date | null;
  @ApiProperty({ type: String, nullable: true }) funeralPlace!: string | null;
  @ApiProperty({ type: String, nullable: true }) burialPlace!: string | null;
  @ApiProperty({ type: String, nullable: true }) condolencePlace!: string | null;
  @ApiProperty({ type: Date, nullable: true }) publishedAt!: Date | null;
}

export class ObituaryListDto {
  @ApiProperty({ description: 'false: özellik kapalı (belediye onayı yok); uygulama menüyü göstermez' }) enabled!: boolean;
  @ApiProperty({ type: [ObituaryDto] }) items!: ObituaryDto[];
}

export class AdminObituaryDto extends ObituaryDto {
  @ApiProperty({ enum: STATUSES }) status!: string;
  @ApiProperty() familyConsentNote!: string;
  @ApiProperty({ example: '2026-12-17' }) familyConsentOn!: string;
  @ApiProperty({ type: Date, nullable: true }) expiresAt!: Date | null;
  @ApiProperty({ type: String, format: 'uuid' }) createdById!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) publishedById!: string | null;
  @ApiProperty({ type: Date, nullable: true }) withdrawnAt!: Date | null;
  @ApiProperty({ type: String, nullable: true }) withdrawReason!: string | null;
  @ApiProperty() createdAt!: Date;
}

export class FeatureDto {
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ type: String, nullable: true }) approvalNote!: string | null;
  @ApiProperty({ type: Date, nullable: true }) changedAt!: Date | null;
}
