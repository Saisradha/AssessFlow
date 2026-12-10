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

  const attempt = await prisma.attempt.findFirst({
    where: { assessmentId: id, studentId: student.id },
    include: {
      assessment: { select: { status: true } },
    },
  })

  if (!attempt) {
    return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
  }

  if (attempt.isFinalized) return NextResponse.json({ success: true, submittedAt: attempt.submittedAt })
  const evaluation = await finalizeAndEvaluateAttempt(attempt.id)
  const resultsPublished = attempt.assessment.status === 'RESULTS_PUBLISHED'

  // Never expose score/percentage during submission unless admin already published results
  return NextResponse.json({
    success: true,
    resultsPublished,
    answeredCount: evaluation.answeredCount,
    totalQuestions: evaluation.totalQuestions,
    submittedAt: evaluation.submittedAt,
  })
}
