import { ApiProperty } from '@nestjs/swagger';
import type { ComplaintMap, ComplaintMapItem } from './complaint-report.service';

export class ComplaintMapItemDto implements ComplaintMapItem {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'KST-2026-000123' }) trackingNo!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: ['RECEIVED', 'TRIAGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED', 'REOPENED'] }) status!: ComplaintMapItem['status'];
  @ApiProperty({ enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'] }) priority!: ComplaintMapItem['priority'];
  @ApiProperty({ format: 'uuid' }) categoryId!: string;
  @ApiProperty({ type: String, nullable: true }) categoryName!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) unitId!: string | null;
  @ApiProperty({ type: String, nullable: true }) unitName!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) neighborhoodId!: string | null;
  @ApiProperty({ type: String, nullable: true }) neighborhoodName!: string | null;
  @ApiProperty({ type: Number, nullable: true, description: 'Null when the citizen did not mark a place' }) lat!: number | null;
  @ApiProperty({ type: Number, nullable: true }) lng!: number | null;
  @ApiProperty() supportCount!: number;
  @ApiProperty({ type: String, format: 'date-time' }) slaDueAt!: Date;
  @ApiProperty({ description: 'Still open after its SLA' }) overdue!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}

export class ComplaintMapDto implements ComplaintMap {
  @ApiProperty({ example: '2026-11-08' }) from!: string;
  @ApiProperty({ example: '2026-12-07' }) to!: string;
  @ApiProperty({ description: 'True when only the newest 5000 are listed' }) truncated!: boolean;
  @ApiProperty({ type: [ComplaintMapItemDto] }) items!: ComplaintMapItemDto[];
}
