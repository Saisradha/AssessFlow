import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { buildStudentPaper } from '@/lib/paper'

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

  const [assignment, assessment] = await Promise.all([
    prisma.candidateAssignment.findUnique({
      where: {
        assessmentId_studentId: { assessmentId: id, studentId: student.id },
      },
    }),
    prisma.assessment.findFirst({
      where: { id, organizationId: student.organizationId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: {
            question: { select: { id: true, type: true, categoryId: true } },
          },
        },
      },
    }),
  ])

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ error: 'Not assigned to this assessment' }, { status: 403 })
  }

  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  let attempt = await prisma.attempt.findFirst({
    where: { assessmentId: id, studentId: student.id },
  })

  if (attempt && (attempt.status === 'COMPLETED' || attempt.status === 'FINALIZED')) {
    return NextResponse.json({ error: 'You have already completed this assessment' }, { status: 409 })
  }

  if (assessment.status !== 'LIVE') {
    return NextResponse.json(
      { error: `Assessment is currently ${assessment.status.toLowerCase()} and cannot be started.` },
      { status: 400 }
    )
  }

  const paper = buildStudentPaper(assessment.questions, {
    assessmentId: assessment.id,
    studentId: student.id,
    questionsPerStudent: assessment.questionsPerStudent,
    shuffleQuestions: assessment.shuffleQuestions,
    existingAssignedJson: attempt?.assignedQuestionIds,
  })
  const assignedJson = JSON.stringify(paper.map((p) => p.questionId))

  if (!attempt) {
    const now = new Date()
    attempt = await prisma.attempt.create({
      data: {
        assessmentId: id,
        studentId: student.id,
        startedAt: now,
        timeRemaining: assessment.duration * 60,
        status: 'IN_PROGRESS',
        assignedQuestionIds: assignedJson,
      },
    })
  } else if (attempt.status === 'NOT_STARTED' || !attempt.assignedQuestionIds) {
    const now = attempt.startedAt ?? new Date()
    attempt = await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        startedAt: now,
        timeRemaining: assessment.duration * 60,
        status: 'IN_PROGRESS',
        assignedQuestionIds: assignedJson,
      },
    })
  }

  const elapsed = attempt.startedAt
    ? Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)
    : 0
  const serverRemainingSeconds = Math.max(0, assessment.duration * 60 - elapsed)

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt,
      serverRemainingSeconds,
    },
  })
}
