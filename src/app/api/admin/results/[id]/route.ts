import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const assessment = await prisma.assessment.findFirst({
    where: { id, organizationId: admin.organizationId },
    select: {
      id: true,
      title: true,
      description: true,
      duration: true,
      totalMarks: true,
      status: true,
    },
  })

  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const results = await prisma.result.findMany({
    where: {
      attempt: { assessmentId: id },
    },
    include: {
      attempt: {
        include: {
          student: {
            select: {
              id: true,
              rollNumber: true,
              name: true,
              email: true,
              branch: true,
              section: true,
            },
          },
          proctoringEvents: {where:{eventType:'SUSPICIOUS_ACTIVITY'}, select:{id:true,createdAt:true}},
          _count: { select: { proctoringEvents: true } },
        },
      },
    },
    orderBy: [{ rank: 'asc' }, { rawScore: 'desc' }],
  })

  return NextResponse.json({ assessment, results })
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const assessment = await prisma.assessment.findFirst({
    where: { id, organizationId: admin.organizationId },
  })
  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const updated = await prisma.assessment.update({
    where: { id },
    data: { status: 'RESULTS_PUBLISHED' },
  })

  return NextResponse.json({ assessment: updated })
}
