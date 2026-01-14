import { Controller, Get, Patch, Param, Body, Query } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketStatus, TicketPriority } from '../database/entities/ticket.entity';

@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Get()
  async getTickets(
    @Query('userId') userId?: string,
    @Query('status') status?: TicketStatus,
  ) {
    return this.ticketsService.getTickets(userId, status);
  }

  @Get(':id')
  async getTicket(@Param('id') id: string) {
    return this.ticketsService.getTicket(id);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: TicketStatus; assignedTo?: string },
  ) {
    return this.ticketsService.updateTicketStatus(id, body.status, body.assignedTo);
  }

  @Patch(':id/priority')
  async updatePriority(
    @Param('id') id: string,
    @Body() body: { priority: TicketPriority },
  ) {
    return this.ticketsService.updateTicketPriority(id, body.priority);
  }
}
