import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const assessments = await prisma.assessment.findMany({
    where: { organizationId: admin.organizationId },
    include: {
      attempts: {
        where: { status: 'COMPLETED' },
        include: { result: true },
      },
      _count: {
        select: {
          candidateAssignments: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const summaries = assessments.map((a) => {
    const completedCount = a.attempts.length
    const qualifiedCount = a.attempts.filter((att) => att.result?.qualified).length
    const avgPercentage =
      completedCount > 0
        ? Math.round(
            (a.attempts.reduce((sum, att) => sum + (att.result?.percentage ?? att.percentage), 0) /
              completedCount) *
              10
          ) / 10
        : 0
    const highestScore =
      completedCount > 0 ? Math.max(...a.attempts.map((att) => att.result?.rawScore ?? att.score)) : 0

    return {
      id: a.id,
      title: a.title,
      status: a.status,
      duration: a.duration,
      totalMarks: a.totalMarks,
      assignedCount: a._count.candidateAssignments,
      attemptsCount: a._count.attempts,
      completedCount,
      qualifiedCount,
      avgPercentage,
      highestScore,
    }
  })

  return NextResponse.json({ assessments: summaries })
}
