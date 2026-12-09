# Architecture Document

## System Overview

AssessFlow is a web-based recruitment assessment platform designed for educational institutions and organizations. The system follows a modern microservices-inspired architecture using Next.js with the App Router pattern.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Admin Portal │  │ Student Portal │  │ Public Pages │     │
│  └─────────────┘  └──────────────┘  └──────────────┘            │
├─────────────────────────────────────────────────────────────────┤
│                     Application Layer                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ API Routes  │  │ RSC Data     │  │ Middleware   │     │
│  │ (REST)      │  │ Fetching     │  │ (Auth, RBAC) │     │
│  └─────────────┘  └──────────────┘  └──────────────┘            │
├─────────────────────────────────────────────────────────────────┤
│                     Service Layer                                │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Auth        │  │ Assessment   │  │ Evaluation   │     │
│  │ Service     │  │ Engine       │  │ Service      │     │
│  └─────────────┘  └──────────────┘  └──────────────┘            │
├─────────────────────────────────────────────────────────────────┤
│                     Data Layer                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ PostgreSQL  │  │ Redis/Cache  │  │ File Storage │     │
│  │ (Primary)  │  │ (Optional)   │  │ (Assets)     │     │
│  └─────────────┘  └──────────────┘  └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend
- **Next.js 15** with App Router
- **React 19** with Server Components
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **shadcn/ui** for accessible components
- **Lucide React** for icons
- **Recharts** for data visualization

### Backend
- **Node.js** runtime
- **Next.js API Routes** and Server Actions
- **Prisma ORM** for database access
- **PostgreSQL** for persistence
- **Bcrypt** for password hashing
- **Monaco Editor** for coding assessments

### Authentication & Authorization
- **HTTP-only cookies** for session management
- **Role-based access control** (RBAC)
- **Server-side validation** on all routes
- **CSRF protection** via sameSite cookies

### Code Execution (MVP)
- **Judge0 API** for isolated code execution
- **Docker containers** for sandbox isolation
- **Rate limiting** per candidate

## Component Architecture

### Pages (App Router)
```
src/app/
├── layout.tsx              # Root layout
├── admin/
│   ├── layout.tsx          # Admin layout with sidebar
│   ├── dashboard/
│   ├── assessments/
│   ├── questions/
│   ├── candidates/
│   ├── monitor/
│   └── results/
├── student/
│   ├── layout.tsx          # Student layout
│   ├── dashboard/
│   ├── examinations/
│   └── results/
└── api/
    ├── auth/
    │   ├── signin/route.ts
    │   ├── admin-signin/route.ts
    │   └── signout/route.ts
    ├── assessments/
    ├── questions/
    ├── candidates/
    ├── attempts/
    └── monitor/
```

### Components
```
src/components/
├── ui/                     # shadcn/ui components
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── label.tsx
│   └── ...
├── layout/
│   ├── admin-sidebar.tsx
│   ├── admin-header.tsx
│   ├── student-sidebar.tsx
│   └── student-header.tsx
├── examination/
│   ├── question.tsx
│   ├── coding-workspace.tsx
│   ├── timer.tsx
│   └── navigation.tsx
└── shared/
    ├── data-table.tsx
    ├── empty-state.tsx
    └── error-boundary.tsx
```

## Key Design Decisions

### 1. Server Components vs Client Components
- **Server Components**: Data fetching, rendering heavy components
- **Client Components**: Interactive elements, forms, real-time updates

### 2. Authentication Strategy
- HTTP-only, Secure cookies with SameSite=Strict
- Session stored as user ID, verified against database on each request
- No JWT tokens to prevent XSS vulnerabilities

### 3. Examination Timing
- Server-authoritative timing using database timestamps
- Client displays countdown derived from server deadline
- Time remaining stored per attempt for recovery

### 4. Answer Persistence
- Debounced API calls for answer autosave
- IndexedDB local storage for offline recovery
- Version numbers to prevent stale writes

