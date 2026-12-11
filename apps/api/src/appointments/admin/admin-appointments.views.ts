import { ApiProperty } from '@nestjs/swagger';

/** OpenAPI response shapes of the panel's unit/service/day-list routes (K-103). */
class UnitCountsDto {
  @ApiProperty() services!: number;
  @ApiProperty() staff!: number;
}

export class AdminUnitDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ nullable: true, type: String }) address!: string | null;
  @ApiProperty({ nullable: true, type: Number }) lat!: number | null;
  @ApiProperty({ nullable: true, type: Number }) lng!: number | null;
  @ApiProperty({ nullable: true, type: String }) phone!: string | null;
  @ApiProperty({ type: Object, description: 'Working hours as entered by the unit' }) workingHours!: Record<string, unknown>;
  @ApiProperty({ type: Object }) settings!: Record<string, unknown>;
  @ApiProperty() active!: boolean;
  @ApiProperty({ nullable: true, type: String, description: 'Where the data was checked (docs/VERI-KAYNAKLARI.md)' }) source!: string | null;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) sourceCheckedAt!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ type: UnitCountsDto }) _count!: UnitCountsDto;
}

export class SlotTemplateViewDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) serviceId!: string;
  @ApiProperty({ minimum: 0, maximum: 6, description: '0 = Monday' }) weekday!: number;
  @ApiProperty({ description: 'Minutes after local midnight' }) startMinute!: number;
  @ApiProperty() endMinute!: number;
  @ApiProperty() slotMinutes!: number;
  @ApiProperty() capacity!: number;
  @ApiProperty({ format: 'date-time', description: 'Local date at 00:00Z' }) activeFrom!: string;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) activeTo!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class AdminServiceDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) unitId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true, type: String }) description!: string | null;
  @ApiProperty({ type: [String] }) requiredDocuments!: string[];
  @ApiProperty() durationMinutes!: number;
  @ApiProperty() requiresAppointment!: boolean;
  @ApiProperty({ type: Object, description: 'Per-service booking rules (K-031)' }) bookingRules!: Record<string, unknown>;
  @ApiProperty() active!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ type: [SlotTemplateViewDto] }) templates!: SlotTemplateViewDto[];
}

class DayListServiceDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}

class DayListCitizenDto {
  @ApiProperty({ nullable: true, type: String }) fullName!: string | null;
  @ApiProperty({ nullable: true, type: String, description: 'E.164; shown to the desk to call the citizen' }) phone!: string | null;
}

export class DayListItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['BOOKED', 'CANCELLED_BY_USER', 'CANCELLED_BY_UNIT', 'COMPLETED', 'NO_SHOW'] }) status!: string;
  @ApiProperty({ example: 'ACD347' }) code!: string;
  @ApiProperty({ enum: ['APP', 'PHONE', 'WALK_IN'] }) channel!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiProperty({ type: DayListServiceDto }) service!: DayListServiceDto;
  @ApiProperty({ type: DayListCitizenDto }) citizen!: DayListCitizenDto;
  @ApiProperty({ nullable: true, type: String }) note!: string | null;
  @ApiProperty({ nullable: true, type: String, format: 'date-time' }) completedAt!: string | null;
}

export class SlotExceptionViewDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) unitId!: string;
  @ApiProperty({ nullable: true, type: String, format: 'uuid', description: 'null = the whole unit' }) serviceId!: string | null;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiProperty() reason!: string;
  @ApiProperty({ nullable: true, type: String, format: 'uuid' }) createdById!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class SlotExceptionDeletedDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ description: 'Future slots opened again (cancelled bookings stay cancelled)' }) reopenedSlots!: number;
}
