# Quick Start Guide

Get the Multi-Agent Customer Support system running locally in 5 minutes!

## Prerequisites Check

Make sure you have:
- ✅ Node.js 18+ installed (`node --version`)
- ✅ PostgreSQL installed and running
- ✅ Redis installed and running
- ✅ OpenAI API key
- ✅ Pinecone API key (optional for MVP, but recommended)

## Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..
```

## Step 2: Set Up Database

```bash
# Create database (PostgreSQL)
createdb customer_support

# Or using psql:
psql -U postgres -c "CREATE DATABASE customer_support;"
```

## Step 3: Configure Environment

### Backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and add your API keys:

```env
OPENAI_API_KEY=sk-your-key-here
PINECONE_API_KEY=your-pinecone-key-here
```

### Frontend

```bash
cd frontend
cp .env.example .env
```

The frontend `.env` should already have the correct API URL.

## Step 4: Start Services

### Terminal 1: Start Backend

```bash
cd backend
npm run start:dev
```

Wait for: `🚀 Backend server running on http://localhost:3000`

### Terminal 2: Start Frontend

```bash
cd frontend
npm run dev
```

Wait for: `Local: http://localhost:5173`

## Step 5: Seed Knowledge Base (Optional)

In a new terminal:

```bash
# Install axios if not already installed
cd backend && npm install axios

# Run seed script
node ../scripts/seed-knowledge-base.js
```

## Step 6: Test It!

1. Open `http://localhost:5173` in your browser
2. Try these example messages:
   - "What is your refund policy?" (FAQ)
   - "I can't log in to my account" (Troubleshooting)
   - "I need to speak with a human agent" (Escalation)

## Troubleshooting

### Backend won't start
- Check PostgreSQL is running: `pg_isready`
- Check Redis is running: `redis-cli ping`
- Verify `.env` file exists and has correct values

### Frontend won't connect
- Check backend is running on port 3000
- Verify `VITE_API_URL` in frontend `.env` matches backend URL
- Check browser console for errors

### Knowledge base not working
- Verify OpenAI API key is set
- Check Pinecone API key (if using)
- Run seed script to add sample data

### Database connection errors
- Verify PostgreSQL is running
- Check database name matches `.env`
- Verify username/password in `.env`

## Next Steps

- Add more knowledge base items via API
- Customize agent responses
- Set up production deployment (see DEPLOYMENT.md)

## Need Help?

Check the main [README.md](./README.md) for detailed documentation.

