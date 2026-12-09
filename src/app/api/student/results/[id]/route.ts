import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { parseSelectedMultipleIds } from '@/lib/evaluation'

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

  const attempt = await prisma.attempt.findFirst({
    where: { assessmentId: id, studentId: student.id },
    include: {
      result: true,
      answers: { orderBy: { version: 'desc' } },
      codeSubmissions: { orderBy: { submittedAt: 'desc' } },
      assessment: {
        include: {
          questions: {
            orderBy: { order: 'asc' },
            include: {
              question: {
                include: { options: { orderBy: { order: 'asc' } } },
              },
            },
          },
        },
      },
    },
  })

  if (!attempt || (attempt.status !== 'COMPLETED' && attempt.status !== 'FINALIZED')) {
    return NextResponse.json({ error: 'Completed submission not found' }, { status: 404 })
  }

  let assignedIds: string[] | null = null
  if (attempt.assignedQuestionIds) {
    try {
      const arr = JSON.parse(attempt.assignedQuestionIds)
      if (Array.isArray(arr) && arr.length > 0) {
        assignedIds = arr.map(String)
      }
    } catch {
      assignedIds = null
    }
  }

  const assignedQuestions = assignedIds
    ? assignedIds
        .map((qId) => attempt.assessment.questions.find((aq) => aq.questionId === qId))
        .filter((x): x is (typeof attempt.assessment.questions)[number] => Boolean(x))
    : attempt.assessment.questions

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]))
  const codeMap = new Map<string, (typeof attempt.codeSubmissions)[number]>()
  for (const sub of attempt.codeSubmissions) {
    const prev = codeMap.get(sub.questionId)
    if (!prev || sub.score > prev.score) {
      codeMap.set(sub.questionId, sub)
    }
  }

  const answeredCount = assignedQuestions.filter((aq) => {
    const q = aq.question
    if (q.type === 'PROGRAMMING' || q.type === 'SQL' || q.type === 'DEBUGGING') {
      return codeMap.has(q.id)
    }
    const ans = answerMap.get(q.id)
    return Boolean(ans?.selectedOptionId || (ans?.answerText && ans.answerText.trim()))
  }).length

  const resultsPublished = attempt.assessment.status === 'RESULTS_PUBLISHED'

  if (!resultsPublished) {
    // Strictly hide scores, ranks, and answer keys until administrator publishes results
    return NextResponse.json({
      resultsPublished: false,
      student: {
        name: student.name,
        rollNumber: student.rollNumber,
      },
      assessment: {
        id: attempt.assessment.id,
        title: attempt.assessment.title,
        duration: attempt.assessment.duration,
        status: attempt.assessment.status,
      },
      attempt: {
        id: attempt.id,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        answeredCount,
        totalQuestions: assignedQuestions.length,
      },
    })
  }

  const paperTotalMarks = assignedQuestions.reduce((sum, aq) => sum + aq.marks, 0) || attempt.assessment.totalMarks

  const breakdown = assignedQuestions.map((aq, index) => {
    const q = aq.question
    const ans = answerMap.get(q.id)
    const codeSub = codeMap.get(q.id)
    let isCorrect = false
    let studentAnswerText = 'Not answered'
    let correctAnswerText = ''

    if (q.type === 'MCQ_SINGLE' || q.type === 'TRUE_FALSE') {
      const chosen = q.options.find((o) => o.id === ans?.selectedOptionId)
      const correct = q.options.find((o) => o.isCorrect)
      studentAnswerText = chosen?.text ?? 'Not answered'
      correctAnswerText = correct?.text ?? ''
      isCorrect = Boolean(chosen?.isCorrect)
    } else if (q.type === 'MCQ_MULTIPLE') {
      const selectedIds = parseSelectedMultipleIds(ans?.answerText)
      const correctOpts = q.options.filter((o) => o.isCorrect)
      const chosenOpts = q.options.filter((o) => selectedIds.includes(o.id))
      studentAnswerText = chosenOpts.length > 0 ? chosenOpts.map((o) => o.text).join(', ') : 'Not answered'
      correctAnswerText = correctOpts.map((o) => o.text).join(', ')
      isCorrect =
        selectedIds.length === correctOpts.length &&
        correctOpts.every((o) => selectedIds.includes(o.id))
    } else if (q.type === 'NUMERICAL') {
      const correct = q.options.find((o) => o.isCorrect)?.text ?? ''
      studentAnswerText = ans?.answerText?.trim() || 'Not answered'
      correctAnswerText = correct
      isCorrect =
        studentAnswerText !== 'Not answered' &&
        Math.abs(Number(studentAnswerText) - Number(correct)) < 1e-6
    } else if (q.type === 'PROGRAMMING' || q.type === 'SQL' || q.type === 'DEBUGGING') {
      studentAnswerText = codeSub
        ? `${codeSub.passedTests}/${codeSub.totalTests} test cases passed (${codeSub.score}/${aq.marks} marks)`
        : 'No code submitted'
      correctAnswerText = 'All test cases passed'
      isCorrect = Boolean(codeSub && codeSub.score >= aq.marks)
    }

    return {
      questionId: q.id,
      order: index + 1,
      title: q.title,
      type: q.type,
      marks: aq.marks,
      explanation: q.explanation,
      studentAnswerText,
      correctAnswerText,
      isCorrect,
    }
  })

  return NextResponse.json({
    resultsPublished: true,
    student: {
      name: student.name,
      rollNumber: student.rollNumber,
    },
    assessment: {
      id: attempt.assessment.id,
      title: attempt.assessment.title,
      totalMarks: paperTotalMarks,
      duration: attempt.assessment.duration,
      status: attempt.assessment.status,
    },
    attempt: {
      id: attempt.id,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      score: attempt.score,
      percentage: attempt.percentage,
      answeredCount,
      totalQuestions: assignedQuestions.length,
    },
    result: attempt.result,
    breakdown,
  })
}
