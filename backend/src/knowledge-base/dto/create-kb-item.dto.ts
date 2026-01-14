import { IsString, IsOptional } from 'class-validator';

export class CreateKnowledgeBaseItemDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  agentType?: string; // 'faq', 'troubleshooting', etc.

  @IsOptional()
  metadata?: Record<string, any>;
}


