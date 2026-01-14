import { Controller, Post, Get, Delete, Body, Param } from '@nestjs/common';
import { KnowledgeBaseService } from './knowledge-base.service';

@Controller('knowledge-base')
export class KnowledgeBaseController {
  constructor(private kbService: KnowledgeBaseService) {}

  @Post('ingest')
  async ingestItem(
    @Body()
    body: {
      title: string;
      content: string;
      category?: string;
      agentType?: string;
      metadata?: Record<string, any>;
    },
  ) {
    return this.kbService.ingestKnowledgeBaseItem(
      body.title,
      body.content,
      body.category,
      body.agentType,
      body.metadata,
    );
  }

  @Post('bulk-ingest')
  async bulkIngest(
    @Body()
    body: {
      items: Array<{
        title: string;
        content: string;
        category?: string;
        agentType?: string;
        metadata?: Record<string, any>;
      }>;
    },
  ) {
    return this.kbService.bulkIngest(body.items);
  }

  @Get()
  async getAllItems() {
    return this.kbService.getAllItems();
  }

  @Get(':id')
  async getItem(@Param('id') id: string) {
    return this.kbService.getItem(id);
  }

  @Delete(':id')
  async deleteItem(@Param('id') id: string) {
    await this.kbService.deleteItem(id);
    return { message: 'Item deleted successfully' };
  }
}
