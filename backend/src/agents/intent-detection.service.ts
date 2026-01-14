import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export enum AgentType {
  FAQ = 'faq',
  TROUBLESHOOTING = 'troubleshooting',
  ESCALATION = 'escalation',
}

@Injectable()
export class IntentDetectionService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async detectIntent(userMessage: string): Promise<{
    agent: AgentType;
    confidence: number;
    intent: string;
  }> {
    // Simple keyword-based intent detection (fallback if OpenAI not available)
    const lowerMessage = userMessage.toLowerCase();

    // Troubleshooting keywords
    const troubleshootingKeywords = [
      'error',
      'bug',
      'broken',
      'not working',
      'issue',
      'problem',
      'fix',
      'crash',
      'slow',
      'failed',
    ];

    // Escalation keywords
    const escalationKeywords = [
      'speak to human',
      'talk to agent',
      'customer service',
      'complaint',
      'refund',
      'cancel',
      'billing issue',
      'account problem',
    ];

    // FAQ keywords
    const faqKeywords = [
      'what is',
      'how to',
      'how do',
      'what are',
      'explain',
      'tell me about',
      'information',
      'help with',
    ];

    const hasTroubleshooting = troubleshootingKeywords.some((keyword) =>
      lowerMessage.includes(keyword),
    );
    const hasEscalation = escalationKeywords.some((keyword) =>
      lowerMessage.includes(keyword),
    );
    const hasFaq = faqKeywords.some((keyword) => lowerMessage.includes(keyword));

    // Use OpenAI for better intent detection if available
    if (this.openai) {
      try {
        const response = await this.openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are an intent classifier for customer support. Classify the user's message into one of these categories:
- "faq": General questions, how-to questions, information requests
- "troubleshooting": Technical issues, bugs, errors, problems that need fixing
- "escalation": Requests to speak with a human, complaints, billing issues, account problems

Respond with JSON: {"agent": "faq|troubleshooting|escalation", "confidence": 0.0-1.0, "intent": "brief description"}`,
            },
            {
              role: 'user',
              content: userMessage,
            },
          ],
          temperature: 0.3,
          response_format: { type: 'json_object' },
        });

        const result = JSON.parse(response.choices[0].message.content);
        return {
          agent: result.agent as AgentType,
          confidence: result.confidence || 0.8,
          intent: result.intent || 'general inquiry',
        };
      } catch (error) {
        console.error('OpenAI intent detection error:', error);
      }
    }

    // Fallback to keyword-based detection
    if (hasEscalation) {
      return {
        agent: AgentType.ESCALATION,
        confidence: 0.7,
        intent: 'human assistance request',
      };
    }

    if (hasTroubleshooting) {
      return {
        agent: AgentType.TROUBLESHOOTING,
        confidence: 0.7,
        intent: 'technical issue',
      };
    }

    if (hasFaq) {
      return {
        agent: AgentType.FAQ,
        confidence: 0.7,
        intent: 'information request',
      };
    }

    // Default to FAQ
    return {
      agent: AgentType.FAQ,
      confidence: 0.5,
      intent: 'general inquiry',
    };
  }
}


