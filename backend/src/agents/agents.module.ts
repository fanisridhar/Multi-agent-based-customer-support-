import { Module } from '@nestjs/common';
import { FaqAgent } from './faq-agent.service';
import { TroubleshootingAgent } from './troubleshooting-agent.service';
import { EscalationAgent } from './escalation-agent.service';
import { AgentOrchestrator } from './agent-orchestrator.service';
import { IntentDetectionService } from './intent-detection.service';
import { PineconeModule } from '../pinecone/pinecone.module';
import { DatabaseModule } from '../database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KnowledgeBaseItem } from '../database/entities/knowledge-base-item.entity';
import { Conversation } from '../database/entities/conversation.entity';
import { Message } from '../database/entities/message.entity';
import { Ticket } from '../database/entities/ticket.entity';

@Module({
  imports: [
    PineconeModule,
    DatabaseModule,
    TypeOrmModule.forFeature([KnowledgeBaseItem, Conversation, Message, Ticket]),
  ],
  providers: [
    FaqAgent,
    TroubleshootingAgent,
    EscalationAgent,
    AgentOrchestrator,
    IntentDetectionService,
  ],
  exports: [
    FaqAgent,
    TroubleshootingAgent,
    EscalationAgent,
    AgentOrchestrator,
    IntentDetectionService,
  ],
})
export class AgentsModule {}


