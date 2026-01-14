import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket, TicketPriority, TicketStatus } from '../database/entities/ticket.entity';
import { Conversation, ConversationStatus } from '../database/entities/conversation.entity';

@Injectable()
export class EscalationAgent {
  constructor(
    @InjectRepository(Ticket)
    private ticketRepository: Repository<Ticket>,
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
  ) {}

  async createTicket(
    conversationId: string,
    userId: string,
    title: string,
    description: string,
    transcript: string,
    priority: TicketPriority = TicketPriority.MEDIUM,
  ): Promise<Ticket> {
    const ticket = this.ticketRepository.create({
      conversationId,
      userId,
      title,
      description,
      transcript,
      priority,
      status: TicketStatus.OPEN,
    });

    await this.ticketRepository.save(ticket);

    // Update conversation status
    await this.conversationRepository.update(conversationId, {
      status: ConversationStatus.ESCALATED,
      currentAgent: 'human',
    });

    return ticket;
  }

  async getEscalationMessage(transcript: string): Promise<string> {
    return `I understand you'd like to speak with a human agent. I've created a support ticket and escalated your conversation. 

A member of our team will review your conversation transcript and get back to you shortly. Your ticket has been prioritized and assigned to our support team.

In the meantime, is there anything else I can help you with?`;
  }

  async getTicketStatus(ticketId: string): Promise<Ticket | null> {
    return this.ticketRepository.findOne({ where: { id: ticketId } });
  }
}
