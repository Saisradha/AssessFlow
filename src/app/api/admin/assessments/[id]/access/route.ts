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
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')?.trim()

  const assessment = await prisma.assessment.findFirst({
    where: { id, organizationId: admin.organizationId },
    select: { id: true },
  })
  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const [students, assignments] = await Promise.all([
    prisma.student.findMany({
      where: {
        organizationId: admin.organizationId,
        ...(search
          ? {
              OR: [
                { rollNumber: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: { id: true, rollNumber: true, name: true, branch: true, section: true },
      orderBy: { rollNumber: 'asc' },
      take: 50,
    }),
    prisma.candidateAssignment.findMany({
      where: { assessmentId: id },
      select: { studentId: true, isActive: true },
    }),
  ])

  const map = new Map(assignments.map((a) => [a.studentId, a.isActive]))

  return NextResponse.json({
    students: students.map((s) => ({
      ...s,
      hasAccess: map.get(s.id) === true,
    })),
  })
}

export async function PATCH(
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
    select: { id: true },
  })
  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const body = await request.json()
  const { action, studentId, isActive } = body

  if (action === 'TOGGLE_STUDENT' && studentId) {
    await prisma.candidateAssignment.upsert({
      where: {
        assessmentId_studentId: { assessmentId: id, studentId },
      },
      create: {
        assessmentId: id,
        studentId,
        isActive: Boolean(isActive),
      },
      update: {
        isActive: Boolean(isActive),
      },
    })
    return NextResponse.json({ success: true })
  }

  if (action === 'GRANT_ALL') {
    const allStudents = await prisma.student.findMany({
      where: { organizationId: admin.organizationId },
      select: { id: true },
    })
    await prisma.candidateAssignment.createMany({
      data: allStudents.map((s) => ({
        assessmentId: id,
        studentId: s.id,
        isActive: true,
      })),
      skipDuplicates: true,
    })
    await prisma.candidateAssignment.updateMany({
      where: { assessmentId: id },
      data: { isActive: true },
    })
    return NextResponse.json({ success: true, count: allStudents.length })
  }

  if (action === 'REVOKE_ALL') {
    await prisma.candidateAssignment.updateMany({
      where: { assessmentId: id },
      data: { isActive: false },
    })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}
