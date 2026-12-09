# Examination Day Runbook

## Pre-Examination Checklist

### 72 Hours Before

- [ ] Verify database backups exist and are restorable
- [ ] Review all examination content with subject experts
- [ ] Verify scoring rules and answer keys
- [ ] Test hidden test cases pass for coding questions
- [ ] Review candidate eligibility and assignments
- [ ] Confirm execution worker status for coding assessments

### 24 Hours Before

- [ ] Run health check on all services:
  - Database connectivity
  - Application server
  - Code execution workers
  - Monitoring systems
- [ ] Verify network connectivity for all candidate devices
- [ ] Test exam access from multiple client machines
- [ ] Confirm backup power supply (UPS/batteries)
- [ ] Review and approve all examination content
- [ ] Send reminder emails to candidates

### 2 Hours Before

- [ ] Verify examination start time
- [ ] Confirm candidate assignment accuracy
- [ ] Check system health dashboard
- [ ] Verify Judge0 worker availability
- [ ] Review administrator access credentials
- [ ] Prepare incident response contact list

## Examination Startup Process

### Step 1: Administrator Login
1. Navigate to `/auth/admin-signin`
2. Login with admin credentials
3. Verify dashboard shows current system health

### Step 2: Examination Verification
1. Navigate to Admin Dashboard → Assessments
2. Verify examination status is "SCHEDULED"
3. Review question count and categories
4. Verify candidate assignments

### Step 3: Publish Examination
1. Go to Examination Management
2. Click "Publish" to make examination available
3. Confirm status changes to "PUBLISHED"
4. Verify start time matches schedule

### Step 4: Pre-Examination Monitoring
1. Go to Live Monitor
2. Verify candidate count matches registration
3. Monitor for any connection issues
4. Prepare for examination start

## During Examination

### Live Monitoring Dashboard

Monitor the following indicators continuously:

**Candidate Status**
- Total registered
- Logged in
- Waiting in lobby
- Active attempts
- Submitted attempts

**System Health**
- API error rate
- Answer save failures
- Execution queue depth
- Database performance
- CPU/Memory usage

### Administrative Controls

**Candidate Extension**
1. Identify candidate from monitor
2. Click "Extend Deadline"
3. Specify extension duration
4. Confirm extension with audit log

**Announcements**
1. Go to Examination Management
2. Create announcement
3. Set visibility and timing
4. Send to all or specific sections

**Emergency Actions**
- Pause examination for all candidates
- Invalidate specific attempt
- Reauthorize attempt after connectivity issue
- View audit log for investigation

### Security Monitoring

Listen for:
- Tab-switch events
- Copy-paste attempts
- Window blur events
- Multiple session attempts
- Suspicious activity patterns

Review events before taking action.

## Handling Common Issues

### Candidate Cannot Login
1. Verify roll number/email
2. Check account status (active/deactivated)
3. Reset password if needed
4. Verify assignment to examination

### Timer Issues
1. Check server time synchronization
2. Verify database timestamp
3. Record incident with timestamp
4. Extend time if needed through admin panel

### Coding Submission Failures
1. Check Judge0 worker status
2. Review execution queue
3. Verify resource limits
4. Manually retry if queue is blocked

### Connectivity Problems
1. Check network status
2. Verify API endpoints
3. Check database connectivity
4. Document incidents for post-exam review

## Post-Examination Process

### Step 1: Finalize Attempts
1. Wait for scheduled end time plus 30 minutes buffer
2. Run finalization script (automatic)
3. Verify all expired attempts are finalized
4. Check for incomplete submissions

### Step 2: Process Coding Results
1. Check execution queue for pending jobs
2. Verify all submissions have results
3. Calculate coding scores
4. Update attempt scores

### Step 3: Generate Results
1. Go to Results Dashboard
2. Click "Calculate Rankings"
3. Verify qualification status
4. Review score distributions

### Step 4: Review Suspicious Activity
1. Review proctoring events
2. Flag any concerning patterns
3. Make administrative decisions
4. Document all interventions

### Step 5: Publish Results
1. Navigate to Results → Publish
2. Confirm score calculations
3. Publish to all candidates
4. Generate leaderboards

## Data Backup and Recovery

### Before Examination
```bash
# Create backup
pg_dump -h localhost -U postgres -d assessflow > backups/pre_exam_backup.sql

# Verify backup integrity
psql -h localhost -U postgres -d assessflow -f backups/pre_exam_backup.sql --dry-run
```

### During Examination
- Database writes are logged
- Answer saves are transactionally consistent
- No manual modifications allowed

### After Examination
```bash
# Create post-exam backup
pg_dump -h localhost -U postgres -d assessflow > backups/post_exam_backup.sql

# Verify
psql -h localhost -U postgres -d assessflow -f backups/post_exam_backup.sql --dry-run
```

## Incident Response

### Level 1: Minor Issues (Resolvable during exam)
- Individual candidate login issues
- Minor UI glitches
- Non-critical system warnings

**Action**: Resolve without pausing exam

### Level 2: Moderate Issues (May require pause)
- Answer save failures affecting multiple candidates
- Coding execution failures
- Moderate system degradation

**Action**: 
1. Document issue
2. Assess impact
3. Consider brief pause if needed
4. Notify candidates if appropriate

### Level 3: Critical Issues (Require immediate pause)
- Database connectivity lost
- Security breach detected
- System completely unresponsive
- Data corruption suspected

**Action**:
1. Immediately pause all examinations
2. Notify all candidates
3. Contact technical support
4. Begin incident investigation
5. Attempt recovery or rollback

## Communication Templates

### Candidate Notification
```
Subject: [AssessFlow] Examination Update - {Exam Title}

Dear Candidates,

{Message content}

Exam ID: {Exam ID}
Time: {Current time}

Please continue with your examination or follow instructions.

Regards,
Assessment Team
```

### Administrator Internal Note
```
INCIDENT REPORT
Timestamp: {Timestamp}
Admin: {Admin name}
Incident: {Brief description}
Action: {Action taken}
Status: {Resolution status}
```

## Post-Mortem Process

After examination completion:

1. Generate examination report
2. Calculate system performance metrics
3. Document any incidents
4. Create incident report if needed
5. Archive all examination data
6. Prepare lessons learned for next exam

## Contact Information

**Technical Support**: support@assessflow.local
**Database Admin**: dbadmin@assessflow.local
**System Admin**: sysadmin@assessflow.local

**Emergency (24/7)**: +91-{phone}

---

**Document Version**: 1.0
**Last Updated**: {Date}
**Approved By**: {Admin name}