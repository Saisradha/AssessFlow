import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'
import { finalizeAndEvaluateAttempt } from '@/lib/evaluation'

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
    include: {
      questions: {
        include: {
          question: {
            include: { options: true, testCases: true },
          },
        },
        orderBy: { order: 'asc' },
      },
      candidateAssignments: {
        include: {
          student: {
            select: { id: true, rollNumber: true, name: true, email: true, branch: true, section: true },
          },
        },
        orderBy: { assignedAt: 'desc' },
      },
      announcements: {
        orderBy: { createdAt: 'desc' },
      },
      _count: {
        select: { attempts: true },
      },
    },
  })

  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  return NextResponse.json({ assessment })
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

  const existing = await prisma.assessment.findFirst({
    where: { id, organizationId: admin.organizationId },
  })
  if (!existing) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const {
      title,
      description,
      duration,
      status,
      questionIds,
      questionConfigs,
      questionsPerStudent,
      shuffleQuestions,
      shuffleOptions,
      assignAll,
      studentIds,
    } = body

    if (Array.isArray(questionConfigs) || Array.isArray(questionIds)) {
      const configList: Array<{ questionId: string; marks?: number; negativeMarks?: number }> =
        Array.isArray(questionConfigs)
          ? questionConfigs
          : (questionIds as string[]).map((qid) => ({ questionId: qid }))

      const targetIds = configList.map((c) => c.questionId)
      const questions = targetIds.length
        ? await prisma.question.findMany({
            where: { id: { in: targetIds } },
          })
        : []

      const questionMap = new Map(questions.map((q) => [q.id, q]))
      const resolvedQuestions = configList
        .map((cfg) => {
          const q = questionMap.get(cfg.questionId)
          if (!q) return null
          return {
            questionId: q.id,
            marks: cfg.marks !== undefined ? Math.max(1, Number(cfg.marks) || 1) : q.marks,
            negativeMarks:
              cfg.negativeMarks !== undefined ? Math.max(0, Number(cfg.negativeMarks) || 0) : q.negativeMarks,
          }
        })
        .filter((x): x is { questionId: string; marks: number; negativeMarks: number } => Boolean(x))

      await prisma.assessmentQuestion.deleteMany({ where: { assessmentId: id } })
      if (resolvedQuestions.length > 0) {
        await prisma.assessmentQuestion.createMany({
          data: resolvedQuestions.map((q, index) => ({
            assessmentId: id,
            questionId: q.questionId,
            order: index + 1,
            marks: q.marks,
            negativeMarks: q.negativeMarks,
          })),
        })
      }

      const computedMarks = resolvedQuestions.reduce((sum, q) => sum + q.marks, 0)
      await prisma.assessment.update({
        where: { id },
        data: { totalMarks: computedMarks },
      })
    }

    if (assignAll) {
      const allStudents = await prisma.student.findMany({
        where: { organizationId: admin.organizationId },
        select: { id: true },
      })
      if (allStudents.length > 0) {
        await prisma.candidateAssignment.createMany({
          data: allStudents.map((s) => ({
            assessmentId: id,
            studentId: s.id,
            isActive: true,
          })),
          skipDuplicates: true,
        })
      }
    } else if (Array.isArray(studentIds)) {
      await prisma.candidateAssignment.deleteMany({ where: { assessmentId: id } })
      if (studentIds.length > 0) {
        await prisma.candidateAssignment.createMany({
          data: studentIds.map((studentId: string) => ({
            assessmentId: id,
            studentId,
            isActive: true,
          })),
          skipDuplicates: true,
        })
      }
    }

    const updateData: Record<string, unknown> = {}
    if (typeof title === 'string' && title.trim()) updateData.title = title.trim()
    if (typeof description === 'string') updateData.description = description.trim() || null
    if (duration !== undefined) updateData.duration = Math.max(5, Number(duration) || existing.duration)
    if (questionsPerStudent !== undefined) {
      updateData.questionsPerStudent =
        questionsPerStudent && Number(questionsPerStudent) > 0 ? Number(questionsPerStudent) : null
    }
    if (typeof shuffleQuestions === 'boolean') updateData.shuffleQuestions = shuffleQuestions
    if (typeof shuffleOptions === 'boolean') updateData.shuffleOptions = shuffleOptions
    if (status !== undefined) {
      updateData.status = status
      if (status === 'LIVE' && !existing.publishedAt) {
        updateData.publishedAt = new Date()
      }
      if (status === 'LIVE' && !existing.scheduledStart) {
        updateData.scheduledStart = new Date()
      }
    }

    const updated = await prisma.assessment.update({
      where: { id },
      data: updateData,
    })

    // When admin ends an assessment or publishes results, finalize any still-in-progress attempts
    if (status === 'ENDED' || status === 'RESULTS_PUBLISHED') {
      const openAttempts = await prisma.attempt.findMany({
        where: { assessmentId: id, status: 'IN_PROGRESS' },
        select: { id: true },
      })
      for (const att of openAttempts) {
        await finalizeAndEvaluateAttempt(att.id)
      }
    }

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        action: 'UPDATE_ASSESSMENT',
        resourceType: 'Assessment',
        resourceId: id,
        details: `Updated assessment "${updated.title}" (status: ${updated.status})`,
      },
    })

    return NextResponse.json({ assessment: updated })
  } catch (error) {
    console.error('Update assessment error:', error)
    return NextResponse.json({ error: 'Failed to update assessment' }, { status: 500 })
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

  const existing = await prisma.assessment.findFirst({
    where: { id, organizationId: admin.organizationId },
    include: { _count: { select: { attempts: true } } },
  })
  if (!existing) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  if (existing._count.attempts > 0) {
    return NextResponse.json(
      { error: 'Cannot delete an assessment that already has candidate attempts. Archive or end it instead.' },
      { status: 400 }
    )
  }

  await prisma.$transaction([
    prisma.announcement.deleteMany({ where: { assessmentId: id } }),
    prisma.candidateAssignment.deleteMany({ where: { assessmentId: id } }),
    prisma.assessmentQuestion.deleteMany({ where: { assessmentId: id } }),
    prisma.assessment.delete({ where: { id } }),
  ])

  return NextResponse.json({ success: true })
}
