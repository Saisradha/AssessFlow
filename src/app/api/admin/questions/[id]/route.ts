import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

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

  const existing = await prisma.question.findUnique({
    where: { id },
    include: { _count: { select: { answers: true } } },
  })
  if (!existing) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const {
      title,
      description,
      categoryId,
      topic,
      difficulty,
      marks,
      negativeMarks,
      explanation,
      options,
      testCases,
      syncAssessments = true,
    } = body

    const nextMarks = marks !== undefined ? Math.max(1, Number(marks) || 1) : existing.marks
    const nextNegMarks =
      negativeMarks !== undefined ? Math.max(0, Number(negativeMarks) || 0) : existing.negativeMarks

    const updateData: Record<string, unknown> = {
      marks: nextMarks,
      negativeMarks: nextNegMarks,
    }
    if (typeof title === 'string' && title.trim()) updateData.title = title.trim()
    if (description !== undefined) updateData.description = description?.trim() || null
    if (categoryId !== undefined) updateData.categoryId = categoryId || null
    if (topic !== undefined) updateData.topic = topic?.trim() || null
    if (difficulty !== undefined) updateData.difficulty = difficulty
    if (explanation !== undefined) updateData.explanation = explanation?.trim() || null

    await prisma.$transaction(async (tx) => {
      await tx.question.update({
        where: { id },
        data: updateData,
      })

      if (Array.isArray(options) && existing._count.answers === 0) {
        await tx.questionOption.deleteMany({ where: { questionId: id } })
        if (options.length > 0) {
          await tx.questionOption.createMany({
            data: options.map((opt: { text: string; isCorrect?: boolean }, idx: number) => ({
              questionId: id,
              text: String(opt.text ?? ''),
              isCorrect: Boolean(opt.isCorrect),
              order: idx + 1,
            })),
          })
        }
      }

      if (Array.isArray(testCases) && existing._count.answers === 0) {
        await tx.testCase.deleteMany({ where: { questionId: id } })
        if (testCases.length > 0) {
          await tx.testCase.createMany({
            data: testCases.map(
              (tc: { input?: string; expectedOutput?: string; points?: number; isHidden?: boolean }) => ({
                questionId: id,
                input: tc.input ?? '',
                expectedOutput: tc.expectedOutput ?? '',
                points: Math.max(1, Number(tc.points) || 1),
                isHidden: Boolean(tc.isHidden),
              })
            ),
          })
        }
      }

      if (syncAssessments && (marks !== undefined || negativeMarks !== undefined)) {
        await tx.assessmentQuestion.updateMany({
          where: { questionId: id },
          data: { marks: nextMarks, negativeMarks: nextNegMarks },
        })
      }
    })

    const updated = await prisma.question.findUnique({
      where: { id },
      include: {
        options: { orderBy: { order: 'asc' } },
        testCases: true,
        _count: { select: { assessments: true } },
      },
    })

    return NextResponse.json({ question: updated })
  } catch (error) {
    console.error('Update question error:', error)
    return NextResponse.json({ error: 'Failed to update question' }, { status: 500 })
  }
}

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
