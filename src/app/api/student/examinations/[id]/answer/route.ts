import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'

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

  try {
    const body = await request.json()
    const { questionId, selectedOptionId, answerText, markedForReview } = body

    if (!questionId) {
      return NextResponse.json({ error: 'questionId is required' }, { status: 400 })
    }

    const attempt = await prisma.attempt.findFirst({
      where: { assessmentId: id, studentId: student.id, status: 'IN_PROGRESS' },
      select: { id: true, assignedQuestionIds: true, startedAt: true, assessment: {select: {duration:true,status:true}} },
    })

    if (!attempt) {
      return NextResponse.json({ error: 'No active in-progress attempt' }, { status: 400 })
    }

    if (attempt.assessment.status !== 'LIVE' || !attempt.startedAt || Date.now() >= attempt.startedAt.getTime() + attempt.assessment.duration * 60000 || (attempt.assignedQuestionIds && !JSON.parse(attempt.assignedQuestionIds).includes(questionId))) {
      return NextResponse.json({error:'Question is unavailable'}, {status:403})
    }
    const now = new Date()

    const [answer] = await Promise.all([
      prisma.answer.upsert({
        where: {
          attemptId_questionId_version: {
            attemptId: attempt.id,
            questionId,
            version: 1,
          },
        },
        create: {
          attemptId: attempt.id,
          questionId,
          selectedOptionId: selectedOptionId ?? null,
          answerText: answerText ?? null,
          markedForReview: Boolean(markedForReview),
          version: 1,
          savedAt: now,
        },
        update: {
          selectedOptionId: selectedOptionId !== undefined ? selectedOptionId : undefined,
          answerText: answerText !== undefined ? answerText : undefined,
          markedForReview: markedForReview !== undefined ? Boolean(markedForReview) : undefined,
          savedAt: now,
        },
      }),
      prisma.attempt.update({
        where: { id: attempt.id },
        data: { updatedAt: now },
      }),
    ])

    return NextResponse.json({ success: true, savedAt: answer.savedAt })
  } catch (error) {
    console.error('Save answer error:', error)
    return NextResponse.json({ error: 'Failed to save answer' }, { status: 500 })
  }
}
