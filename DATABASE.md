# Database Architecture

## Overview
AssessFlow uses PostgreSQL as the primary database with Prisma ORM for type-safe database access. The database schema is designed to support 250+ concurrent candidates with proper indexing and constraints.

## Schema Diagram

```
Organization ──< Admin >── AuditLog
    │
    └───< Student >── StudentProfile
    │
    └───< Assessment >──< CandidateAssignment >── Student
    │       │
    │       └───< AssessmentSection >── SectionQuestion >── Question
    │       │
    │       └───< AssessmentQuestion >── Question
    │
    └───< Attempt >── Answer
                    ├── CodeSubmission >── ExecutionJob
                    └── Result >── SectionResult
```

## Entity Definitions

### Organization
- `id`: UUID, Primary Key
- `name`: String
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Admin
- `id`: UUID, Primary Key
- `organizationId`: UUID, Foreign Key → Organization
- `email`: String, Unique
- `passwordHash`: String
- `name`: String
- `role`: Enum (SUPER_ADMIN, EXAM_ADMIN)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Student
- `id`: UUID, Primary Key
- `organizationId`: UUID, Foreign Key → Organization
- `rollNumber`: String, Unique per organization
- `email`: String, Optional
- `name`: String
- `branch`: String, Optional
- `section`: String, Optional
- `graduationYear`: Int, Optional
- `createdAt`: DateTime
- `updatedAt`: DateTime

### StudentProfile
- `id`: UUID, Primary Key
- `studentId`: UUID, Unique, Foreign Key → Student
- `passwordHash`: String
- `isActive`: Boolean
- `lastLogin`: DateTime, Optional
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Assessment
- `id`: UUID, Primary Key
- `organizationId`: UUID, Foreign Key → Organization
- `title`: String
- `description`: String, Optional
- `duration`: Int (minutes)
- `totalMarks`: Int
- `status`: Enum (DRAFT, SCHEDULED, PUBLISHED, LIVE, ENDED, EVALUATING, RESULTS_PUBLISHED, ARCHIVED)
- `scheduledStart`: DateTime, Optional
- `scheduledEnd`: DateTime, Optional
- `publishedAt`: DateTime, Optional
- `createdBy`: String (admin ID)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Question
- `id`: UUID, Primary Key
- `type`: Enum (MCQ_SINGLE, MCQ_MULTIPLE, TRUE_FALSE, NUMERICAL, SHORT_ANSWER, PROGRAMMING, SQL, DEBUGGING)
- `title`: String
- `description`: String, Optional
- `categoryId`: String, Optional
- `topic`: String, Optional
- `difficulty`: Enum (EASY, MEDIUM, HARD)
- `marks`: Int
- `negativeMarks`: Int
- `explanation`: String, Optional
- `createdAt`: DateTime
- `updatedAt`: DateTime

### QuestionOption
- `id`: UUID, Primary Key
- `questionId`: UUID, Foreign Key → Question
- `text`: String
- `isCorrect`: Boolean
- `order`: Int

### TestCase
- `id`: UUID, Primary Key
- `questionId`: UUID, Foreign Key → Question
- `input`: String, Optional
- `expectedOutput`: String, Optional
- `points`: Int
- `isHidden`: Boolean

### Attempt
- `id`: UUID, Primary Key
- `assessmentId`: UUID, Foreign Key → Assessment
- `studentId`: UUID, Foreign Key → Student
- `startedAt`: DateTime, Optional
- `submittedAt`: DateTime, Optional
- `endedAt`: DateTime, Optional
- `timeRemaining`: Int (seconds)
- `status`: Enum (NOT_STARTED, IN_PROGRESS, SUBMITTED, EVALUATING, COMPLETED, FINALIZED, INVALIDATED)
- `score`: Int
- `percentage`: Float
- `isFinalized`: Boolean
- `createdAt`: DateTime
- `updatedAt`: DateTime

## Indexes

```sql
-- Admin indexes
CREATE INDEX idx_admin_organizationId ON admin(organization_id);

-- Student indexes
CREATE INDEX idx_student_organizationId ON student(organization_id);
CREATE INDEX idx_student_rollNumber ON student(organization_id, roll_number);

-- Assessment indexes
CREATE INDEX idx_assessment_organizationId ON assessment(organization_id);
CREATE INDEX idx_assessment_status ON assessment(status);
CREATE INDEX idx_assessment_scheduledStart ON assessment(scheduled_start);

-- Question indexes
CREATE INDEX idx_question_categoryId ON question(category_id);

-- Attempt indexes
CREATE INDEX idx_attempt_assessmentId ON attempt(assessment_id);
CREATE INDEX idx_attempt_studentId ON attempt(student_id);
CREATE INDEX idx_attempt_status ON attempt(status);
CREATE INDEX idx_attempt_isFinalized ON attempt(is_finalized);

-- Answer indexes
CREATE INDEX idx_answer_attemptId ON answer(attempt_id);
CREATE INDEX idx_answer_questionId ON answer(question_id);

-- CodeSubmission indexes
CREATE INDEX idx_codeSubmission_attemptId ON code_submission(attempt_id);
CREATE INDEX idx_codeSubmission_questionId ON code_submission(question_id);

-- Result indexes
CREATE INDEX idx_result_attemptId ON result(attempt_id);
CREATE INDEX idx_result_rank ON result(rank);
```

## Constraints

1. **Unique Constraints**
   - Student roll number must be unique within an organization
   - Question cannot be added twice to the same assessment or section

2. **Foreign Key Constraints**
   - All foreign keys have ON DELETE RESTRICT to prevent accidental data loss
   - CASCADE updates are enabled for referential integrity

3. **Check Constraints**
   - Attempt time remaining cannot be negative
   - Percentage must be between 0 and 100

## Transactions

Critical operations use database transactions:

```sql
-- Final submission transaction
BEGIN;
INSERT INTO attempt (...) VALUES (...);
INSERT INTO answer (...) VALUES (...);
INSERT INTO result (...) VALUES (...);
COMMIT;
```

## Connection Pooling

PostgreSQL connection pool configuration:
- Minimum connections: 5
- Maximum connections: 20
- Connection timeout: 30 seconds
- Idle timeout: 10 minutes

## Backups

Daily automated backups with point-in-time recovery enabled:
```bash
pg_dump -h localhost -U postgres -d assessflow > backups/daily_$(date +%Y%m%d).sql
```