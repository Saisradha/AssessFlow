# Deployment Guide

## Hosted AssessFlow

[Student and administrator sign-in](https://assessflow-eight.vercel.app/auth/signin)

The production deployment uses Vercel Hobby and a separate Supabase PostgreSQL project in Mumbai. The production environment holds the database connection and session secret. The question bank contains 60 questions. The campus placement assessment starts in draft with 10 questions per paper.

1. In **Candidates**, import an Excel workbook with `rollNumber` and `name` in the first row. The import downloads credentials for the accounts it creates.
2. In **Assessments**, open the draft, grant candidate access and select **Go Live**. For ten students and a paper of ten questions, select at least 50 questions. The allocation cap applies to consecutive groups of ten starts.
3. After **End Exam**, select **View results**. **Publish Results** releases scores to students. Admins can review webcam flag photos from the monitor and result details.

Set `COMPILER_SNAPSHOT_ID` to the Mumbai Vercel Sandbox snapshot containing GCC, G++, Java, Mono, Node.js and Python. Each run creates an isolated VM with network access disabled, compiles the solution once, runs test inputs and stops the VM. Without a configured snapshot, the development runner uses Wandbox. Vercel Hobby enforces usage limits. [Vercel pricing](https://vercel.com/pricing)

## Architecture Overview

AssessFlow supports two primary deployment configurations:

1. **LAN Deployment**: Zero-cost deployment on college infrastructure
2. **Cloud Deployment**: Optional free-tier hosting with limitations

Both configurations share the same application codebase but differ in infrastructure setup.

## Prerequisites

### LAN Deployment
- Server/computer with at least 8GB RAM, 4 CPU cores
- Docker Engine (recommended) or Node.js runtime
- PostgreSQL 14+ installed
- LAN network access for clients
- Static IP or local DNS resolution

### Cloud Deployment
- Node.js compatible hosting
- PostgreSQL database (free tier compatible)
- Static asset hosting (free CDN)
- Environment variable support

## LAN Deployment (Recommended)

### Option A: Docker Compose (Recommended)

#### 1. Create docker-compose.yml

```yaml
version: '3.9'

services:
  db:
    image: postgres:15-alpine
    container_name: assessflow-db
    environment:
      POSTGRES_DB: assessflow
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: securepassword123
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped

  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: assessflow-app
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:securepassword123@db:5432/assessflow
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=http://localhost:3000
    ports:
      - "3000:3000"
    depends_on:
      - db
    restart: unless-stopped

  judge0:
    image: serverless judge0:latest
    container_name: assessflow-judge0
    ports:
      - "2358:2358"
    volumes:
      - judge0_data:/opt/judge0
    environment:
      - JUDGE0_API_SECRET=judge0-secret-key
    restart: unless-stopped

volumes:
  postgres_data:
  judge0_data:
```

#### 2. Create .env file

```bash
NEXTAUTH_SECRET=your-nextauth-secret-here-change-me
JUDGE0_API_KEY=judge0-secret-key
```

#### 3. Create Dockerfile

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --lockfile-only

COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./package*.json
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server.js ./server.js

USER nodejs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
```

#### 4. Deploy

```bash
# Clone repository
git clone <repo-url>
cd assessflow

# Create .env file
cp prisma/.env .env
# Edit .env with your values

# Build and start
docker-compose build
docker-compose up -d

# Apply migrations
docker-compose exec app npx prisma migrate deploy

# Seed data (optional)
docker-compose exec app npm run db:seed

# Check status
docker-compose ps
```

### Option B: Manual Deployment

#### 1. Set Up PostgreSQL

```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Configure
sudo -u postgres psql -c "CREATE DATABASE assessflow;"
sudo -u postgres psql -c "CREATE USER assessflow_user WITH PASSWORD 'password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE assessflow TO assessflow_user;"
```

#### 2. Build Application

```bash
# Install dependencies
npm install

# Build
npm run build

# Set environment variables
export DATABASE_URL="postgresql://assessflow_user:password@localhost:5432/assessflow"
export NEXTAUTH_SECRET="your-secret-key"
export NEXTAUTH_URL="http://your-server-ip:3000"
```

#### 3. Run Application

```bash
# Start production server
npm start

# Or use PM2 for process management
npm install -g pm2
pm2 start npm --name "assessflow" -- start
pm2 startup
pm2 save
```

#### 4. Set Up Judge0 (Optional for Coding)

```bash
# Run Judge0 in Docker
docker run -d \
  --name judge0 \
  -p 2358:2358 \
  -e JUDGE0_API_SECRET=judge0-secret-key \
  serverless/judge0:latest
```

## Cloud Deployment

### Option A: Vercel + Supabase

#### 1. Vercel Deployment

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# DATABASE_URL
# NEXTAUTH_SECRET
# NEXTAUTH_URL
```

#### 2. Supabase Setup

1. Create project at supabase.com
2. Note connection string from Settings → Database
3. Enable Row Level Security
4. Configure auth settings

### Limitations for Cloud Deployment

| Resource | Supabase Free | Vercel Free |
|----------|---------------|-------------|
| Database Size | 500MB | N/A |
| Database Connections | 10 | N/A |
| API Requests | 500/hr | 100k/month |
| Bandwidth | 5GB | 100GB |
| Serverless | N/A | 100k executions |

### Cost Analysis

**Monthly Costs (INR):**
- Supabase Pro: ₹0 (free tier)
- Vercel Pro: ₹0 (free tier)
- Judge0: Self-hosted (₹0)
- **Total: ₹0 - ₹500** (domain optional)

### Cloud Limitations

1. **Institutional Use**: Supabase free tier may not allow commercial/institutional use
2. **Database Limits**: 500MB may be insufficient for large question banks
3. **Rate Limits**: High concurrent exam loads may exceed limits
4. **Execution Workers**: Cannot self-host Judge0 on Vercel

**Recommendation**: Use LAN deployment for actual exam day.

## Environment Configuration

### Required Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| DATABASE_URL | PostgreSQL connection string | Yes |
| NEXTAUTH_SECRET | Secret for JWT signing | Yes |
| NEXTAUTH_URL | Base URL for callbacks | Yes |
| JUDGE0_API_URL | Judge0 API endpoint | For coding |
| JUDGE0_API_KEY | Judge0 API key | For coding |

### Example .env.example

```bash
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/assessflow?schema=public"

# Authentication
NEXTAUTH_SECRET="your-secret-key-at-least-32-characters"
NEXTAUTH_URL="http://localhost:3000"

# Sessions
SESSION_SECRET="another-secret-for-sessions"

# Judge0 (if using self-hosted)
JUDGE0_API_URL="http://localhost:2358"
JUDGE0_API_KEY="judge0-secret-key"

# Rate limiting (optional)
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

## Firewall Configuration (LAN)

### Required Ports

| Port | Service | Direction |
|------|---------|-----------|
| 80 | HTTP (optional) | Inbound |
| 443 | HTTPS (recommended) | Inbound |
| 3000 | Next.js App | Inbound |
| 5432 | PostgreSQL | Outbound (localhost only) |
| 2358 | Judge0 | Inbound (internal) |

### UFW Commands (Ubuntu)

```bash
# Allow application access
sudo ufw allow 3000/tcp

# Allow SSH (for remote management)
sudo ufw allow ssh

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

## HTTPS Configuration

### Option A: Caddy (Automatic HTTPS)

```dockerfile
# caddy/Dockerfile
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
```

```caddyfile
# caddy/Caddyfile
assessflow.local {
    reverse_proxy localhost:3000
}
```

### Option B: Nginx (Manual SSL)

```nginx
server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/cert.pem;
    ssl_certificate_key /etc/ssl/private/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Database Management

### Backups

```bash
# Daily backup script
pg_dump -h localhost -U postgres -d assessflow > backups/daily_$(date +%Y%m%d).sql

# Compress backup
gzip backups/daily_$(date +%Y%m%d).sql

# Restore backup
gunzip -c backups/daily_20240101.sql.gz | psql -h localhost -U postgres -d assessflow
```

### Migrations

```bash
# Create migration
npx prisma migrate dev --name add_new_feature

# Deploy to production
npx prisma migrate deploy

# Reset database (development only)
npx prisma migrate reset
```

## Health Checks

### Application Health Endpoint

```bash
# Check application
curl http://localhost:3000/api/health

# Expected response
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z",
  "database": "connected",
  "version": "1.0.0"
}
```

### Database Health

```bash
# Check PostgreSQL
pg_isready -h localhost -p 5432
```

### Judge0 Health

```bash
# Check Judge0
curl http://localhost:2358/health
```

## Monitoring

### Health Dashboard

Create a simple health check page at `/admin/health`:

```typescript
// Displays:
// - Application status
// - Database connection
// - Execution queue depth
// - Resource usage
// - Recent errors
```

### Log Analysis

```bash
# Application logs
docker logs assessflow-app

# Database logs
docker logs assessflow-db

# Judge0 logs
docker logs assessflow-judge0
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Verify PostgreSQL is running
   - Check firewall rules

2. **Authentication Not Working**
   - Verify NEXTAUTH_SECRET is set
   - Check cookie settings
   - Clear browser cookies

3. **Coding Questions Not Running**
   - Verify Judge0 container is running
   - Check API key configuration
   - Review resource limits

4. **Slow Performance**
   - Check database indexes
   - Review connection pool
   - Monitor CPU/RAM usage

5. **Candidates Cannot Access Exam**
   - Verify exam is PUBLISHED
   - Check candidate assignments
   - Verify start time

### Recovery Procedures

#### Application Crash
```bash
# Restart application
docker-compose restart app

# Or in manual deployment
pm2 restart assessflow
```

#### Database Failure
```bash
# From last backup
psql -h localhost -U postgres assessflow < backup.sql
```

#### Judge0 Failure
```bash
# Restart Judge0
docker-compose restart judge0

# Check logs
docker logs assessflow-judge0 --tail 100
```

## Performance Tuning

### Database Connection Pool

In Prisma schema:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  pool     = 10  // Adjust based on expected load
}
```

### Application Scaling

For high concurrency:
```yaml
# docker-compose.yml - scaled app
  app:
    # ... existing config ...
    deploy:
      replicas: 3
    environment:
      - NEXT_PUBLIC_APP_URL=http://app:3000
