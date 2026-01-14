# Deployment Guide

## Docker Deployment

### Prerequisites
- Docker and Docker Compose installed
- Environment variables configured

### 1. Build and Run with Docker Compose

```bash
docker-compose up -d
```

This will start:
- PostgreSQL database
- Redis cache
- Backend API
- Frontend (production build)

### 2. Environment Variables

Create `.env` files for backend and frontend, or use Docker secrets.

### 3. Database Migrations

```bash
# Run migrations
docker-compose exec backend npm run migration:run
```

## Cloud Deployment Options

### Option 1: Vercel (Frontend) + Railway/Render (Backend)

#### Frontend (Vercel)
1. Connect GitHub repository
2. Set build command: `cd frontend && npm run build`
3. Set output directory: `frontend/dist`
4. Add environment variable: `VITE_API_URL=https://your-backend-url.com`

#### Backend (Railway/Render)
1. Connect GitHub repository
2. Set root directory: `backend`
3. Set build command: `npm install && npm run build`
4. Set start command: `npm run start:prod`
5. Add environment variables from `.env.example`
6. Add PostgreSQL and Redis services

### Option 2: AWS/GCP/Azure

#### Backend
- Deploy to EC2/Compute Engine/Virtual Machine
- Use managed PostgreSQL (RDS/Cloud SQL/Azure Database)
- Use managed Redis (ElastiCache/Memorystore/Azure Cache)
- Set up load balancer for scaling

#### Frontend
- Deploy to S3 + CloudFront (AWS)
- Deploy to Cloud Storage + CDN (GCP)
- Deploy to Blob Storage + CDN (Azure)

### Option 3: Kubernetes

See `k8s/` directory for Kubernetes manifests (create if needed).

## Environment Variables for Production

### Backend
```env
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-frontend-url.com

DB_HOST=your-db-host
DB_PORT=5432
DB_USERNAME=your-db-user
DB_PASSWORD=your-db-password
DB_DATABASE=customer_support

REDIS_HOST=your-redis-host
REDIS_PORT=6379

PINECONE_API_KEY=your-key
PINECONE_ENVIRONMENT=your-env
PINECONE_INDEX_NAME=customer-support-kb

OPENAI_API_KEY=your-key
```

### Frontend
```env
VITE_API_URL=https://your-backend-url.com
```

## Scaling Considerations

1. **Backend**: Use PM2 or similar for process management
2. **Database**: Enable connection pooling
3. **Redis**: Use Redis Cluster for high availability
4. **WebSocket**: Use Redis adapter for Socket.IO scaling
5. **Load Balancing**: Use sticky sessions for WebSocket connections

## Monitoring

- Set up health check endpoints: `GET /health`
- Monitor database connections
- Monitor Redis memory usage
- Set up error tracking (Sentry, etc.)
- Monitor API response times

## Security

- Use HTTPS in production
- Set up CORS properly
- Use environment variables for secrets
- Enable database SSL
- Set up rate limiting
- Use authentication for admin endpoints

