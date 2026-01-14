import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KnowledgeBaseItem } from '../database/entities/knowledge-base-item.entity';
import { PineconeService } from '../pinecone/pinecone.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { randomUUID } from 'crypto';

@Injectable()
export class KnowledgeBaseService {
  private openai: OpenAI;

  constructor(
    @InjectRepository(KnowledgeBaseItem)
    private kbRepository: Repository<KnowledgeBaseItem>,
    private pineconeService: PineconeService,
    private configService: ConfigService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (!this.openai) {
      throw new Error('OpenAI API key not configured');
    }

    const response = await this.openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });

    return response.data[0].embedding;
  }

  async ingestKnowledgeBaseItem(
    title: string,
    content: string,
    category?: string,
    agentType?: string,
    metadata?: Record<string, any>,
  ): Promise<KnowledgeBaseItem> {
    try {
      // Generate embedding
      const embedding = await this.generateEmbedding(`${title}\n\n${content}`);

      // Create Pinecone ID
      const pineconeId = randomUUID();

      // Upsert to Pinecone
      await this.pineconeService.upsert([
        {
          id: pineconeId,
          values: embedding,
          metadata: {
            title,
            content,
            category: category || '',
            agentType: agentType || 'faq',
            ...metadata,
          },
        },
      ]);

      // Save to database
      const kbItem = this.kbRepository.create({
        title,
        content,
        category,
        agentType: agentType || 'faq',
        pineconeId,
        metadata,
      });

      return await this.kbRepository.save(kbItem);
    } catch (error) {
      console.error('Error ingesting knowledge base item:', error);
      throw error;
    }
  }

  async bulkIngest(items: Array<{
    title: string;
    content: string;
    category?: string;
    agentType?: string;
    metadata?: Record<string, any>;
  }>): Promise<KnowledgeBaseItem[]> {
    const results: KnowledgeBaseItem[] = [];

    for (const item of items) {
      try {
        const kbItem = await this.ingestKnowledgeBaseItem(
          item.title,
          item.content,
          item.category,
          item.agentType,
          item.metadata,
        );
        results.push(kbItem);
      } catch (error) {
        console.error(`Error ingesting item "${item.title}":`, error);
      }
    }

    return results;
  }

  async getAllItems(): Promise<KnowledgeBaseItem[]> {
    return this.kbRepository.find({ order: { createdAt: 'DESC' } });
  }

  async getItem(id: string): Promise<KnowledgeBaseItem | null> {
    return this.kbRepository.findOne({ where: { id } });
  }

  async deleteItem(id: string): Promise<void> {
    const item = await this.kbRepository.findOne({ where: { id } });
    if (item && item.pineconeId) {
      await this.pineconeService.delete([item.pineconeId]);
    }
    await this.kbRepository.delete(id);
  }
}
