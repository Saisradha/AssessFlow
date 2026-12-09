# Database Setup Guide

## Prerequisites

1. **PostgreSQL** must be installed and running
2. **Database**: `assessflow`
3. **User**: `postgres` (or your preferred user)

## Quick Setup (Windows)

### Option 1: Using Command Line

```powershell
# Open Command Prompt as Administrator
"C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres

# Once connected, run:
CREATE DATABASE assessflow;
\q
```

### Option 2: Using pgAdmin (GUI)

1. Open pgAdmin
2. Connect to server
3. Right-click "Databases" → Create → Database
4. Name: `assessflow`
5. Save

## Authentication Configuration

### Method 1: Trust Authentication (Development Only)

Edit `pg_hba.conf` (located in PostgreSQL data directory):
```
# Type  Database  User  Address  Method
local   all       postgres  trust
host    all       postgres  127.0.0.1/32  trust
host    all       postgres  ::1/128  trust
```

Restart PostgreSQL after changes:
```powershell
"C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe" -D "C:\Program Files\PostgreSQL\19\data" restart
```

### Method 2: Password Authentication

Set password for postgres user:
```powershell
"C:\Program Files\PostgreSQL\19\bin\psql.exe" -U postgres -c "ALTER USER postgres WITH PASSWORD 'secure_password';"
```

Update `.env`:
```
DATABASE_URL="postgresql://postgres:secure_password@localhost:5432/assessflow?schema=public"
```

## Environment Variables

Create or update `.env` file at project root:

```bash
DATABASE_URL="postgresql://postgres:password@localhost:5432/assessflow?schema=public"
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"
SESSION_SECRET="another-secret-key"
JUDGE0_API_URL="http://localhost:2358"
JUDGE0_API_KEY="judge0-secret-key"
```

## Running Migrations

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed database (optional)
npm run db:seed
```

## Common Issues

1. **Connection refused**: PostgreSQL not running
   - Start PostgreSQL service: `net start postgresql-x64-19`

2. **Password authentication failed**: Check pg_hba.conf
   - Ensure authentication method allows your connection

3. **Database does not exist**: Create it first
   - Run `createdb assessflow`

4. **Port already in use**: Change PostgreSQL port
   - Edit `postgresql.conf`: `port = 5433` (or another port)
   - Update DATABASE_URL accordingly

## Docker Alternative

If you prefer Docker:

```bash
docker run -d \
  --name assessflow-db \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:17
```

Then update `.env`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/assessflow?schema=public"
```