import { IsString, IsOptional, IsUUID } from 'class-validator';

export class SendMessageDto {
  @IsString()
  userId: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsUUID()
  conversationId?: string;
}