### 5. Code Execution Architecture
```
Candidate Code → Monaco Editor → Judge0 API → Isolated Container
                                          ↓
                                 Test Case Evaluation
                                          ↓
                                    Score Calculation
```

### 6. Real-time Monitoring
- Lightweight polling every 10-15 seconds
- Heartbeat tracking with timestamp
- No WebSocket connections for scalability

## Security Architecture

### Access Control Matrix

| Route | Visitor | Student | Admin | Super Admin |
|-------|---------|---------|-------|-------------|
| /admin/dashboard | ❌ | ❌ | ❌ | ✅ |
| /admin/assessments | ❌ | ❌ | ❌ | ✅ |
| /admin/questions | ❌ | ❌ | ❌ | ✅ |
| /admin/candidates | ❌ | ❌ | ❌ | ✅ |
| /admin/monitor | ❌ | ❌ | ❌ | ✅ |
| /admin/results | ❌ | ❌ | ❌ | ✅ |
| /student/dashboard | ❌ | ❌ | ❌ | ❌ |
| /student/examinations/[id] | ❌ | ❌ | ❌ | ✅ |
| /student/results/[id] | ❌ | ❌ | ❌ | ✅ |
| /api/auth/* | ❌ | ❌ | ❌ | ✅ |
| /api/assessments | ❌ | ❌ | ❌ | ✅ |
| /api/questions | ❌ | ❌ | ❌ | ✅ |
| /api/candidates | ❌ | ❌ | ❌ | ✅ |

### Security Layers

1. **Network Layer**
   - HTTPS enforced in production
   - CORS policies for API routes

2. **Application Layer**
   - Input validation with Zod
   - SQL injection prevention via Prisma
   - XSS prevention via React escaping

3. **Data Layer**
   - Password hashing with bcrypt (12 rounds)
   - No plain text passwords
   - Row-level security via application logic

4. **Session Layer**
   - HTTP-only cookies
   - 8-hour session timeout for admins
   - 24-hour session timeout for students

## Performance Optimization

### Database
- Proper indexing on all foreign keys
- Connection pooling
- Query optimization with `select` to limit fields

### Frontend
- React Suspense for data fetching
- Lazy loading for Monaco Editor
- Virtualization for long lists
- Image optimization with Next.js Image

### Caching
- ISR for static pages
- SWR for client-side caching
- Database query caching

## Scalability Considerations

### Current Design Supports
- 250 concurrent candidates
- 500 concurrent stress testing
- Horizontal scaling via load balancer
- Database read replicas for reporting

### Bottlenecks Addressed
- Database: Connection pooling, indexes
- API: Rate limiting, debouncing
- Frontend: Lazy loading, code splitting
- Code execution: Queue-based processing

## Deployment Architecture

```
┌─────────────────┐
│ Load Balancer   │
└─────────────────┘
       │
       ├──────────────┐
       │              │
┌─────────────┐  ┌─────────────┐
│ Next.js App │  │ Next.js App │  # Horizontal scaling
│ Server 1    │  │ Server 2    │
└─────────────┘  └─────────────┘
       │
       │
┌─────────────┐
│ PostgreSQL  │  # Primary database
│ Database    │
└─────────────┘
       │
┌─────────────┐
│ Judge0      │  # Code execution sandbox
│ Workers     │
└─────────────┘
```

## Error Handling

### API Errors
- Standardized error responses
- Error codes for client-side handling
- Logging with context

### User-facing Errors
- Toast notifications for inline errors
- Form validation messages
- 404 and 500 error pages

## Monitoring

### Health Checks
- `/api/health` endpoint
- Database connection status
- Code execution worker status

### Metrics
- Request latency
- Error rates
- Database query times
- Concurrent user count

### Logging
- Structured JSON logs
- Request correlation IDs
- Error stack traces
- Audit logs for sensitive actions