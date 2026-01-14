import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeService } from './pinecone.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'PINECONE_CLIENT',
      useFactory: (configService: ConfigService) => {
        const apiKey = configService.get<string>('PINECONE_API_KEY');
        if (!apiKey) {
          console.warn('⚠️  PINECONE_API_KEY not set. Pinecone features will be disabled.');
          return null;
        }
        return new Pinecone({
          apiKey: apiKey,
        });
      },
      inject: [ConfigService],
    },
    PineconeService,
  ],
  exports: ['PINECONE_CLIENT', PineconeService],
})
export class PineconeModule {}


