# Testing Strategy

## Test Pyramid

```
        E2E Tests (10%)
       ┌─────────────────┐
       │  Playwright     │
       └─────────────────┘
             |
        Integration (20%)
       ┌─────────────────┐
       │   Supertest     │
       └─────────────────┘
             |
           Unit Tests (70%)
          ┌───────────┐
          │   Vitest  │
          └───────────┘
```

## Unit Testing

### Test Framework: Vitest

#### Test Categories

1. **Evaluation Logic**
   - MCQ single answer evaluation
   - MCQ multiple answer evaluation
   - True/false evaluation
   - Numerical answer comparison
   - Coding score calculation

2. **Deadline Validation**
   - Start time enforcement
   - Submission deadline checks
   - Extension handling

3. **Ranking Algorithm**
   - Score-based ranking
   - Tie-breaking rules
   - Section qualification

4. **Cutoff Calculations**
   - Overall cutoff
   - Sectional cutoffs
   - Pass/fail determination

### Example Unit Test

```typescript
// tests/unit/evaluation.test.ts
import { evaluateMCQ } from '@/lib/evaluation'
import { describe, it, expect } from '@vitest/worker'

describe('MCQ Evaluation', () => {
  it('should mark correct single-answer MCQ', () => {
    const result = evaluateMCQ({
      question: { type: 'MCQ_SINGLE', correctOptionId: 'opt-1' },
      answer: { selectedOptionId: 'opt-1' },
    })
    expect(result.correct).toBe(true)
    expect(result.marks).toBe(10)
  })

  it('should apply negative marking for wrong answer', () => {
    const result = evaluateMCQ({
      question: { 
        type: 'MCQ_SINGLE', 
        correctOptionId: 'opt-1',
        negativeMarks: -0.25 
      },
      answer: { selectedOptionId: 'opt-2' },
    })
    expect(result.correct).toBe(false)
    expect(result.marks).toBe(-0.25)
  })
})
```

## Integration Testing

### Test Framework: Jest + Supertest

#### API Endpoint Tests

1. **Authentication Flow**
   - Student signin
   - Admin signin
   - Signout
   - Invalid credentials handling

2. **Assessment Operations**
   - Create assessment
   - Update assessment
   - Publish assessment
   - Cancel assessment

3. **Question Management**
   - Create question
   - Update question
   - Delete question
   - Question validation

4. **Candidate Management**
   - Create candidate
   - Upload CSV candidates
   - Import with validation
   - Search candidates

5. **Attempt Operations**
   - Start attempt
   - Save answer
   - Submit answer
   - Final submission
   - Duplicate prevention

### Example Integration Test

```typescript
// tests/integration/auth.test.ts
import request from 'supertest'
import { app } from '@/app'

describe('Authentication', () => {
  it('should authenticate admin with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/admin-signin')
      .send({ email: 'admin@example.com', password: 'admin123' })
      .expect(200)
    
    expect(response.body).toHaveProperty('success', true)
    expect(response.body).toHaveProperty('role', 'admin')
  })
})
```

## End-to-End Testing

### Test Framework: Playwright

#### Test Scenarios

1. **Administrator Flow**
   - Login to admin portal
   - Create new assessment
   - Add questions
   - Import candidates
   - Assign assessment
   - Monitor live exam
   - View results

2. **Student Flow**
   - Student login
   - Access examination
   - Answer MCQ questions
   - Submit programming solution
   - Receive result

3. **Recovery Scenarios**
   - Browser refresh during exam
   - Network disconnect
   - Duplicate submission
   - Timer manipulation attempt

### Example E2E Test

```typescript
// tests/e2e/student-exam.spec.ts
import { test, expect } from '@playwright/test'

test('student can complete an exam', async ({ page }) => {
  // Login
  await page.goto('/auth/signin')
  await page.selectOption('select[name="role"]', 'student')
  await page.fill('input[name="email"]', 'TEST001')
  await page.fill('input[name="password"]', 'test001123')
  await page.click('button[type="submit"]')
  
  // Navigate to exam
  await page.goto('/student/dashboard')
  await page.click('a:has-text("Take Exam")')
  
  // Answer question
  await page.click('input[value="Option A"]')
  
  // Save and submit
  await page.click('button:has-text("Submit")')
  
  // Verify submission
  await expect(page.locator('text=Submission Successful')).toBeVisible()
})
```

## Load Testing

### Tool: k6 (Grafana)

#### Test Scenarios

1. **25 Candidates**
   - Concurrent login
   - Exam start
   - MCQ answering
   - Coding submission
   - Final submission

2. **50 Candidates**
   - All of above with doubled load

