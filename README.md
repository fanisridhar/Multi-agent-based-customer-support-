# Multi-Agent Customer Support System

A sophisticated customer support system powered by multiple specialized AI agents that collaborate to handle customer tickets efficiently.

## Features

- **Multiple Specialized Agents**:
  - FAQ Bot: Answers general questions using knowledge base
  - Troubleshooting Agent: Handles technical issues step-by-step
  - Escalation Agent: Manages human handoffs with full conversation transcripts

- **Intelligent Routing**: Intent detection automatically routes conversations to the right specialist

- **Real-time Chat**: WebSocket-based live chat interface

- **Knowledge Base**: Pinecone-powered vector search for semantic knowledge retrieval

- **Ticket Management**: Automatic ticket creation on escalation with full conversation history

## Tech Stack

- **Frontend**: React + TypeScript + Tailwind CSS + Vite
- **Backend**: NestJS + TypeScript
- **Database**: PostgreSQL
- **Cache**: Redis
- **Vector DB**: Pinecone
- **AI**: OpenAI (GPT-3.5-turbo, text-embedding-ada-002)
- **Real-time**: Socket.IO

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Redis 6+
- Pinecone account (free tier available)
- OpenAI API key

## Local Setup

### 1. Clone and Install

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb customer_support

# Or using psql:
psql -U postgres
CREATE DATABASE customer_support;
```

### 3. Redis Setup

```bash
# Start Redis (macOS)
brew services start redis

# Or using Docker
docker run -d -p 6379:6379 redis:alpine
```

### 4. Environment Configuration

#### Backend (.env)

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=customer_support

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Pinecone
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_ENVIRONMENT=us-east-1-aws
PINECONE_INDEX_NAME=customer-support-kb

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

#### Frontend (.env)

```bash
cd frontend
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

### 5. Run the Application

#### Option 1: Run Both Together

```bash
# From root directory
npm run dev
```

#### Option 2: Run Separately

```bash
# Terminal 1 - Backend
cd backend
npm run start:dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 6. Ingest Knowledge Base

```bash
# Using the API
curl -X POST http://localhost:3000/knowledge-base/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "title": "How to reset password",
    "content": "To reset your password, go to Settings > Security > Reset Password. Enter your email and follow the instructions sent to your inbox.",
    "agentType": "faq",
    "category": "account"
  }'
```

Or use the bulk ingest endpoint:

```bash
curl -X POST http://localhost:3000/knowledge-base/bulk-ingest \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "title": "Account Setup",
        "content": "To set up your account, visit the registration page and enter your email address...",
        "agentType": "faq"
      },
      {
        "title": "Troubleshooting Login Issues",
        "content": "If you cannot log in, try clearing your browser cache, checking your credentials, and ensuring cookies are enabled...",
        "agentType": "troubleshooting"
      }
    ]
  }'
```

## Usage

1. Open `http://localhost:5173` in your browser
2. Start chatting! The system will automatically:
   - Detect your intent
   - Route to the appropriate specialist agent
   - Provide relevant answers from the knowledge base
   - Escalate to human support when needed

### Example Interactions

- **FAQ**: "What is your refund policy?"
- **Troubleshooting**: "I'm getting an error when trying to log in"
- **Escalation**: "I need to speak with a human agent"

## API Endpoints

### Chat
- `POST /chat/conversations` - Create conversation
- `GET /chat/conversations/:id` - Get conversation
- `POST /chat/conversations/:id/messages` - Send message (REST)
- WebSocket: `send_message` event - Send message (real-time)

### Knowledge Base
- `POST /knowledge-base/ingest` - Add single item
- `POST /knowledge-base/bulk-ingest` - Add multiple items
- `GET /knowledge-base` - List all items
- `GET /knowledge-base/:id` - Get item
- `DELETE /knowledge-base/:id` - Delete item

### Tickets
- `GET /tickets` - List tickets
- `GET /tickets/:id` - Get ticket
- `PATCH /tickets/:id/status` - Update status
- `PATCH /tickets/:id/priority` - Update priority

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment instructions.

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── agents/          # Specialized agents
│   │   ├── chat/            # Chat module & WebSocket
│   │   ├── database/        # Database entities & module
│   │   ├── knowledge-base/  # Knowledge base management
│   │   ├── pinecone/        # Pinecone integration
│   │   ├── redis/           # Redis integration
│   │   └── tickets/         # Ticket management
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   └── App.tsx
│   └── package.json
└── README.md
```

## License

MIT

