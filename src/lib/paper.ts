import crypto from 'node:crypto'

function createSeededRng(seedString: string) {
  let state = crypto.createHash('sha256').update(seedString).digest().readUInt32BE(0) || 1
  return () => {
    // Mulberry32 PRNG
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function deterministicShuffle<T>(items: T[], seedString: string): T[] {
  const arr = [...items]
  const rand = createSeededRng(seedString)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export interface PoolQuestionRef {
  questionId: string
  order: number
  marks: number
  negativeMarks: number
  question: {
    id: string
    type: string
    categoryId: string | null
  }
}

/**
 * Deterministically picks and orders a unique question set per (assessmentId, studentId).
 * If `existingAssignedJson` is present on the Attempt, preserves that exact paper.
 */
export function buildStudentPaper<T extends PoolQuestionRef>(
  pool: T[],
  options: {
    assessmentId: string
    studentId: string
    questionsPerStudent?: number | null
    shuffleQuestions?: boolean
    existingAssignedJson?: string | null
  }
): T[] {
  const poolMap = new Map(pool.map((item) => [item.questionId, item]))

  if (options.existingAssignedJson) {
    try {
      const ids: string[] = JSON.parse(options.existingAssignedJson)
      if (Array.isArray(ids) && ids.length > 0) {
        const resolved = ids.map((id) => poolMap.get(id)).filter((x): x is T => Boolean(x))
        if (resolved.length > 0) return resolved
      }
    } catch {
      // fall through to deterministic generation
    }
  }

  const seed = `${options.assessmentId}:${options.studentId}`
  const targetCount =
    options.questionsPerStudent && options.questionsPerStudent > 0
      ? Math.min(options.questionsPerStudent, pool.length)
      : pool.length

  const isCoding = (q: T) =>
    q.question.type === 'PROGRAMMING' || q.question.type === 'SQL' || q.question.type === 'DEBUGGING'

  if (targetCount < pool.length) {
    const codingPool = deterministicShuffle(pool.filter(isCoding), `${seed}:coding`)
    const nonCodingPool = deterministicShuffle(pool.filter((q) => !isCoding(q)), `${seed}:theory`)

    let desiredCoding = codingPool.length > 0 ? Math.min(codingPool.length, Math.max(1, Math.round(targetCount * 0.2))) : 0
    if (targetCount - desiredCoding > nonCodingPool.length) {
      desiredCoding = Math.min(codingPool.length, targetCount - nonCodingPool.length)
    }
    const desiredTheory = Math.min(nonCodingPool.length, targetCount - desiredCoding)

    const pickedTheory = nonCodingPool.slice(0, desiredTheory)
    const pickedCoding = codingPool.slice(0, desiredCoding)

    return [...pickedTheory, ...pickedCoding]
  }

  if (options.shuffleQuestions !== false) {
    const theory = deterministicShuffle(pool.filter((q) => !isCoding(q)), `${seed}:theory`)
    const coding = deterministicShuffle(pool.filter(isCoding), `${seed}:coding`)
    return [...theory, ...coding]
  }

  return [...pool].sort((a, b) => a.order - b.order)
}

export function shuffleQuestionOptions<T>(
  opts: T[],
  questionType: string,
  seedString: string,
  enabled: boolean
): T[] {
  if (!enabled || (questionType !== 'MCQ_SINGLE' && questionType !== 'MCQ_MULTIPLE')) {
    return opts
  }
  return deterministicShuffle(opts, seedString)
}