3. **100 Candidates**
   - Stress test
   - Database load
   - Execution queue depth

4. **250 Candidates (Target)**
   - Full load simulation
   - Performance validation
   - Error rate monitoring

5. **500 Candidates (Stress)**
   - Beyond target capacity
   - Failure point identification

#### Metrics Tracked

| Metric | Target | Alert |
|--------|--------|-------|
| Request Throughput | 200+ RPS | < 50 RPS |
| Error Rate | < 0.1% | > 1% |
| Response Time P95 | < 500ms | > 1000ms |
| Database Connections | < 80% pool | > 90% |
| CPU Usage | < 70% | > 85% |
| Memory Usage | < 70% | > 85% |
| Execution Queue | < 10 | > 50 |

### Example k6 Script

```javascript
// tests/load/250-candidates.js
import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  stages: [
    { duration: '2m', target: 250 },
    { duration: '5m', target: 250 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000'

export default function () {
  // Login
  const loginRes = http.post(`${BASE_URL}/api/auth/signin`, JSON.stringify({
    role: 'student',
    email: `test${__VU}@example.com`,
    password: 'password123',
  }))
  
  check(loginRes, { 'logged in': (r) => r.status === 200 })
  
  // Get examination list
  const examsRes = http.get(`${BASE_URL}/api/assessments`)
  check(examsRes, { 'fetched exams': (r) => r.status === 200 })
  
  sleep(1)
}
```

## Failure Recovery Testing

### Test Scenarios

1. **Network Disconnect**
   - Simulate 10s offline
   - Verify IndexedDB recovery
   - Check answer persistence

2. **Slow Internet**
   - 3G-like conditions
   - Verify timeout handling
   - Check retry logic

3. **Answer Save Failures**
   - Force API failure
   - Verify backoff
   - Check local storage

4. **Browser Refresh**
   - Mid-exam refresh
   - Verify state restoration
   - Check timer sync

5. **Application Restart**
   - Server restart
   - Verify attempt state
   - Check submission status

6. **Database Interruption**
   - Simulate connection loss
   - Verify error handling
   - Check recovery

7. **Execution Worker Failure**
   - Kill Judge0 worker
   - Verify queue persistence
   - Check recovery process

8. **Examination Timeout**
   - Auto-finalize attempts
   - Verify score calculation
   - Check result availability

## Test Data Management

### Test Database
- Separate test database instance
- Schema reset before each suite
- Deterministic test data
- No production data used

### Test Users
- Admin: admin-test@example.com
- Student: test001@test.com
- Passwords: randomized per test run
- Cleaned up after tests

### Test Questions
- Categories: Aptitude, Technical, Programming
- Difficulties: Easy, Medium, Hard
- Types: MCQ, Programming
- No real exam content

## Continuous Integration

### GitHub Actions Workflow

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run test

  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_DB: test_db
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
        ports: ['5432:5432']
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run test:integration

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm install -g playwright
      - run: npx playwright install-deps
      - run: npm run test:e2e
```

## Test Reporting

### Coverage Requirements
- Unit tests: 80% coverage minimum
- Integration tests: 70% coverage minimum
- E2E tests: All critical paths covered

### Reporting Tools
- Vitest built-in coverage
- Playwright HTML report
- k6 summary output
- Test quality gates

## Test Environment Setup

### Local Development
```bash
# Install dependencies
npm install

# Start PostgreSQL
docker run -p 5432:5432 postgres:15

# Run tests
npm run test
```

### CI Environment
- PostgreSQL 15
- Node.js 20
- 2GB RAM minimum
- Docker available

## Test Maintenance

### Regular Tasks
- Update test data with schema changes
- Add tests for new features
- Review flaky tests weekly
- Update load test scenarios

### Test Review Criteria
- Tests must be deterministic
- Tests must complete in < 5 minutes
- Tests must not share state
- Tests must clean up after themselves

## Performance Benchmarks

### Target Benchmarks (250 concurrent)

| Operation | Target | Current | Notes |
|-----------|--------|---------|-------|
| Login | < 300ms | N/A | Auth service |
| Submit MCQ | < 200ms | N/A | Simple query |
| Submit Code | < 100ms (queue) | N/A | Async execution |
| Load Exam | < 500ms | N/A | Cached after first |
| Save Answer | < 200ms | N/A | Debounced |

### Resource Limits

| Resource | Target Usage | Hard Limit |
|----------|--------------|------------|
| Database Connections | 5-15 | 20 |
| RAM | 512MB | 2GB |
| CPU | 25% | 75% |
| Disk | 1GB | 10GB |