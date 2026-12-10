import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { finalizeAndEvaluateAttempt } from '@/lib/evaluation'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const student = await getApiStudent(request)
  if (!student) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const [assignment, attempt] = await Promise.all([
    prisma.candidateAssignment.findUnique({
      where: { assessmentId_studentId: { assessmentId: id, studentId: student.id } },
      select: { isActive: true },
    }),
    prisma.attempt.findFirst({
      where: { assessmentId: id, studentId: student.id },
      include: {
        assessment: {
          include: {
            announcements: { orderBy: { createdAt: 'desc' }, take: 5 },
          },
        },
      },
    }),
  ])

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ revoked: true, error: 'Access revoked by administrator' }, { status: 403 })
  }

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
  }

  let eventType: string | undefined
  let metadata: string | undefined
  try {
    const body = await request.json()
    eventType = body?.eventType
    metadata = body?.metadata
  } catch {
    // empty body allowed
  }

  if (
    eventType &&
    ['TAB_SWITCH', 'WINDOW_BLUR', 'FULLSCREEN_EXIT', 'DEVTOOLS_SHORTCUT', 'COPY_PASTE', 'MULTIPLE_SESSION', 'SUSPICIOUS_ACTIVITY'].includes(
      eventType
    ) &&
    attempt.status === 'IN_PROGRESS'
  ) {
    if (typeof metadata !== 'string' || (eventType === 'SUSPICIOUS_ACTIVITY'
      ? metadata.length > 60000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(metadata)
      : metadata.length > 250)) return NextResponse.json({error:'Invalid event'}, {status:400})
    await prisma.proctoringEvent.create({
      data: {
        attemptId: attempt.id,
        eventType: eventType as any,
        metadata: metadata ?? null,
      },
    })
  }

  const elapsed = attempt.startedAt
    ? Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)
    : 0
  const serverRemainingSeconds = Math.max(0, attempt.assessment.duration * 60 - elapsed)

  let currentStatus = attempt.status

  if (
    attempt.status === 'IN_PROGRESS' &&
    (serverRemainingSeconds <= 0 ||
      attempt.assessment.status === 'ENDED' ||
      attempt.assessment.status === 'RESULTS_PUBLISHED')
  ) {
    await finalizeAndEvaluateAttempt(attempt.id)
    currentStatus = 'COMPLETED'
  } else if (attempt.status === 'IN_PROGRESS') {
    await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        timeRemaining: serverRemainingSeconds,
        updatedAt: new Date(),
      },
    })
  }

  return NextResponse.json({
    attemptStatus: currentStatus,
    assessmentStatus: attempt.assessment.status,
    serverRemainingSeconds,
    announcements: attempt.assessment.announcements,
  })
}
