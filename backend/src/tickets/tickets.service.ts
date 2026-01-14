import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket, TicketStatus, TicketPriority } from '../database/entities/ticket.entity';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private ticketRepository: Repository<Ticket>,
  ) {}

  async getTicket(id: string): Promise<Ticket | null> {
    return this.ticketRepository.findOne({ where: { id } });
  }

  async getTickets(userId?: string, status?: TicketStatus): Promise<Ticket[]> {
    const where: any = {};
    if (userId) where.userId = userId;
    if (status) where.status = status;

    return this.ticketRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async updateTicketStatus(
    id: string,
    status: TicketStatus,
    assignedTo?: string,
  ): Promise<Ticket> {
    const ticket = await this.ticketRepository.findOne({ where: { id } });
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    ticket.status = status;
    if (assignedTo) {
      ticket.assignedTo = assignedTo;
    }

    return this.ticketRepository.save(ticket);
  }

  async updateTicketPriority(id: string, priority: TicketPriority): Promise<Ticket> {
    const ticket = await this.ticketRepository.findOne({ where: { id } });
    if (!ticket) {
      throw new Error('Ticket not found');
    }

    ticket.priority = priority;
    return this.ticketRepository.save(ticket);
  }
}
