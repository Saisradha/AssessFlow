import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { evaluateJavaScriptLocally } from '@/lib/evaluation'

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

  try {
    const body = await request.json()
    const { questionId, code, language = 'javascript' } = body

    if (!questionId || typeof code !== 'string') {
      return NextResponse.json({ error: 'questionId and code are required' }, { status: 400 })
    }

    const [attempt, assessmentQuestion] = await Promise.all([
      prisma.attempt.findFirst({
        where: { assessmentId: id, studentId: student.id, status: 'IN_PROGRESS' },
        select: { id: true },
      }),
      prisma.assessmentQuestion.findUnique({
        where: { assessmentId_questionId: { assessmentId: id, questionId } },
        include: {
          question: {
            include: { testCases: true },
          },
        },
      }),
    ])

    if (!attempt) {
      return NextResponse.json({ error: 'No active in-progress attempt' }, { status: 400 })
    }

    if (!assessmentQuestion) {
      return NextResponse.json({ error: 'Question not part of assessment' }, { status: 404 })
    }

    const testCases = assessmentQuestion.question.testCases
    let passedTests = 0
    const totalTests = testCases.length
    let score = 0
    let sampleDetails: Array<{
      testCaseId: string
      passed: boolean
      input: string | null
      expectedOutput: string | null
      actualOutput: string
      error?: string
    }> = []
    let note: string | undefined

    if (language === 'javascript') {
      const evalResult = evaluateJavaScriptLocally(code, testCases)
      passedTests = evalResult.passedTests
      const totalTcPoints = evalResult.totalPoints
      score =
        totalTcPoints > 0
          ? Math.round((evalResult.earnedPoints / totalTcPoints) * assessmentQuestion.marks)
          : passedTests > 0
            ? assessmentQuestion.marks
            : 0

      // Only expose visible sample test cases to the student during the exam (no hidden cases, no scores)
      sampleDetails = evalResult.details
        .filter((d) => !d.isHidden)
        .map(({ testCaseId, passed, input, expectedOutput, actualOutput, error }) => ({
          testCaseId,
          passed,
          input,
          expectedOutput,
          actualOutput,
          error,
        }))
    } else {
      note = `Code saved in ${language}. Automated sample test runner evaluates JavaScript; other languages are stored for evaluation.`
    }

    await Promise.all([
      prisma.codeSubmission.create({
        data: {
          attemptId: attempt.id,
          questionId,
          code,
          language,
          score,
          passedTests,
          totalTests,
          status: language === 'javascript' ? 'COMPLETED' : 'PENDING',
        },
      }),
      prisma.attempt.update({
        where: { id: attempt.id },
        data: { updatedAt: new Date() },
      }),
    ])

    const samplePassed = sampleDetails.filter((d) => d.passed).length
    const sampleTotal = sampleDetails.length

    // Do NOT return hidden test counts or numeric score to students during the live test
    return NextResponse.json({
      saved: true,
      samplePassed,
      sampleTotal,
      sampleDetails,
      note,
    })
  } catch (error) {
    console.error('Code execution error:', error)
    return NextResponse.json({ error: 'Code evaluation failed' }, { status: 500 })
  }
}
