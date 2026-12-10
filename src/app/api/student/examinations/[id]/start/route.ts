import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { buildStudentPaper } from '@/lib/paper'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const student = await getApiStudent(request)
  if (!student) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const [assignment, assessment] = await Promise.all([
    prisma.candidateAssignment.findUnique({
      where: {
        assessmentId_studentId: { assessmentId: id, studentId: student.id },
      },
    }),
    prisma.assessment.findFirst({
      where: { id, organizationId: student.organizationId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: {
            question: { select: { id: true, type: true, categoryId: true } },
          },
        },
      },
    }),
  ])

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ error: 'Not assigned to this assessment' }, { status: 403 })
  }

  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const outcome = await prisma.$transaction(async tx => {
    // Serialize paper reservations for this assessment, including concurrent starts.
    await tx.$queryRaw`SELECT id FROM "Assessment" WHERE id = ${id} FOR UPDATE`
    const current = await tx.assessment.findUniqueOrThrow({where: {id}})
    const old = await tx.attempt.findFirst({where: {assessmentId: id, studentId: student.id}})
    if (current.status !== 'LIVE') return {error: 'This assessment is closed.'}
    if (old && !['IN_PROGRESS','NOT_STARTED'].includes(old.status)) return {error: 'Attempt already submitted.'}
    if (old?.assignedQuestionIds && old.status === 'IN_PROGRESS') return {attempt: old}
    const previous = await tx.attempt.findMany({
      where: {assessmentId: id, assignedQuestionIds: {not: null}},
      orderBy: [{startedAt: 'asc'}, {id: 'asc'}],
      select: {assignedQuestionIds: true},
    })
    const cohort = previous.slice(previous.length - previous.length % 10)
    const uses = new Map<string, number>()
    for (const member of cohort) {
      for (const qid of JSON.parse(member.assignedQuestionIds!) as string[]) uses.set(qid, (uses.get(qid) ?? 0) + 1)
    }
    const pool = assessment.questions
    const count = current.questionsPerStudent ?? pool.length
    const candidates = buildStudentPaper(pool, {
      assessmentId: id, studentId: student.id, shuffleQuestions: current.shuffleQuestions,
    }).filter(q => (uses.get(q.questionId) ?? 0) < 2)
    candidates.sort((a,b) => (uses.get(a.questionId) ?? 0) - (uses.get(b.questionId) ?? 0))
    if (count < 1 || candidates.length < count) return {error: 'Insufficient unused questions. Ask the administrator to expand the pool or reduce the paper size.'}
    const codingTarget = Math.max(1, Math.round(count * 0.2))
    const preferred = candidates.filter(q => q.question.type === 'PROGRAMMING').slice(0, codingTarget)
    const priority = new Set(preferred.map(q => q.questionId))
    candidates.sort((a,b) => (uses.get(a.questionId) ?? 0) - (uses.get(b.questionId) ?? 0) ||
      Number(priority.has(b.questionId)) - Number(priority.has(a.questionId)))
    const paper = candidates.slice(0,count).sort((a,b) => Number(a.question.type === 'PROGRAMMING') - Number(b.question.type === 'PROGRAMMING'))
    const data = { startedAt: old?.startedAt ?? new Date(), timeRemaining: current.duration * 60,
      status: 'IN_PROGRESS' as const, assignedQuestionIds: JSON.stringify(paper.map(q => q.questionId)) }
    const attempt = old ? await tx.attempt.update({where: {id: old.id}, data}) :
      await tx.attempt.create({data: {...data, assessmentId: id, studentId: student.id}})
    return {attempt}
  })
  if (!outcome.attempt) return NextResponse.json({error: outcome.error}, {status: 409})
  const {attempt} = outcome

  const elapsed = attempt.startedAt
    ? Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)
    : 0
  const serverRemainingSeconds = Math.max(0, assessment.duration * 60 - elapsed)

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt,
      serverRemainingSeconds,
    },
  })
}