```

### Caching Strategy

- Question content: cached in Redis
- Assessment data: cached for 5 minutes
- Results: cached after calculation

## Migration Guide

### Local to Production

1. Generate migrations:
```bash
npx prisma migrate dev --name init-local
```

2. Create production migration:
```bash
npx prisma migrate dev --name init-local --create-only
```

3. Apply in production:
```bash
npx prisma migrate deploy
```

### Version Upgrades

1. Check migration compatibility
2. Backup database
3. Deploy new version
4. Run migrations
5. Verify functionality

## Maintenance Schedule

### Daily
- [ ] Review error logs
- [ ] Check disk space
- [ ] Verify backups exist

### Weekly
- [ ] Update dependencies
- [ ] Review security advisories
- [ ] Test backup restore

### Monthly
- [ ] Performance review
- [ ] Database maintenance
- [ ] Security audit

## Rollback Procedures

### Application Rollback

```bash
# If using Docker tags
docker-compose down
git checkout <previous-tag>
docker-compose up -d

# If using PM2
pm2 deploy production rollback
```

### Database Rollback

```bash
# From backup
psql -h localhost -U postgres assessflow < backup-before-migration.sql
```

## Documentation Updates

Always update these documents after changes:
- README.md (deploy instructions)
- DEPLOYMENT.md (new procedures)
- EXAM_DAY_RUNBOOK.md (operational changes)
- PRD.md (feature changes)