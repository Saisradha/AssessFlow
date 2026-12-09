import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const existing = await prisma.question.findUnique({
    where: { id },
    include: { _count: { select: { assessments: true, answers: true } } },
  })
  if (!existing) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }

  if (existing._count.answers > 0) {
    return NextResponse.json(
      { error: 'Cannot delete a question that already has candidate answers.' },
      { status: 400 }
    )
  }

  await prisma.$transaction([
    prisma.assessmentQuestion.deleteMany({ where: { questionId: id } }),
    prisma.sectionQuestion.deleteMany({ where: { questionId: id } }),
    prisma.questionOption.deleteMany({ where: { questionId: id } }),
    prisma.testCase.deleteMany({ where: { questionId: id } }),
    prisma.question.delete({ where: { id } }),
  ])

  return NextResponse.json({ success: true })
}
