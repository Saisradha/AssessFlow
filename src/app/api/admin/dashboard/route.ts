import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const orgId = admin.organizationId

  const [
    totalCandidates,
    totalAssessments,
    activeAssessments,
    pendingAssessments,
    completedAssessments,
    inProgressAttempts,
    totalAttended,
    totalQualified,
    averageScore,
    recentAttempts,
    recentEvents,
  ] = await Promise.all([
    prisma.student.count({ where: { organizationId: orgId } }),
    prisma.assessment.count({ where: { organizationId: orgId } }),
    prisma.assessment.count({ where: { organizationId: orgId, status: 'LIVE' } }),
    prisma.assessment.count({ where: { organizationId: orgId, status: 'SCHEDULED' } }),
    prisma.assessment.count({ where: { organizationId: orgId, status: 'RESULTS_PUBLISHED' } }),
    prisma.attempt.count({
      where: { assessment: { organizationId: orgId }, status: 'IN_PROGRESS' },
    }),
    prisma.attempt.count({
      where: { assessment: { organizationId: orgId }, status: 'COMPLETED' },
    }),
    prisma.result.count({
      where: { attempt: { assessment: { organizationId: orgId } }, qualified: true },
    }),
    prisma.result.aggregate({
      _avg: { percentage: true },
      where: { attempt: { assessment: { organizationId: orgId } } },
    }),
    prisma.attempt.findMany({
      where: { assessment: { organizationId: orgId } },
      include: {
        student: { select: { name: true, rollNumber: true } },
        assessment: { select: { id: true, title: true, totalMarks: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 8,
    }),
    prisma.proctoringEvent.findMany({
      where: { attempt: { assessment: { organizationId: orgId } } },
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
      take: 10,
    }),
  ])

  return NextResponse.json({
    stats: {
      totalCandidates,
      totalAssessments,
      activeAssessments,
      pendingAssessments,
      completedAssessments,
      inProgressAttempts,
      totalAttended,
      totalQualified,
      averageScore: Math.round(averageScore._avg.percentage || 0),
    },
    recentAttempts,
    recentEvents,
    serverTime: new Date().toISOString(),
  })
}
