import { Injectable } from '@nestjs/common';
import { AgentOrchestrator } from '../agents/agent-orchestrator.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../database/entities/conversation.entity';
import { Message } from '../database/entities/message.entity';

@Injectable()
export class ChatService {
  constructor(
    private agentOrchestrator: AgentOrchestrator,
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async processMessage(
    conversationId: string,
    userId: string,
    message: string,
  ): Promise<{
    response: string;
    agent: string;
    metadata?: any;
    shouldEscalate?: boolean;
  }> {
    return this.agentOrchestrator.processMessage(conversationId, userId, message);
  }

  async getConversation(conversationId: string) {
    return this.conversationRepository.findOne({
      where: { id: conversationId },
      relations: ['messages'],
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async getConversations(userId: string) {
    return this.conversationRepository.find({
      where: { userId },
      relations: ['messages'],
      order: { updatedAt: 'DESC' },
    });
  }

  async createConversation(userId: string): Promise<Conversation> {
    const conversation = this.conversationRepository.create({
      userId,
      currentAgent: 'faq',
      status: 'active' as any,
    });
    return this.conversationRepository.save(conversation);
  }
}
