import { prisma } from './db'
import vm from 'node:vm'

/**
 * Safely evaluates a JavaScript solution against test cases in a short-lived VM context.
 */
export function evaluateJavaScriptLocally(
  code: string,
  testCases: Array<{ id: string; input: string | null; expectedOutput: string | null; points: number; isHidden: boolean }>
) {
  let passedTests = 0
  let earnedPoints = 0
  const totalPoints = testCases.reduce((sum, tc) => sum + tc.points, 0)
  const details: Array<{
    testCaseId: string
    passed: boolean
    isHidden: boolean
    input: string | null
    expectedOutput: string | null
    actualOutput: string
    error?: string
  }> = []

  for (const tc of testCases) {
    const rawInput = tc.input ?? ''
    const expected = (tc.expectedOutput ?? '').trim()
    let actualOutput = ''
    let error: string | undefined
    let passed = false

    try {
      const logs: string[] = []
      const sandbox = {
        input: rawInput,
        console: {
          log: (...args: unknown[]) => {
            logs.push(args.map((a) => String(a)).join(' '))
          },
        },
        __result: undefined as unknown,
      }

      const wrappedCode = `
        "use strict";
        ${code}
        if (typeof solve === 'function') {
          __result = solve(input);
        } else if (typeof main === 'function') {
          __result = main(input);
        }
      `

      const script = new vm.Script(wrappedCode)
      const context = vm.createContext(sandbox)
      script.runInContext(context, { timeout: 1000 })

      if (sandbox.__result !== undefined && sandbox.__result !== null) {
        actualOutput = String(sandbox.__result).trim()
      } else {
        actualOutput = logs.join('\n').trim()
      }

      passed = actualOutput === expected
      if (passed) {
        passedTests++
        earnedPoints += tc.points
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Runtime error'
    }

    details.push({
      testCaseId: tc.id,
      passed,
      isHidden: tc.isHidden,
      input: tc.isHidden ? null : rawInput,
      expectedOutput: tc.isHidden ? null : expected,
      actualOutput: tc.isHidden ? (passed ? 'Passed' : 'Failed') : actualOutput,
      error,
    })
  }

  return {
    passedTests,
    totalTests: testCases.length,
    earnedPoints,
    totalPoints,
    details,
  }
}

export function parseSelectedMultipleIds(answerText: string | null | undefined): string[] {
  if (!answerText) return []
  try {
    const parsed = JSON.parse(answerText)
    if (Array.isArray(parsed)) {
      return parsed.map(String)
    }
  } catch {
    // fallback if comma-separated
  }
  return answerText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/**
 * Evaluates an attempt against only the questions assigned to that student's paper,
 * persists Result, and recalculates ranks in a single SQL statement.
 */
export async function finalizeAndEvaluateAttempt(attemptId: string) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      assessment: {
        include: {
          questions: {
            include: {
              question: {
                include: {
                  options: true,
                },
              },
            },
            orderBy: { order: 'asc' },
          },
        },
      },
      answers: {
        orderBy: { version: 'desc' },
      },
      codeSubmissions: {
        orderBy: { submittedAt: 'desc' },
      },
    },
  })

  if (!attempt) {
    throw new Error('Attempt not found')
  }

  let assignedIdsSet: Set<string> | null = null
  if (attempt.assignedQuestionIds) {
    try {
      const arr = JSON.parse(attempt.assignedQuestionIds)
      if (Array.isArray(arr) && arr.length > 0) {
        assignedIdsSet = new Set(arr.map(String))
      }
    } catch {
      assignedIdsSet = null
    }
  }

  const gradedQuestions = assignedIdsSet
    ? attempt.assessment.questions.filter((aq) => assignedIdsSet!.has(aq.questionId))
    : attempt.assessment.questions

  const latestAnswerMap = new Map<string, (typeof attempt.answers)[number]>()
  for (const ans of attempt.answers) {
    if (!latestAnswerMap.has(ans.questionId)) {
      latestAnswerMap.set(ans.questionId, ans)
    }
  }

  const bestCodeScoreMap = new Map<string, number>()
  for (const sub of attempt.codeSubmissions) {
    const prev = bestCodeScoreMap.get(sub.questionId) ?? 0
    if (sub.score > prev) {
      bestCodeScoreMap.set(sub.questionId, sub.score)
    }
  }

  let rawScore = 0
  let totalPossible = 0

  for (const aq of gradedQuestions) {
    const q = aq.question
    const maxMarks = aq.marks
    const negMarks = aq.negativeMarks
    totalPossible += maxMarks

    const ans = latestAnswerMap.get(q.id)

    if (q.type === 'MCQ_SINGLE' || q.type === 'TRUE_FALSE') {
      if (ans?.selectedOptionId) {
        const chosen = q.options.find((o) => o.id === ans.selectedOptionId)
        if (chosen?.isCorrect) {
          rawScore += maxMarks
        } else if (chosen) {
          rawScore -= negMarks
        }
      }
    } else if (q.type === 'MCQ_MULTIPLE') {
      const selectedIds = parseSelectedMultipleIds(ans?.answerText)
      if (selectedIds.length > 0) {
        const correctIds = q.options.filter((o) => o.isCorrect).map((o) => o.id)
        const isExactMatch =
          selectedIds.length === correctIds.length &&
          correctIds.every((id) => selectedIds.includes(id))
        if (isExactMatch) {
          rawScore += maxMarks
        } else {
          rawScore -= negMarks
        }
      }
    } else if (q.type === 'NUMERICAL') {
      const submitted = ans?.answerText?.trim()
      if (submitted) {
        const expected = q.options.find((o) => o.isCorrect)?.text?.trim()
        if (expected !== undefined) {
          const numSub = Number(submitted)
          const numExp = Number(expected)
          const matches =
            !Number.isNaN(numSub) && !Number.isNaN(numExp)
              ? Math.abs(numSub - numExp) < 1e-6
              : submitted.toLowerCase() === expected.toLowerCase()
          if (matches) {
            rawScore += maxMarks
          } else {
            rawScore -= negMarks
          }
        }
      }
    } else if (q.type === 'PROGRAMMING' || q.type === 'SQL' || q.type === 'DEBUGGING') {
      const bestScore = bestCodeScoreMap.get(q.id) ?? 0
      rawScore += Math.min(bestScore, maxMarks)
    }
  }

  rawScore = Math.max(0, rawScore)
  const effectiveTotal = totalPossible > 0 ? totalPossible : attempt.assessment.totalMarks
  const percentage = effectiveTotal > 0 ? Math.round((rawScore / effectiveTotal) * 1000) / 10 : 0
  const qualified = percentage >= 40
  const now = new Date()

  await prisma.$transaction(async (tx) => {
    await tx.attempt.update({
      where: { id: attemptId },
      data: {
        status: 'COMPLETED',
        submittedAt: attempt.submittedAt ?? now,
        endedAt: attempt.endedAt ?? now,
        timeRemaining: 0,
        score: rawScore,
        percentage,
        isFinalized: true,
      },
    })

    await tx.result.upsert({
      where: { attemptId },
      create: {
        attemptId,
        rawScore,
        percentage,
        qualified,
      },
      update: {
        rawScore,
        percentage,
        qualified,
      },
    })
  })

  // Single fast SQL statement to update ranks for this assessment
  await prisma.$executeRaw`
    UPDATE "Result" r
    SET "rank" = sub.r_num
    FROM (
      SELECT r2."id", ROW_NUMBER() OVER (ORDER BY r2."rawScore" DESC, r2."updatedAt" ASC) AS r_num
      FROM "Result" r2
      INNER JOIN "Attempt" a ON a."id" = r2."attemptId"
      WHERE a."assessmentId" = ${attempt.assessmentId}
    ) sub
    WHERE r."id" = sub."id"
  `

  return {
    rawScore,
    percentage,
    qualified,
    totalPossible: effectiveTotal,
    answeredCount: latestAnswerMap.size + bestCodeScoreMap.size,
    totalQuestions: gradedQuestions.length,
    submittedAt: now.toISOString(),
  }
}
