import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const student = await getApiStudent(request)
  if (!student) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const assignments = await prisma.candidateAssignment.findMany({
    where: {
      studentId: student.id,
      isActive: true,
      assessment: {
        organizationId: student.organizationId,
        status: { not: 'DRAFT' },
      },
    },
    include: {
      assessment: {
        include: {
          _count: { select: { questions: true } },
        },
      },
    },
    orderBy: {
      assessment: { updatedAt: 'desc' },
    },
  })

  const attempts = await prisma.attempt.findMany({
    where: { studentId: student.id },
    include: { result: true },
  })

  const attemptMap = new Map(attempts.map((a) => [a.assessmentId, a]))

  const items = assignments.map((asg) => {
    const att = attemptMap.get(asg.assessmentId)
    const resultsPublished = asg.assessment.status === 'RESULTS_PUBLISHED'
    const poolCount = asg.assessment._count.questions
    const questionCount =
      asg.assessment.questionsPerStudent && asg.assessment.questionsPerStudent > 0
        ? Math.min(asg.assessment.questionsPerStudent, poolCount)
        : poolCount

    return {
      assessment: {
        id: asg.assessment.id,
        title: asg.assessment.title,
        description: asg.assessment.description,
        duration: asg.assessment.duration,
        totalMarks: asg.assessment.totalMarks,
        status: asg.assessment.status,
        scheduledStart: asg.assessment.scheduledStart,
        questionCount,
      },
      attemptStatus: att?.status ?? 'NOT_STARTED',
      resultsPublished,
      score: resultsPublished ? (att?.score ?? null) : null,
      percentage: resultsPublished ? (att?.percentage ?? null) : null,
      qualified: resultsPublished ? (att?.result?.qualified ?? null) : null,
      rank: resultsPublished ? (att?.result?.rank ?? null) : null,
    }
  })

  return NextResponse.json({
    student: {
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      branch: student.branch,
    },
    assessments: items,
    serverTime: new Date().toISOString(),
  })
}
