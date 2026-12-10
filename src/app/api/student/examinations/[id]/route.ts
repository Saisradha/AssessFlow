import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { buildStudentPaper, shuffleQuestionOptions } from '@/lib/paper'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const student = await getApiStudent(request)
  if (!student) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params

  const assignment = await prisma.candidateAssignment.findUnique({
    where: {
      assessmentId_studentId: {
        assessmentId: id,
        studentId: student.id,
      },
    },
  })

  if (!assignment || !assignment.isActive) {
    return NextResponse.json({ error: 'You are not assigned to this assessment' }, { status: 403 })
  }

  const assessment = await prisma.assessment.findFirst({
    where: { id, organizationId: student.organizationId },
    include: {
      questions: {
        orderBy: { order: 'asc' },
        include: {
          question: {
            include: {
              options: {
                orderBy: { order: 'asc' },
                select: { id: true, text: true, order: true },
              },
              testCases: {
                where: { isHidden: false },
                select: { id: true, input: true, expectedOutput: true, points: true },
              },
            },
          },
        },
      },
      announcements: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  })

  if (!assessment) {
    return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
  }

  const attempt = await prisma.attempt.findFirst({
    where: { assessmentId: id, studentId: student.id },
    include: {
      answers: { orderBy: { version: 'desc' } },
      codeSubmissions: {
        orderBy: { submittedAt: 'desc' },
        select: {
          questionId: true,
          code: true,
          language: true,
          submittedAt: true,
        },
      },
      _count: {
        select: { proctoringEvents: true },
      },
    },
  })

  const studentPaper = buildStudentPaper(assessment.questions, {
    assessmentId: assessment.id,
    studentId: student.id,
    questionsPerStudent: assessment.questionsPerStudent,
    shuffleQuestions: assessment.shuffleQuestions,
    existingAssignedJson: attempt?.assignedQuestionIds,
  })

  const paperTotalMarks = studentPaper.reduce((sum, aq) => sum + aq.marks, 0)

  let serverRemainingSeconds = assessment.duration * 60
  if (attempt?.status === 'IN_PROGRESS' && attempt.startedAt) {
    const elapsed = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)
    serverRemainingSeconds = Math.max(0, assessment.duration * 60 - elapsed)
  } else if (attempt?.status === 'COMPLETED' || attempt?.status === 'FINALIZED') {
    serverRemainingSeconds = 0
  }

  return NextResponse.json({
    student: {
      name: student.name,
      rollNumber: student.rollNumber,
      branch: student.branch,
    },
    assessment: {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      duration: assessment.duration,
      totalMarks: paperTotalMarks || assessment.totalMarks,
      status: assessment.status,
      questionCount: studentPaper.length,
      questions: (attempt?.status === 'IN_PROGRESS' ? studentPaper : []).map((aq, index) => ({
        id: aq.question.id, type: aq.question.type, title: aq.question.title,
        description: aq.question.description, difficulty: aq.question.difficulty,
        topic: aq.question.topic, categoryId: aq.question.categoryId, testCases: aq.question.testCases,
        options: shuffleQuestionOptions(
          aq.question.type === 'NUMERICAL' ? [] : aq.question.options,
          aq.question.type,
          `${assessment.id}:${student.id}:${aq.question.id}`,
          assessment.shuffleOptions
        ),
        order: index + 1,
        marks: aq.marks,
        negativeMarks: aq.negativeMarks,
      })),
      announcements: assessment.announcements,
    },
    attempt: attempt
      ? {
          id: attempt.id,
          status: attempt.status,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          serverRemainingSeconds,
          proctoringCount: attempt._count.proctoringEvents,
          answers: attempt.answers,
          codeSubmissions: attempt.codeSubmissions,
        }
      : null,
  })
}
