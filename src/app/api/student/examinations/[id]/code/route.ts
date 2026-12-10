import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiStudent } from '@/lib/session'
import { runSandboxCases } from '@/lib/sandbox-runner'
import { runCase } from '@/lib/code-runner'
export const maxDuration = 60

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
        select: { id: true, assignedQuestionIds: true, startedAt:true, assessment:{select:{status:true,duration:true}} },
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

    const testCases = assessmentQuestion.question.testCases.sort((a,b)=>Number(a.isHidden)-Number(b.isHidden))
    if (!['javascript','python','java','c','cpp','csharp'].includes(language) || code.length > 32000 || !testCases.length ||
        !attempt.startedAt || attempt.assessment.status !== 'LIVE' || Date.now() >= attempt.startedAt.getTime() + attempt.assessment.duration * 60000 ||
        (attempt.assignedQuestionIds && !JSON.parse(attempt.assignedQuestionIds).includes(questionId))) {
      return NextResponse.json({error:'Unavailable question, language, or test cases.'}, {status:400})
    }
    const inputs = testCases.map(tc=>tc.input ?? '')
    const snapshotId = process.env.COMPILER_SNAPSHOT_ID
    const outputs = snapshotId ? await runSandboxCases(snapshotId,language,code,inputs)
      : await Promise.all(inputs.map(input=>runCase(language,code,input)))
    const details = testCases.map((tc,index) => {
      const result = outputs[index]
      return {testCaseId:tc.id, input:tc.input, expectedOutput:tc.expectedOutput,
        passed:!result.error && result.actualOutput === (tc.expectedOutput ?? '').trim(),
        ...result, points:tc.points, isHidden:tc.isHidden}
    })
    const passedTests = details.filter(d => d.passed).length
    const totalTests = details.length
    const possible = details.reduce((sum,d) => sum+d.points,0)
    const earned = details.reduce((sum,d) => sum+(d.passed ? d.points : 0),0)
    const score = possible ? Math.round(earned * assessmentQuestion.marks / possible) : 0
    const sampleDetails = details.filter(d => !d.isHidden)
    const stillOpen = await prisma.attempt.findFirst({where:{id:attempt.id,status:'IN_PROGRESS'}})
    if (!stillOpen) return NextResponse.json({error:'Exam has ended'}, {status:409})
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
          status: 'COMPLETED',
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

    })
  } catch (error) {
    console.error('Code execution error:', error)
    return NextResponse.json({ error: 'The compiler service is busy. Your code draft is preserved. Please run it again.' }, { status: 503 })
  }
}
