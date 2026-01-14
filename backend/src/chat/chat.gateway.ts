import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('ChatGateway');

  constructor(private chatService: ChatService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string },
  ) {
    client.join(data.conversationId);
    this.logger.log(`Client ${client.id} joined conversation ${data.conversationId}`);
  }

  @SubscribeMessage('send_message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; userId: string; message: string },
  ) {
    try {
      // Emit user message immediately
      this.server.to(data.conversationId).emit('message', {
        role: 'user',
        content: data.message,
        timestamp: new Date().toISOString(),
      });

      // Process message and get response
      const response = await this.chatService.processMessage(
        data.conversationId,
        data.userId,
        data.message,
      );

      // Emit assistant response
      this.server.to(data.conversationId).emit('message', {
        role: 'assistant',
        content: response.response,
        agent: response.agent,
        metadata: response.metadata,
        timestamp: new Date().toISOString(),
      });

      // If escalated, emit escalation event
      if (response.shouldEscalate) {
        this.server.to(data.conversationId).emit('escalated', {
          ticketId: response.metadata?.ticketId,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      this.logger.error('Error processing message:', error);
      this.server.to(data.conversationId).emit('error', {
        message: 'An error occurred while processing your message.',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
