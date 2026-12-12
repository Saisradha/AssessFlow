# AssessFlow - Online Recruitment Assessment Platform

A comprehensive online examination platform for recruitment assessments, supporting aptitude tests, technical MCQs, and programming challenges with automated evaluation and real-time monitoring.

## Features :

### Administrator Portal
- Create and manage assessments
- Build question banks with various question types
- Import and manage candidate records
- Live monitoring of ongoing examinations
- Results dashboard with rankings and exports
- Audit trail of all admin actions

### Student Portal
- Access assigned examinations
- Sectioned exam interface with timer
- MCQ and programming assessments
- Keyboard navigation support
- Auto-save and recovery features
- View results and rankings

### Question Types
- Single-answer MCQs
- Multiple-answer MCQs
- True/False
- Numerical answers
- Short answers (manual grading)
- Programming challenges (Python, Java, C, C++, JavaScript)
- SQL questions
- Debugging challenges

### Security Features
- Server-authoritative timing
- Answer key protection
- Code execution sandboxing
- Anti-cheating measures
- Session management
- Audit logging

## Prerequisites

- **Node.js**: v18.17.0 or later
- **npm**: v9.0.0 or later
- **PostgreSQL**: v14 or later
- **Docker** (optional): For code execution sandbox

## Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd assessflow
```

### 2. Install dependencies
```bash
npm install
```

### 3. Set up environment variables
```bash
cp prisma/.env.example prisma/.env
# Edit prisma/.env with your configuration
```

### 4. Set up the database
```bash
npx prisma migrate dev --name init
```

### 5. Seed the database (optional)
```bash
npm run db:seed
```

### 6. Run the development server
```bash
npm run dev
```

The application will be available at http://localhost:3000

## Project Structure

```
assessflow/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes
│   │   ├── admin/             # Admin portal
│   │   └── student/           # Student portal
│   ├── components/            # React components
│   ├── lib/                   # Utility libraries
│   └── styles/                # Global styles
├── prisma/                    # Database schema
├── public/                    # Static assets
├── tests/                     # Test files
└── docs/                      # Documentation
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `dev` | Start development server |
| `build` | Build production bundle |
| `start` | Start production server |
| `lint` | Run ESLint |
| `test` | Run unit tests |
| `test:watch` | Run tests in watch mode |
| `test:e2e` | Run end-to-end tests |
| `db:migrate` | Run database migrations |
| `db:seed` | Seed database with test data |
| `db:reset` | Reset database |

## Configuration

### Environment Variables

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/assessflow"

# NextAuth
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# Sessions
SESSION_SECRET="your-session-secret"

# Judge0 (Code execution)
JUDGE0_API_URL="http://localhost:2358"
JUDGE0_API_KEY="your-api-key"
```

## Deployment

### LAN Deployment (Recommended)

1. Build the application:
```bash
npm run build
```

2. Create Docker Compose file:
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/assessflow
    depends_on:
      - db
  
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: assessflow
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

3. Start services:
```bash
docker-compose up -d
```

### Cloud Deployment

Compatible with:
- Vercel (Frontend)
- Railway (Database)
- Render (Full-stack)
- Any PostgreSQL-compatible provider

## API Documentation

The application provides RESTful API endpoints:

- `POST /api/auth/signin` - User authentication
- `POST /api/auth/signout` - User logout
- `GET /api/assessments` - List assessments
- `POST /api/assessments` - Create assessment
- `GET /api/questions` - List questions
- `POST /api/questions` - Create question
- `GET /api/candidates` - List candidates
- `POST /api/candidates` - Import candidates

## Testing

### Unit Tests
```bash
npm run test
```

### End-to-End Tests
```bash
npx playwright test
```

### Load Testing
```bash
k6 run tests/load-test.js
```

## Demo Credentials

### Administrator
- Email: admin@example.com
- Password: admin123

### Student
- Roll Number: TEST001
- Password: student123

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## License

MIT License

## Support

For issues and feature requests, please open an issue in the repository.
