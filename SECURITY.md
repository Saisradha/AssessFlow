# Security Documentation

## Overview

AssessFlow implements defense-in-depth security practices to protect candidate data, examination content, and the integrity of the assessment process.

## Authentication Security

### Password Security
- Passwords are hashed using bcrypt with 12 rounds
- Passwords are never stored in plain text
- Minimum password length enforced (6 characters)
- Passwords are transmitted over HTTPS only

### Session Security
- HTTP-only cookies prevent XSS-based session theft
- SameSite=Strict prevents CSRF attacks
- Secure flag enabled in production
- Sessions timeout after 8 hours (admin) or 24 hours (student)

### Rate Limiting
- Login attempts are rate-limited
- API endpoints implement request throttling
- Brute force protection on authentication endpoints

## Authorization

### Role-Based Access Control (RBAC)

| Role | Permissions |
|------|-------------|
| Super Admin | Full system access, manage organizations, view all audits |
| Exam Admin | Create/manage assessments, candidates, questions, view results |
| Student | Take assessments, view results |

### Access Control Implementation
- Server-side authorization on every API request
- Row-level security via organization scoping
- No client-side authorization decisions

### Secure Defaults
- Unauthenticated requests are rejected by default
- All routes require explicit authorization
- 403 Forbidden for unauthorized access

## Data Protection

### In Transit
- HTTPS enforced (TLS 1.2+)
- Secure cookie flags
- CORS policies restrict cross-origin access

### At Rest
- Database encryption at the infrastructure level
- No sensitive data in logs
- Environment variables for secrets

### Answer Key Protection
- Correct answers never exposed through API
- Question types hide correct options from students
- Database queries filter sensitive fields for students

## Examination Security

### Timer Manipulation Prevention
- Server-side clock determines deadline
- Client timer is informational only
- Refresh does not reset exam time
- System clock changes do not extend time

### Session Management
- One active examination session per candidate
- Unique attempt records prevent re-entry
- Server validates attempt ownership

### Answer Protection
- Answers saved to database immediately (debounced)
- IndexedDB serves as backup storage
- Version numbers prevent stale write conflicts

### Duplicate Submission Prevention
- Idempotency keys for final submissions
- Database constraints prevent duplicates
- Unique attempt locking

## Anti-Cheating Measures

### Detection (MVP)
- Tab-switch detection via window blur events
- Copy-paste event logging
- Fullscreen exit detection
- Multiple session detection

### Logging
- All security events logged with:
  - User ID
  - Attempt ID
  - Event type
  - Server timestamp
  - Client metadata

### Review Process
- Flagged events require administrator review
- No automatic disqualification
- Manual decision required for violations

### Limitations
- Browser-based detection is not foolproof
- Users can bypass with browser extensions
- No webcam or facial recognition in MVP

## Code Execution Security

### Isolation
- Judge0 runs in isolated Docker containers
- CPU and memory limits enforced
- Network access restricted
- Filesystem access restricted to sandbox

### Resource Limits
- CPU time: 10 seconds default
- Wall-clock time: 15 seconds
- Memory limit: 256 MB
- Output size: 1 MB

### Security Controls
- No network calls allowed
- Standard input/output only
- Sandbox escape prevention
- Process limits enforced

## SQL Injection Prevention

### Prisma ORM Usage
- All queries use Prisma client
- Parameterized queries prevent injection
- No raw SQL queries

### Input Validation
- Zod schemas validate all inputs
- Type checking enforced
- Sanitization on untrusted data

## Cross-Site Scripting (XSS) Prevention

### React Built-in Protections
- Automatic HTML escaping
- No dangerouslySetInnerHTML usage
- Content Security Policy headers

### User Content
- Question descriptions sanitized
- No user-generated HTML allowed

## Cross-Site Request Forgery (CSRF)

### Protection
- SameSite cookie attribute
- CSRF tokens not needed (stateless design)
- POST requests require same-origin

## Secure Headers

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

## API Security

### Request Validation
- Input validation with Zod
- Content-Type validation
- Payload size limits

### Response Security
- Sensitive fields excluded
- Error messages don't leak info
- Rate limiting on all endpoints

### Authentication
- Session verification on each request
- No public API keys required
- Service-to-service auth for Judge0

## Database Security

### Connection
- Encrypted connection (SSL)
- Prepared statements via Prisma
- Connection pooling limits

### Access Control
- Principle of least privilege
- Read-only roles for reporting
- Admin roles for write operations

### Backup Security
- Encrypted backups
- Access-controlled backup storage
- Regular restore testing

## Logging and Auditing

### Audit Trail
- All admin actions logged
- Examination events recorded
- Security incidents tracked

### Log Content
- Timestamp
- User ID
- Action performed
- Resource affected
- IP address
- User agent

### Log Protection
- Structured JSON format
- Centralized log storage
- Retention policy (90 days)

## Security Testing

### Automated Tests
- Unit tests for auth logic
- Integration tests for RBAC
- Security scan in CI pipeline

### Manual Reviews
- Regular code reviews
- Security-focused audits
- Penetration testing before production

## Incident Response

### Detection
- Monitoring alerts for suspicious activity
- Audit log review triggers
- Error rate monitoring

### Response
1. Isolate affected systems
2. Preserve evidence
3. Investigate root cause
4. Apply fixes
5. Notify affected parties if required

## Compliance Notes

### Data Privacy
- No personal data in demo content
- Student data belongs to organization
- GDPR compliance features available

### Audit Requirements
- Full audit trail of admin actions
- Examination activity logging
- Result publication tracking