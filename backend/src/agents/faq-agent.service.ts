import { Injectable } from '@nestjs/common';
import { PineconeService } from '../pinecone/pinecone.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KnowledgeBaseItem } from '../database/entities/knowledge-base-item.entity';

@Injectable()
export class FaqAgent {
  private openai: OpenAI;

  constructor(
    private pineconeService: PineconeService,
    private configService: ConfigService,
    @InjectRepository(KnowledgeBaseItem)
    private kbRepository: Repository<KnowledgeBaseItem>,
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

  async answerQuestion(question: string, conversationHistory: any[] = []): Promise<{
    answer: string;
    sources: string[];
    confidence: number;
  }> {
    try {
      // Generate embedding for the question
      const questionEmbedding = await this.generateEmbedding(question);

      // Search Pinecone for relevant knowledge base items
      const searchResults = await this.pineconeService.query(questionEmbedding, 5, {
        agentType: { $eq: 'faq' },
      });

      // Get full knowledge base items from database
      const kbIds = searchResults.map((result) => result.id);
      const kbItems = await this.kbRepository.find({
        where: kbIds.map((id) => ({ pineconeId: id })),
      });

      // Build context from knowledge base
      const context = kbItems
        .map((item) => `Title: ${item.title}\nContent: ${item.content}`)
        .join('\n\n');

      // Generate answer using OpenAI
      if (this.openai) {
        const messages: any[] = [
          {
            role: 'system',
            content: `You are a helpful FAQ assistant. Answer questions based on the provided knowledge base. 
If the answer is not in the knowledge base, say so politely and offer to help in other ways.
Be concise, friendly, and professional.`,
          },
        ];

        // Add conversation history (last 5 messages)
        const recentHistory = conversationHistory.slice(-5);
        recentHistory.forEach((msg) => {
          messages.push({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content,
          });
        });

        messages.push({
          role: 'user',
          content: `Knowledge Base:\n${context}\n\nQuestion: ${question}`,
        });

        const response = await this.openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages,
          temperature: 0.7,
        });

        const answer = response.choices[0].message.content;
        const confidence = searchResults.length > 0 ? searchResults[0].score : 0.5;

        return {
          answer,
          sources: kbItems.map((item) => item.title),
          confidence: confidence,
        };
      }

      // Fallback if OpenAI not available
      if (kbItems.length > 0) {
        return {
          answer: kbItems[0].content,
          sources: kbItems.map((item) => item.title),
          confidence: searchResults[0]?.score || 0.5,
        };
      }

      return {
        answer: "I'm sorry, I don't have information about that in my knowledge base. Would you like me to connect you with a specialist?",
        sources: [],
        confidence: 0.0,
      };
    } catch (error) {
      console.error('FAQ Agent error:', error);
      return {
        answer: "I apologize, but I'm having trouble processing your question right now. Please try again or ask to speak with a human agent.",
        sources: [],
        confidence: 0.0,
      };
    }
  }
}


