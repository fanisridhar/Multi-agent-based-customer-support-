import { Module } from '@nestjs/common';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { DatabaseModule } from '../database/database.module';
import { PineconeModule } from '../pinecone/pinecone.module';

@Module({
  imports: [DatabaseModule, PineconeModule],
  controllers: [KnowledgeBaseController],
  providers: [KnowledgeBaseService],
  exports: [KnowledgeBaseService],
})
export class KnowledgeBaseModule {}
