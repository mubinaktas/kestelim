import { Body, Controller, Get, Header, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query, Req, Res } from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CitizenAuth, CurrentPrincipal } from '../authz/auth.decorators';
import type { Principal } from '../authz/principal';
import { AppointmentDto, BookAppointmentDto, CancelDto, MineQueryDto, RescheduleDto } from './appointments.dto';
import { AppointmentsService, AppointmentView } from './appointments.service';

const IDEMPOTENCY_HEADER = {
  name: 'Idempotency-Key',
  required: true,
  description: 'Random id per user action (8-64 chars, [A-Za-z0-9_-]); retries with the same key return the same appointment',
};

@ApiTags('appointments')
@Controller('appointments')
@CitizenAuth()
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Book a slot (atomic; 201 created, 200 + Idempotent-Replayed on retry)' })
  @ApiHeader(IDEMPOTENCY_HEADER)
  @ApiCreatedResponse({ type: AppointmentDto })
  async book(
    @CurrentPrincipal() p: Principal,
    @Body() dto: BookAppointmentDto,
    @Headers('idempotency-key') key: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AppointmentView> {
    const { appointment, replayed } = await this.appointments.book(p, { slotId: dto.slotId, note: dto.note, idempotencyKey: key });
    if (replayed) res.status(HttpStatus.OK).setHeader('Idempotent-Replayed', 'true');
    return appointment;
  }

  @Get('mine')
  @ApiOkResponse({ type: [AppointmentDto] })
  mine(@CurrentPrincipal() p: Principal, @Query() q: MineQueryDto): Promise<AppointmentView[]> {
    return this.appointments.mine(p, q.scope ?? 'upcoming');
  }

  @Get(':id')
  @ApiOkResponse({ type: AppointmentDto })
  get(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string): Promise<AppointmentView> {
    return this.appointments.get(p, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AppointmentDto })
  cancel(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelDto, @Req() req: Request) {
    return this.appointments.cancel(p, id, dto.reason, { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null });
  }

  @Post(':id/reschedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Move to another slot atomically (new seat taken before the old one is released)' })
  @ApiHeader(IDEMPOTENCY_HEADER)
  @ApiOkResponse({ type: AppointmentDto })
  async reschedule(
    @CurrentPrincipal() p: Principal,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleDto,
    @Headers('idempotency-key') key: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AppointmentView> {
    const { appointment, replayed } = await this.appointments.reschedule(p, id, { slotId: dto.slotId, idempotencyKey: key });
    if (replayed) res.setHeader('Idempotent-Replayed', 'true');
    return appointment;
  }

  @Get(':id/calendar.ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="randevu.ics"')
  @ApiProduces('text/calendar')
  @ApiOkResponse({ description: 'iCalendar event ("Takvime ekle")' })
  calendar(@CurrentPrincipal() p: Principal, @Param('id', ParseUUIDPipe) id: string): Promise<string> {
    return this.appointments.calendar(p, id);
  }
}
