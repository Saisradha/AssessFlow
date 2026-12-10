import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'
import { finalizeAndEvaluateAttempt } from '@/lib/evaluation'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const assessmentId = searchParams.get('assessmentId')

  const assessments = await prisma.assessment.findMany({
    where: {
      organizationId: admin.organizationId,
      status: { in: ['LIVE', 'PUBLISHED', 'SCHEDULED', 'ENDED', 'RESULTS_PUBLISHED'] },
    },
    select: {
      id: true,
      title: true,
      status: true,
      duration: true,
      _count: {
        select: {
          questions: true,
          candidateAssignments: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  const attempts = await prisma.attempt.findMany({
    where: {
      assessment: {
        organizationId: admin.organizationId,
        ...(assessmentId && assessmentId !== 'ALL' ? { id: assessmentId } : {}),
      },
    },
    include: {
      student: {
        select: { id: true, rollNumber: true, name: true, branch: true, section: true },
      },
      assessment: {
        select: {
          id: true,
          title: true,
          duration: true,
          totalMarks: true,
          questionsPerStudent: true,
          _count: { select: { questions: true } },
        },
      },
      answers: {
        select: { questionId: true, selectedOptionId: true, answerText: true },
      },
      codeSubmissions: {
        select: { questionId: true },
      },
      _count: {
        select: { proctoringEvents: true },
      },
      proctoringEvents: {
        select: { id: true, eventType: true, metadata: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 25,
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
  })

  const nowMs = Date.now()

  const enrichedAttempts = attempts.map((att) => {
    const answeredSet = new Set<string>()
    for (const ans of att.answers) {
      if (ans.selectedOptionId || (ans.answerText && ans.answerText.trim())) {
        answeredSet.add(ans.questionId)
      }
    }
    for (const sub of att.codeSubmissions) {
      answeredSet.add(sub.questionId)
    }

    let liveRemainingSeconds = att.timeRemaining
    if (att.status === 'IN_PROGRESS' && att.startedAt) {
      const elapsedSec = Math.floor((nowMs - new Date(att.startedAt).getTime()) / 1000)
      liveRemainingSeconds = Math.max(0, att.assessment.duration * 60 - elapsedSec)
    }

    let assignedCount = att.assessment._count.questions
    if (att.assignedQuestionIds) {
      try {
        const parsed = JSON.parse(att.assignedQuestionIds)
        if (Array.isArray(parsed) && parsed.length > 0) assignedCount = parsed.length
      } catch {
        // fallback
      }
    } else if (att.assessment.questionsPerStudent && att.assessment.questionsPerStudent > 0) {
      assignedCount = Math.min(att.assessment.questionsPerStudent, assignedCount)
    }

    const totalQuestions = assignedCount
    const lastSeenSecAgo = Math.floor((nowMs - new Date(att.updatedAt).getTime()) / 1000)

    const redFlags = att.proctoringEvents.filter(
      (e) => e.eventType === 'SUSPICIOUS_ACTIVITY' || e.eventType === 'MULTIPLE_SESSION'
    ).length
    const yellowFlags = att._count.proctoringEvents - redFlags

    return {
      id: att.id,
      status: att.status,
      startedAt: att.startedAt,
      submittedAt: att.submittedAt,
      score: att.score,
      percentage: att.percentage,
      timeRemaining: liveRemainingSeconds,
      answeredCount: answeredSet.size,
      totalQuestions,
      lastSeenSecAgo,
      proctoringCount: att._count.proctoringEvents,
      redFlags,
      yellowFlags,
      recentEvents: att.proctoringEvents.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        createdAt: e.createdAt,
        hasPhoto: Boolean(e.metadata?.startsWith('data:image/jpeg;base64,')),
        reason: e.metadata?.startsWith('data:image/') ? 'Camera snapshot captured' : e.metadata,
      })),
      recentEvent: att.proctoringEvents[0]
        ? {
            id: att.proctoringEvents[0].id,
            eventType: att.proctoringEvents[0].eventType,
            createdAt: att.proctoringEvents[0].createdAt,
          }
        : null,
      student: att.student,
      assessment: {
        id: att.assessment.id,
        title: att.assessment.title,
        duration: att.assessment.duration,
        totalMarks: att.assessment.totalMarks,
      },
    }
  })

  const rawRecentEvents = await prisma.proctoringEvent.findMany({
    where: {
      attempt: {
        assessment: {
          organizationId: admin.organizationId,
          ...(assessmentId && assessmentId !== 'ALL' ? { id: assessmentId } : {}),
        },
      },
    },
    select: {
      id: true,
      eventType: true,
      metadata: true,
      createdAt: true,
      attempt: {
        include: {
          student: { select: { name: true, rollNumber: true } },
          assessment: { select: { title: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 40,
  })

  const recentEvents = rawRecentEvents.map((ev) => ({
    id: ev.id,
    eventType: ev.eventType,
    createdAt: ev.createdAt,
    hasPhoto: Boolean(ev.metadata?.startsWith('data:image/jpeg;base64,')),
    reason: ev.metadata?.startsWith('data:image/') ? 'Dark / covered camera frame detected' : ev.metadata,
    attempt: ev.attempt,
  }))

  const announcements = await prisma.announcement.findMany({
    where: {
      assessment: {
        organizationId: admin.organizationId,
        ...(assessmentId && assessmentId !== 'ALL' ? { id: assessmentId } : {}),
      },
    },
    include: {
      assessment: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  })

  return NextResponse.json({
    assessments,
    attempts: enrichedAttempts,
    recentEvents,
    announcements,
    serverTime: new Date().toISOString(),
  })
}

export async function POST(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { action } = body

    if (action === 'BROADCAST') {
      const { assessmentId, title, message } = body
      if (!assessmentId || !title || !message) {
        return NextResponse.json({ error: 'Assessment, title, and message are required' }, { status: 400 })
      }

      const assessment = await prisma.assessment.findFirst({
        where: { id: assessmentId, organizationId: admin.organizationId },
      })
      if (!assessment) {
        return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
      }

      const announcement = await prisma.announcement.create({
        data: {
          assessmentId,
          title: String(title).trim(),
          message: String(message).trim(),
          createdBy: admin.id,
        },
      })

      return NextResponse.json({ announcement }, { status: 201 })
    }

    if (action === 'FORCE_SUBMIT') {
      const { attemptId } = body
      if (!attemptId) {
        return NextResponse.json({ error: 'attemptId is required' }, { status: 400 })
      }

      const attempt = await prisma.attempt.findFirst({
        where: { id: attemptId, assessment: { organizationId: admin.organizationId } },
      })
      if (!attempt) {
        return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
      }

      const result = await finalizeAndEvaluateAttempt(attemptId)
      return NextResponse.json({ success: true, result })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Monitor action error:', error)
    return NextResponse.json({ error: 'Monitor action failed' }, { status: 500 })
  }
}
