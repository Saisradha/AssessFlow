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
      _count: {
        select: {
          questions: true,
          candidateAssignments: true,
          attempts: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ assessments })
}

export async function POST(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      title,
      description,
      duration = 45,
      status = 'DRAFT',
      questionIds = [],
      questionConfigs,
      questionsPerStudent,
      shuffleQuestions = true,
      shuffleOptions = true,
      assignAll = true,
      studentIds = [],
      scheduledStart,
      scheduledEnd,
    } = body

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Assessment title is required' }, { status: 400 })
    }

    const parsedDuration = Math.max(5, Math.min(360, Number(duration) || 45))

    const configList: Array<{ questionId: string; marks?: number; negativeMarks?: number }> =
      Array.isArray(questionConfigs) && questionConfigs.length > 0
        ? questionConfigs
        : (Array.isArray(questionIds) ? questionIds : []).map((qid: string) => ({ questionId: qid }))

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

    const totalMarks =
      resolvedQuestions.reduce((sum, q) => sum + q.marks, 0) || Math.max(10, Number(body.totalMarks) || 100)

    const now = new Date()
    const assessment = await prisma.assessment.create({
      data: {
        organizationId: admin.organizationId,
        title: title.trim(),
        description: description?.trim() || null,
        duration: parsedDuration,
        totalMarks,
        questionsPerStudent:
          questionsPerStudent && Number(questionsPerStudent) > 0
            ? Number(questionsPerStudent)
            : null,
        shuffleQuestions: Boolean(shuffleQuestions),
        shuffleOptions: Boolean(shuffleOptions),
        status,
        scheduledStart: scheduledStart ? new Date(scheduledStart) : status === 'LIVE' ? now : null,
        scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null,
        publishedAt: status === 'LIVE' || status === 'PUBLISHED' ? now : null,
        createdBy: admin.id,
        questions: {
          create: resolvedQuestions.map((q, index) => ({
            questionId: q.questionId,
            order: index + 1,
            marks: q.marks,
            negativeMarks: q.negativeMarks,
          })),
        },
      },
    })

    let targetStudentIds: string[] = studentIds
    if (assignAll) {
      const students = await prisma.student.findMany({
        where: { organizationId: admin.organizationId },
        select: { id: true },
      })
      targetStudentIds = students.map((s) => s.id)
    }

    if (targetStudentIds.length > 0) {
      await prisma.candidateAssignment.createMany({
        data: targetStudentIds.map((studentId) => ({
          assessmentId: assessment.id,
          studentId,
          isActive: true,
        })),
        skipDuplicates: true,
      })
    }

    await prisma.auditLog.create({
      data: {
        adminId: admin.id,
        action: 'CREATE_ASSESSMENT',
        resourceType: 'Assessment',
        resourceId: assessment.id,
        details: `Created "${assessment.title}" (${status}) with ${questions.length} questions and ${targetStudentIds.length} candidates`,
      },
    })

    return NextResponse.json({ assessment }, { status: 201 })
  } catch (error) {
    console.error('Create assessment error:', error)
    return NextResponse.json({ error: 'Failed to create assessment' }, { status: 500 })
  }
}
