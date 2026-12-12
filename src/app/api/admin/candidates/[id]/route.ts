import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'
import { hashPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const student = await prisma.student.findFirst({
    where: { id, organizationId: admin.organizationId },
    include: { profile: true },
  })
  if (!student) {
    return NextResponse.json({ error: 'Candidate not found' }, { status: 404 })
  }

  const body = await request.json()
  const { isActive, newPassword } = body

  if (typeof isActive === 'boolean') {
    await prisma.studentProfile.upsert({
      where: { studentId: id },
      create: {
        studentId: id,
        passwordHash: await hashPassword(`${student.rollNumber.toLowerCase()}123`),
        isActive,
      },
      update: { isActive },
    })
  }

  if (newPassword !== undefined) {
    if (typeof newPassword !== 'string' || newPassword.trim().length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }
    const passwordHash = await hashPassword(newPassword.trim())
    await prisma.studentProfile.upsert({
      where: { studentId: id },
      create: {
        studentId: id,
        passwordHash,
        isActive: true,
      },
      update: { passwordHash },
    })
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(request: NextRequest, context: {params: Promise<{id: string}>}) {
  const admin = await getApiAdmin(request)
  if (!admin) return NextResponse.json({error: 'Unauthorized'}, {status: 401})
  const {id} = await context.params
  const student = await prisma.student.findFirst({where: {id, organizationId: admin.organizationId}})
  if (!student) return NextResponse.json({error: 'Student not found'}, {status: 404})
  const attempt = {studentId: id}
  await prisma.$transaction([
    prisma.executionJob.deleteMany({where: {codeSubmission: {attempt}}}),
    prisma.sectionResult.deleteMany({where: {result: {attempt}}}),
    prisma.result.deleteMany({where: {attempt}}),
    prisma.codeSubmission.deleteMany({where: {attempt}}),
    prisma.answer.deleteMany({where: {attempt}}),
    prisma.proctoringEvent.deleteMany({where: {attempt}}),
    prisma.attempt.deleteMany({where: attempt}),
    prisma.candidateAssignment.deleteMany({where: {studentId: id}}),
    prisma.studentProfile.deleteMany({where: {studentId: id}}),
    prisma.student.delete({where: {id}}),
  ])
  return NextResponse.json({success: true})
}
