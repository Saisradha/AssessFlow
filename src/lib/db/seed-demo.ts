import {additionalQuestions} from './additional-questions'
import { prisma } from '@/lib/db'

export const BANK_QUESTIONS = [
  ...additionalQuestions,
  // --- DATA STRUCTURES & ALGORITHMS ---
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Master Theorem Recurrence',
    description: 'What is the tight asymptotic bound for the recurrence T(n) = 2T(n/2) + n log n?',
    categoryId: 'dsa',
    topic: 'Algorithms & Complexity',
    difficulty: 'HARD' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'By the extended Master Theorem (Case 2b), T(n) = Theta(n log^2 n).',
    options: [
      { text: 'Θ(n log n)', isCorrect: false, order: 1 },
      { text: 'Θ(n log² n)', isCorrect: true, order: 2 },
      { text: 'Θ(n²)', isCorrect: false, order: 3 },
      { text: 'Θ(n √n)', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Build-Heap Time Complexity',
    description: 'What is the worst-case time complexity of building a binary max-heap from an unsorted array of n elements using Floyd’s bottom-up algorithm?',
    categoryId: 'dsa',
    topic: 'Heaps & Priority Queues',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'Most nodes are near the leaves with small heights; summing h/2^(h+1) yields O(n).',
    options: [
      { text: 'O(n)', isCorrect: true, order: 1 },
      { text: 'O(n log n)', isCorrect: false, order: 2 },
      { text: 'O(log n)', isCorrect: false, order: 3 },
      { text: 'O(n²)', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'MCQ_MULTIPLE' as const,
    title: 'Graph Algorithms & Shortest Paths',
    description: 'Which of the following statements are ALWAYS true for directed weighted graphs?',
    categoryId: 'dsa',
    topic: 'Graph Theory',
    difficulty: 'HARD' as const,
    marks: 6,
    negativeMarks: 0,
    explanation: 'Bellman-Ford detects negative cycles, and DAG shortest path runs in O(V+E) via topological sort.',
    options: [
      { text: 'Bellman-Ford can detect negative-weight cycles reachable from the source', isCorrect: true, order: 1 },
      { text: 'Dijkstra’s algorithm always works correctly when negative edge weights exist without cycles', isCorrect: false, order: 2 },
      { text: 'Shortest paths in a DAG can be computed in O(V + E) time using topological order', isCorrect: true, order: 3 },
      { text: 'BFS always finds minimum-weight paths in positively weighted graphs', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'NUMERICAL' as const,
    title: 'Minimum Comparisons in Binary Search',
    description: 'In the worst case, how many comparisons are needed to determine if a key exists in a sorted array of 1024 distinct elements using standard binary search (1 comparison per probe)?',
    categoryId: 'dsa',
    topic: 'Searching',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 0,
    explanation: 'floor(log2(1024)) + 1 = 11 probes.',
    options: [{ text: '11', isCorrect: true, order: 1 }],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Amortized Cost of Dynamic Array',
    description: 'If a dynamic array doubles its capacity whenever it is full, what is the amortized time complexity of n consecutive append operations starting from an empty array?',
    categoryId: 'dsa',
    topic: 'Amortized Analysis',
    difficulty: 'EASY' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'Each append takes O(1) amortized time, so n appends take O(n) total time.',
    options: [
      { text: 'O(1) per append, O(n) total', isCorrect: true, order: 1 },
      { text: 'O(log n) per append, O(n log n) total', isCorrect: false, order: 2 },
      { text: 'O(n) per append, O(n²) total', isCorrect: false, order: 3 },
      { text: 'O(√n) per append', isCorrect: false, order: 4 },
    ],
  },

  // --- OPERATING SYSTEMS ---
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Deadlock Coffman Conditions',
    description: 'Which of the following is NOT one of the four necessary conditions for a resource deadlock?',
    categoryId: 'os',
    topic: 'Deadlocks',
    difficulty: 'EASY' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'Deadlock requires Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.',
    options: [
      { text: 'Mutual Exclusion', isCorrect: false, order: 1 },
      { text: 'Circular Wait', isCorrect: false, order: 2 },
      { text: 'Preemption Allowed', isCorrect: true, order: 3 },
      { text: 'Hold and Wait', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Belady’s Anomaly in Page Replacement',
    description: 'Which page replacement policy can exhibit Belady’s Anomaly (more page faults when allocated more physical frames)?',
    categoryId: 'os',
    topic: 'Virtual Memory',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'FIFO is not a stack algorithm and can suffer Belady’s Anomaly; LRU and Optimal never do.',
    options: [
      { text: 'LRU (Least Recently Used)', isCorrect: false, order: 1 },
      { text: 'Optimal Page Replacement', isCorrect: false, order: 2 },
      { text: 'FIFO (First-In, First-Out)', isCorrect: true, order: 3 },
      { text: 'LFU with stack property', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'NUMERICAL' as const,
    title: 'Effective Memory Access Time (EMAT)',
    description: 'A system has a TLB hit ratio of 80%. TLB lookup takes 10 ns and main memory access takes 100 ns. Assuming a single-level page table, what is the Effective Memory Access Time (in ns)?',
    categoryId: 'os',
    topic: 'Memory Management',
    difficulty: 'HARD' as const,
    marks: 5,
    negativeMarks: 0,
    explanation: 'EMAT = 0.8*(10+100) + 0.2*(10+100+100) = 88 + 42 = 130 ns.',
    options: [{ text: '130', isCorrect: true, order: 1 }],
  },

  // --- DBMS & SQL ---
  {
    type: 'MCQ_MULTIPLE' as const,
    title: 'ACID Properties in Transactions',
    description: 'Select all properties guaranteed by ACID-compliant relational database transactions.',
    categoryId: 'dbms',
    topic: 'Transactions & Concurrency',
    difficulty: 'MEDIUM' as const,
    marks: 6,
    negativeMarks: 0,
    explanation: 'ACID stands for Atomicity, Consistency, Isolation, Durability.',
    options: [
      { text: 'Atomicity', isCorrect: true, order: 1 },
      { text: 'Horizontal Scalability', isCorrect: false, order: 2 },
      { text: 'Isolation', isCorrect: true, order: 3 },
      { text: 'Durability', isCorrect: true, order: 4 },
    ],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'B+ Tree vs B-Tree Indexing',
    description: 'Why do relational databases predominantly prefer B+ Trees over standard B-Trees for disk-based range indexes?',
    categoryId: 'dbms',
    topic: 'Indexing',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'Internal nodes store only keys (higher fanout, shorter tree) and leaf nodes are linked sequentially for fast range scans.',
    options: [
      { text: 'Higher fanout in internal nodes and linked leaf nodes for fast range scans', isCorrect: true, order: 1 },
      { text: 'B+ Trees guarantee O(1) point lookups without disk reads', isCorrect: false, order: 2 },
      { text: 'B+ Trees do not require rebalancing on deletions', isCorrect: false, order: 3 },
      { text: 'B+ Trees store full row tuples inside every internal node', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'TRUE_FALSE' as const,
    title: 'BCNF vs 3NF Decomposition',
    description: 'Every binary relation (a relation with exactly two attributes) is always in Boyce-Codd Normal Form (BCNF).',
    categoryId: 'dbms',
    topic: 'Normalization',
    difficulty: 'MEDIUM' as const,
    marks: 3,
    negativeMarks: 0,
    explanation: 'With only 2 attributes A and B, any non-trivial FD has either A or B on the LHS, which must be a superkey.',
    options: [
      { text: 'True', isCorrect: true, order: 1 },
      { text: 'False', isCorrect: false, order: 2 },
    ],
  },

  // --- COMPUTER NETWORKS ---
  {
    type: 'NUMERICAL' as const,
    title: 'CIDR Subnetting Host Count',
    description: 'How many usable host IPv4 addresses are available in a subnet with mask /26?',
    categoryId: 'networks',
    topic: 'IP Addressing & Subnetting',
    difficulty: 'EASY' as const,
    marks: 4,
    negativeMarks: 0,
    explanation: '32 - 26 = 6 host bits => 2^6 - 2 = 62 usable host addresses.',
    options: [{ text: '62', isCorrect: true, order: 1 }],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'TCP Congestion Control',
    description: 'During TCP Slow Start, how does the congestion window (cwnd) grow before reaching ssthresh (assuming every ACK acknowledges 1 MSS)?',
    categoryId: 'networks',
    topic: 'Transport Layer',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'cwnd increases by 1 MSS per ACK received, which doubles cwnd every RTT (exponential growth).',
    options: [
      { text: 'Linearly by 1 MSS per RTT', isCorrect: false, order: 1 },
      { text: 'Exponentially, doubling roughly every RTT', isCorrect: true, order: 2 },
      { text: 'Logarithmically based on RTT variance', isCorrect: false, order: 3 },
      { text: 'Remains constant until packet loss', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'HTTP Status Code Semantics',
    description: 'Which HTTP status code indicates that a request succeeded and resulted in a new resource being created?',
    categoryId: 'networks',
    topic: 'Application Layer',
    difficulty: 'EASY' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'HTTP 201 Created indicates resource creation.',
    options: [
      { text: '200 OK', isCorrect: false, order: 1 },
      { text: '201 Created', isCorrect: true, order: 2 },
      { text: '204 No Content', isCorrect: false, order: 3 },
      { text: '304 Not Modified', isCorrect: false, order: 4 },
    ],
  },

  // --- QUANTITATIVE APTITUDE & COMBINATORICS ---
  {
    type: 'NUMERICAL' as const,
    title: 'Combinatorics: Committee Selection',
    description: 'From 6 engineers and 4 mathematicians, how many different 4-member committees can be formed containing at least 3 engineers?',
    categoryId: 'aptitude',
    topic: 'Permutations & Combinations',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 0,
    explanation: 'C(6,3)*C(4,1) + C(6,4)*C(4,0) = 20*4 + 15*1 = 95.',
    options: [{ text: '95', isCorrect: true, order: 1 }],
  },
  {
    type: 'NUMERICAL' as const,
    title: 'Modular Arithmetic Remainder',
    description: 'What is the remainder when 7^100 is divided by 5?',
    categoryId: 'aptitude',
    topic: 'Number Theory',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 0,
    explanation: '7 ≡ 2 (mod 5). By Fermat’s Little Theorem, 2^4 ≡ 1 (mod 5), so 2^100 = (2^4)^25 ≡ 1 (mod 5).',
    options: [{ text: '1', isCorrect: true, order: 1 }],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Conditional Probability',
    description: 'Two fair six-sided dice are rolled. Given that the sum of the two dice is 8, what is the probability that at least one die shows a 5?',
    categoryId: 'aptitude',
    topic: 'Probability',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'Sum=8 pairs: (2,6),(3,5),(4,4),(5,3),(6,2) -> 5 outcomes; 2 contain 5 => 2/5.',
    options: [
      { text: '1/5', isCorrect: false, order: 1 },
      { text: '2/5', isCorrect: true, order: 2 },
      { text: '3/5', isCorrect: false, order: 3 },
      { text: '1/3', isCorrect: false, order: 4 },
    ],
  },
  {
    type: 'NUMERICAL' as const,
    title: 'Relative Speed Problem',
    description: 'A train 150 meters long passes a stationary pole in 15 seconds. What is its speed in km/hr?',
    categoryId: 'aptitude',
    topic: 'Time, Speed & Distance',
    difficulty: 'EASY' as const,
    marks: 4,
    negativeMarks: 0,
    explanation: '150/15 = 10 m/s = 10 * 18/5 = 36 km/hr.',
    options: [{ text: '36', isCorrect: true, order: 1 }],
  },

  // --- LOGICAL REASONING & JS/CS ---
  {
    type: 'TRUE_FALSE' as const,
    title: 'JavaScript Event Loop Priority',
    description: 'In JavaScript, all queued microtasks (such as Promise.then callbacks) are drained before the next macrotask (such as setTimeout) executes.',
    categoryId: 'javascript',
    topic: 'Async Runtime',
    difficulty: 'MEDIUM' as const,
    marks: 3,
    negativeMarks: 0,
    explanation: 'The microtask queue drains completely after each task before the next macrotask runs.',
    options: [
      { text: 'True', isCorrect: true, order: 1 },
      { text: 'False', isCorrect: false, order: 2 },
    ],
  },
  {
    type: 'MCQ_SINGLE' as const,
    title: 'Propositional Logic Equivalence',
    description: 'Which expression is logically equivalent to the implication ¬(P → Q)?',
    categoryId: 'reasoning',
    topic: 'Formal Logic',
    difficulty: 'MEDIUM' as const,
    marks: 4,
    negativeMarks: 1,
    explanation: 'P → Q is equivalent to ¬P ∨ Q, so ¬(P → Q) ≡ P ∧ ¬Q.',
    options: [
      { text: 'P ∧ ¬Q', isCorrect: true, order: 1 },
      { text: '¬P ∧ Q', isCorrect: false, order: 2 },
      { text: '¬P ∨ ¬Q', isCorrect: false, order: 3 },
      { text: 'Q → P', isCorrect: false, order: 4 },
    ],
  },

  // --- PROGRAMMING CHALLENGES (4 ALGORITHMIC PROBLEMS) ---
  {
    type: 'PROGRAMMING' as const,
    title: 'Maximum Subarray Sum (Kadane’s Algorithm)',
    description:
      'Implement `solve(input)` where `input` is a string of space-separated integers (may include negative numbers). Return the maximum possible sum of a contiguous non-empty subarray.\n\nExample 1:\nInput: `-2 1 -3 4 -1 2 1 -5 4`\nOutput: `6` (subarray `4 -1 2 1`)\n\nExample 2:\nInput: `-5 -2 -9`\nOutput: `-2`',
    categoryId: 'dsa',
    topic: 'Dynamic Programming',
    difficulty: 'MEDIUM' as const,
    marks: 10,
    negativeMarks: 0,
    explanation: 'Track currentMax = max(num, currentMax + num) and globalMax = max(globalMax, currentMax).',
    testCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', points: 3, isHidden: false },
      { input: '5 4 -1 7 8', expectedOutput: '23', points: 3, isHidden: false },
      { input: '-5 -2 -9', expectedOutput: '-2', points: 2, isHidden: true },
      { input: '10 -3 4 -2 1 5 -8 6', expectedOutput: '15', points: 2, isHidden: true },
    ],
  },
  {
    type: 'PROGRAMMING' as const,
    title: 'Valid Balanced Brackets',
    description:
      'Implement `solve(input)` where `input` is a string containing only `(`, `)`, `{`, `}`, `[`, `]`. Return `"YES"` if the brackets are properly nested and balanced, or `"NO"` otherwise.\n\nExample 1:\nInput: `({[]})`\nOutput: `YES`\n\nExample 2:\nInput: `([)]`\nOutput: `NO`',
    categoryId: 'dsa',
    topic: 'Stacks & Parsing',
    difficulty: 'MEDIUM' as const,
    marks: 10,
    negativeMarks: 0,
    explanation: 'Use a stack to push opening brackets and match closing brackets in LIFO order.',
    testCases: [
      { input: '({[]})', expectedOutput: 'YES', points: 3, isHidden: false },
      { input: '([)]', expectedOutput: 'NO', points: 3, isHidden: false },
      { input: '((()))[]{}', expectedOutput: 'YES', points: 2, isHidden: true },
      { input: '((]', expectedOutput: 'NO', points: 2, isHidden: true },
    ],
  },
  {
    type: 'PROGRAMMING' as const,
    title: 'First Non-Repeating Character',
    description:
      'Implement `solve(input)` where `input` is a trimmed lowercase string. Return the first character that appears exactly once in the string, or `"-1"` if every character repeats.\n\nExample 1:\nInput: `swiss`\nOutput: `w`\n\nExample 2:\nInput: `aabbcc`\nOutput: `-1`',
    categoryId: 'dsa',
    topic: 'Hash Maps & Strings',
    difficulty: 'EASY' as const,
    marks: 10,
    negativeMarks: 0,
    explanation: 'Count character frequencies in pass 1, then return the first character with count === 1 in pass 2.',
    testCases: [
      { input: 'swiss', expectedOutput: 'w', points: 3, isHidden: false },
      { input: 'aabbcc', expectedOutput: '-1', points: 3, isHidden: false },
      { input: 'aabcbd', expectedOutput: 'c', points: 2, isHidden: true },
      { input: 'leetcode', expectedOutput: 'l', points: 2, isHidden: true },
    ],
  },
  {
    type: 'PROGRAMMING' as const,
    title: 'Two Sum Index Pair',
    description:
      'Implement `solve(input)` where line 1 is an integer `target` and line 2 is space-separated integers `nums`. Return `"i j"` (space-separated 0-based indices with i < j) such that `nums[i] + nums[j] === target`, or `"-1"` if no pair exists.\n\nExample:\nInput:\n`9`\n`2 7 11 15`\nOutput: `0 1`',
    categoryId: 'dsa',
    topic: 'Hash Maps & Arrays',
    difficulty: 'MEDIUM' as const,
    marks: 10,
    negativeMarks: 0,
    explanation: 'Store value -> index in a Map and check if (target - nums[j]) was already seen.',
    testCases: [
      { input: '9\n2 7 11 15', expectedOutput: '0 1', points: 3, isHidden: false },
      { input: '6\n3 2 4', expectedOutput: '1 2', points: 3, isHidden: false },
      { input: '10\n1 2 3 4', expectedOutput: '-1', points: 2, isHidden: true },
      { input: '0\n-3 4 3 90', expectedOutput: '0 2', points: 2, isHidden: true },
    ],
  },
]

export async function ensureDemoAssessmentAndQuestions(organizationId: string, adminId: string) {
  const existingTitles = new Set(
    (await prisma.question.findMany({ select: { title: true } })).map((q) => q.title)
  )

  let newlyAdded = 0
  for (const q of BANK_QUESTIONS) {
    if (existingTitles.has(q.title)) continue
    await prisma.question.create({
      data: {
        type: q.type,
        title: q.title,
        description: q.description,
        categoryId: q.categoryId,
        topic: q.topic,
        difficulty: q.difficulty,
        marks: q.marks,
        negativeMarks: q.negativeMarks,
        explanation: q.explanation,
        options: 'options' in q && q.options ? { create: q.options } : undefined,
        testCases: 'testCases' in q && q.testCases ? { create: q.testCases } : undefined,
      },
    })
    newlyAdded++
  }

  // Remove the trivial "Sum of Even Numbers" if it has no answers yet so coding pool stays non-trivial
  const trivialQ = await prisma.question.findFirst({
    where: { title: 'Sum of Even Numbers' },
    include: { _count: { select: { answers: true, codeSubmissions: true } } },
  })
  if (trivialQ && trivialQ._count.answers === 0 && trivialQ._count.codeSubmissions === 0) {
    await prisma.$transaction([
      prisma.assessmentQuestion.deleteMany({ where: { questionId: trivialQ.id } }),
      prisma.testCase.deleteMany({ where: { questionId: trivialQ.id } }),
      prisma.question.delete({ where: { id: trivialQ.id } }),
    ])
  }

  const allQuestions = await prisma.question.findMany({
    orderBy: { createdAt: 'asc' },
  })

  let assessment = await prisma.assessment.findFirst({
    where: { organizationId, title: 'Campus Placement Assessment 2026' },
  })

  const now = new Date()
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  if (!assessment) {
    assessment = await prisma.assessment.create({
      data: {
        organizationId,
        title: 'Campus Placement Assessment 2026',
        description:
          'IIT/GATE-style Computer-Based Test covering Quantitative Aptitude, Core CS (DSA, OS, DBMS, CN), and Algorithmic Coding. Each candidate receives a uniquely randomized question paper.',
        duration: 45,
        totalMarks: 52,
        questionsPerStudent: 10,
        shuffleQuestions: true,
        shuffleOptions: true,
        status: 'LIVE',
        scheduledStart: now,
        scheduledEnd: end,
        publishedAt: now,
        createdBy: adminId,
      },
    })
  } else {
    assessment = await prisma.assessment.update({
      where: { id: assessment.id },
      data: {
        description:
          'IIT/GATE-style Computer-Based Test covering Quantitative Aptitude, Core CS (DSA, OS, DBMS, CN), and Algorithmic Coding. Each candidate receives a uniquely randomized question paper.',
        questionsPerStudent: assessment.questionsPerStudent ?? 10,
        shuffleQuestions: true,
        shuffleOptions: true,
      },
    })
  }

  // Attach full question pool to the assessment
  const existingPool = new Set(
    (
      await prisma.assessmentQuestion.findMany({
        where: { assessmentId: assessment.id },
        select: { questionId: true },
      })
    ).map((aq) => aq.questionId)
  )

  let nextOrder = existingPool.size + 1
  for (const q of allQuestions) {
    if (!existingPool.has(q.id)) {
      await prisma.assessmentQuestion.create({
        data: {
          assessmentId: assessment.id,
          questionId: q.id,
          order: nextOrder++,
          marks: q.marks,
          negativeMarks: q.negativeMarks,
        },
      })
    }
  }

  const students = await prisma.student.findMany({
    where: { organizationId },
    select: { id: true },
  })

  if (students.length > 0) {
    await prisma.candidateAssignment.createMany({
      data: students.map((s) => ({
        assessmentId: assessment.id,
        studentId: s.id,
        isActive: true,
      })),
      skipDuplicates: true,
    })
  }

  return {
    assessmentId: assessment.id,
    totalBankQuestions: allQuestions.length,
    newlyAdded,
    assignedStudents: students.length,
  }
}
