import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { finalizeAndEvaluateAttempt } from '@/lib/evaluation'

export const dynamic = 'force-dynamic'

const ALLOWED_EVENTS = new Set([
  'TAB_SWITCH',
  'WINDOW_BLUR',
  'FULLSCREEN_EXIT',
  'DEVTOOLS_SHORTCUT',
  'COPY_PASTE',
  'MULTIPLE_SESSION',
  'SUSPICIOUS_ACTIVITY',
])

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

  let recordedFlag: { id: string; eventType: string; createdAt: Date } | null = null

  if (eventType && ALLOWED_EVENTS.has(eventType) && attempt.status === 'IN_PROGRESS') {
    const safeMetadata = typeof metadata === 'string' ? metadata : ''
    const isJpegDataUrl = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(safeMetadata)

    if (eventType === 'SUSPICIOUS_ACTIVITY' && safeMetadata.startsWith('data:image/')) {
      if (!isJpegDataUrl || safeMetadata.length > 80000) {
        return NextResponse.json({ error: 'Invalid camera snapshot' }, { status: 400 })
      }
    } else if (safeMetadata.length > 250) {
      return NextResponse.json({ error: 'Invalid event metadata' }, { status: 400 })
    }

    recordedFlag = await prisma.proctoringEvent.create({
      data: {
        attemptId: attempt.id,
        eventType: eventType as any,
        metadata: safeMetadata || null,
      },
      select: { id: true, eventType: true, createdAt: true },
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

  const totalFlags = await prisma.proctoringEvent.count({
    where: { attemptId: attempt.id },
  })

  return NextResponse.json({
    attemptStatus: currentStatus,
    assessmentStatus: attempt.assessment.status,
    serverRemainingSeconds,
    announcements: attempt.assessment.announcements,
    recordedFlag,
    totalFlags,
  })
}
