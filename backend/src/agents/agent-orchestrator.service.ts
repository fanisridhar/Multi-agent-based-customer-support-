import { Injectable } from '@nestjs/common';
import { FaqAgent } from './faq-agent.service';
import { TroubleshootingAgent } from './troubleshooting-agent.service';
import { EscalationAgent } from './escalation-agent.service';
import { IntentDetectionService, AgentType } from './intent-detection.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../database/entities/conversation.entity';
import { Message, MessageRole } from '../database/entities/message.entity';

@Injectable()
export class AgentOrchestrator {
  constructor(
    private faqAgent: FaqAgent,
    private troubleshootingAgent: TroubleshootingAgent,
    private escalationAgent: EscalationAgent,
    private intentDetection: IntentDetectionService,
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async processMessage(
    conversationId: string,
    userId: string,
    userMessage: string,
  ): Promise<{
    response: string;
    agent: string;
    metadata?: any;
    shouldEscalate?: boolean;
  }> {
    // Get or create conversation
    let conversation = await this.conversationRepository.findOne({
      where: { id: conversationId },
      relations: ['messages'],
    });

    if (!conversation) {
      conversation = this.conversationRepository.create({
        id: conversationId,
        userId,
        currentAgent: AgentType.FAQ,
        status: 'active' as any,
      });
      await this.conversationRepository.save(conversation);
    }

    // Save user message
    const userMsg = this.messageRepository.create({
      conversationId,
      role: MessageRole.USER,
      content: userMessage,
    });
    await this.messageRepository.save(userMsg);

    // Get conversation history
    const history = conversation.messages || [];
    const conversationHistory = history.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Detect intent
    const intentResult = await this.intentDetection.detectIntent(userMessage);

    // Check if user explicitly wants escalation
    const wantsEscalation =
      intentResult.agent === AgentType.ESCALATION ||
      userMessage.toLowerCase().includes('human') ||
      userMessage.toLowerCase().includes('agent') ||
      userMessage.toLowerCase().includes('speak to');

    if (wantsEscalation) {
      // Generate transcript
      const transcript = this.generateTranscript([...conversationHistory, { role: 'user', content: userMessage }]);

      // Create ticket
      const ticket = await this.escalationAgent.createTicket(
        conversationId,
        userId,
        `Support Request - ${intentResult.intent}`,
        userMessage,
        transcript,
      );

      const escalationMessage = await this.escalationAgent.getEscalationMessage(transcript);

      // Save assistant response
      const assistantMsg = this.messageRepository.create({
        conversationId,
        role: MessageRole.ASSISTANT,
        content: escalationMessage,
        agent: 'escalation',
        metadata: { ticketId: ticket.id },
      });
      await this.messageRepository.save(assistantMsg);

      return {
        response: escalationMessage,
        agent: 'escalation',
        metadata: { ticketId: ticket.id, priority: ticket.priority },
        shouldEscalate: true,
      };
    }

    // Route to appropriate agent based on intent or current agent
    let agentResponse: any;
    let selectedAgent = conversation.currentAgent || intentResult.agent;

    // Check if troubleshooting agent suggests escalation
    if (selectedAgent === AgentType.TROUBLESHOOTING || intentResult.agent === AgentType.TROUBLESHOOTING) {
      agentResponse = await this.troubleshootingAgent.troubleshoot(userMessage, conversationHistory);
      
      if (agentResponse.shouldEscalate) {
        selectedAgent = AgentType.ESCALATION;
        const transcript = this.generateTranscript([...conversationHistory, { role: 'user', content: userMessage }]);
        const ticket = await this.escalationAgent.createTicket(
          conversationId,
          userId,
          `Technical Issue - ${intentResult.intent}`,
          userMessage,
          transcript,
        );
        agentResponse = {
          solution: await this.escalationAgent.getEscalationMessage(transcript),
          steps: [],
          sources: [],
          confidence: 0,
          shouldEscalate: true,
          ticketId: ticket.id,
        };
      } else {
        selectedAgent = AgentType.TROUBLESHOOTING;
      }
    } else if (selectedAgent === AgentType.FAQ || intentResult.agent === AgentType.FAQ) {
      agentResponse = await this.faqAgent.answerQuestion(userMessage, conversationHistory);
      selectedAgent = AgentType.FAQ;
    } else {
      // Default to FAQ
      agentResponse = await this.faqAgent.answerQuestion(userMessage, conversationHistory);
      selectedAgent = AgentType.FAQ;
    }

    // Update conversation with current agent
    await this.conversationRepository.update(conversationId, {
      currentAgent: selectedAgent,
      intent: intentResult.intent,
    });

    // Save assistant response
    const assistantMsg = this.messageRepository.create({
      conversationId,
      role: MessageRole.ASSISTANT,
      content: agentResponse.answer || agentResponse.solution,
      agent: selectedAgent,
      metadata: {
        confidence: agentResponse.confidence,
        sources: agentResponse.sources,
        steps: agentResponse.steps,
        ticketId: agentResponse.ticketId,
      },
    });
    await this.messageRepository.save(assistantMsg);

    return {
      response: agentResponse.answer || agentResponse.solution,
      agent: selectedAgent,
      metadata: {
        confidence: agentResponse.confidence,
        sources: agentResponse.sources,
        steps: agentResponse.steps,
        ticketId: agentResponse.ticketId,
      },
      shouldEscalate: agentResponse.shouldEscalate || false,
    };
  }

  private generateTranscript(messages: Array<{ role: string; content: string }>): string {
    return messages
      .map((msg) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');
  }
}
