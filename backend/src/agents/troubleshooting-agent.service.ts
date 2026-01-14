import { Injectable } from '@nestjs/common';
import { PineconeService } from '../pinecone/pinecone.service';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KnowledgeBaseItem } from '../database/entities/knowledge-base-item.entity';

@Injectable()
export class TroubleshootingAgent {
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

  async troubleshoot(issue: string, conversationHistory: any[] = []): Promise<{
    solution: string;
    steps: string[];
    sources: string[];
    confidence: number;
    shouldEscalate: boolean;
  }> {
    try {
      // Generate embedding for the issue
      const issueEmbedding = await this.generateEmbedding(issue);

      // Search Pinecone for relevant troubleshooting guides
      const searchResults = await this.pineconeService.query(issueEmbedding, 5, {
        agentType: { $eq: 'troubleshooting' },
      });

      // Get full knowledge base items
      const kbIds = searchResults.map((result) => result.id);
      const kbItems = await this.kbRepository.find({
        where: kbIds.map((id) => ({ pineconeId: id })),
      });

      // Build context
      const context = kbItems
        .map((item) => `Title: ${item.title}\nContent: ${item.content}`)
        .join('\n\n');

      if (this.openai) {
        const messages: any[] = [
          {
            role: 'system',
            content: `You are a technical troubleshooting specialist. Help users solve technical issues step by step.
Use the knowledge base to provide solutions. If the issue is complex or not in the knowledge base, 
recommend escalation to a human technician. Always be clear and methodical.`,
          },
        ];

        // Add conversation history
        const recentHistory = conversationHistory.slice(-5);
        recentHistory.forEach((msg) => {
          messages.push({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content,
          });
        });

        messages.push({
          role: 'user',
          content: `Troubleshooting Knowledge Base:\n${context}\n\nUser Issue: ${issue}`,
        });

        const response = await this.openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages,
          temperature: 0.7,
        });

        const solution = response.choices[0].message.content;
        
        // Extract steps if possible
        const steps = this.extractSteps(solution);
        const shouldEscalate = this.shouldEscalateToHuman(solution, searchResults.length === 0);

        return {
          solution,
          steps,
          sources: kbItems.map((item) => item.title),
          confidence: searchResults.length > 0 ? searchResults[0].score : 0.3,
          shouldEscalate,
        };
      }

      // Fallback
      if (kbItems.length > 0) {
        return {
          solution: kbItems[0].content,
          steps: [],
          sources: kbItems.map((item) => item.title),
          confidence: searchResults[0]?.score || 0.5,
          shouldEscalate: false,
        };
      }

      return {
        solution: "I couldn't find a specific solution for this issue in my knowledge base. Let me connect you with a technical specialist who can help.",
        steps: [],
        sources: [],
        confidence: 0.0,
        shouldEscalate: true,
      };
    } catch (error) {
      console.error('Troubleshooting Agent error:', error);
      return {
        solution: "I'm experiencing technical difficulties. Please let me escalate this to a human technician.",
        steps: [],
        sources: [],
        confidence: 0.0,
        shouldEscalate: true,
      };
    }
  }

  private extractSteps(solution: string): string[] {
    // Simple regex to extract numbered or bulleted steps
    const stepPattern = /(?:^|\n)(?:\d+\.|\-|\*)\s*(.+?)(?=\n(?:\d+\.|\-|\*)|$)/g;
    const steps: string[] = [];
    let match;

    while ((match = stepPattern.exec(solution)) !== null) {
      steps.push(match[1].trim());
    }

    return steps.length > 0 ? steps : [];
  }

  private shouldEscalateToHuman(solution: string, noResults: boolean): boolean {
    if (noResults) return true;

    const escalationKeywords = [
      'escalate',
      'contact support',
      'speak with',
      'human agent',
      'technical specialist',
      "can't resolve",
      'unable to fix',
    ];

    const lowerSolution = solution.toLowerCase();
    return escalationKeywords.some((keyword) => lowerSolution.includes(keyword));
  }
}


