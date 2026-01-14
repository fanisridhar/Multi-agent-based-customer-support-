import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pinecone } from '@pinecone-database/pinecone';

@Injectable()
export class PineconeService implements OnModuleInit {
  private index: any;
  private indexName: string;

  constructor(
    @Inject('PINECONE_CLIENT') private readonly pinecone: Pinecone | null,
    private configService: ConfigService,
  ) {
    this.indexName = this.configService.get<string>('PINECONE_INDEX_NAME', 'customer-support-kb');
  }

  async onModuleInit() {
    if (!this.pinecone) {
      console.warn('⚠️  Pinecone client not available');
      return;
    }

    try {
      // Check if index exists, create if not
      const indexes = await this.pinecone.listIndexes();
      const indexExists = indexes.indexes?.some((idx) => idx.name === this.indexName);

      if (!indexExists) {
        console.log(`📦 Creating Pinecone index: ${this.indexName}`);
        await this.pinecone.createIndex({
          name: this.indexName,
          dimension: 1536, // OpenAI ada-002 embedding dimension
          metric: 'cosine',
        });
        // Wait for index to be ready
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }

      this.index = this.pinecone.index(this.indexName);
      console.log(`✅ Pinecone connected: ${this.indexName}`);
    } catch (error) {
      console.error('❌ Pinecone initialization error:', error);
    }
  }

  async upsert(vectors: Array<{ id: string; values: number[]; metadata?: any }>) {
    if (!this.index) {
      throw new Error('Pinecone index not initialized');
    }
    await this.index.upsert(vectors);
  }

  async query(
    vector: number[],
    topK: number = 5,
    filter?: any,
  ): Promise<Array<{ id: string; score: number; metadata?: any }>> {
    if (!this.index) {
      return [];
    }
    const queryResponse = await this.index.query({
      vector,
      topK,
      includeMetadata: true,
      filter,
    });
    return queryResponse.matches || [];
  }

  async delete(ids: string[]) {
    if (!this.index) {
      return;
    }
    await this.index.deleteMany(ids);
  }
}


