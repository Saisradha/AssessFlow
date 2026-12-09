export interface Student {
  id: string
  rollNumber: string
  name: string
  email?: string | null
  branch?: string | null
  section?: string | null
  graduationYear?: number | null
  isActive: boolean
}

export interface Admin {
  id: string
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'EXAM_ADMIN'
  organizationId: string
}

export interface Assessment {
  id: string
  title: string
  description?: string | null
  duration: number
  totalMarks: number
  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'LIVE' | 'ENDED' | 'EVALUATING' | 'RESULTS_PUBLISHED' | 'ARCHIVED'
  scheduledStart?: string | null
  scheduledEnd?: string | null
  createdAt: string
}

export interface Attempt {
  id: string
  assessmentId: string
  studentId: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATING' | 'COMPLETED' | 'FINALIZED' | 'INVALIDATED'
  startedAt?: string | null
  submittedAt?: string | null
  timeRemaining: number
  score: number
  percentage: number
  isFinalized: boolean
}

export interface Question {
  id: string
  type: 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'TRUE_FALSE' | 'NUMERICAL' | 'SHORT_ANSWER' | 'PROGRAMMING'
  title: string
  description?: string | null
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  marks: number
  negativeMarks: number
  options?: QuestionOption[]
}

export interface QuestionOption {
  id: string
  text: string
  isCorrect: boolean
}

export interface TestCase {
  id: string
  input?: string | null
  expectedOutput?: string | null
  points: number
  isHidden: boolean
}

export interface Section {
  id: string
  title: string
  description?: string | null
  duration: number
  totalMarks: number
  order: number
}

export interface Answer {
  id: string
  questionId: string
  selectedOptionId?: string | null
  answerText?: string | null
  markedForReview: boolean
  savedAt: string
}

export interface CodeSubmission {
  id: string
  questionId: string
  code: string
  language: string
  submittedAt: string
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'TIME_LIMIT_EXCEEDED' | 'MEMORY_LIMIT_EXCEEDED'
  score: number
  passedTests: number
  totalTests: number
  memoryUsed?: number | null
  timeTaken?: number | null
}

export interface Result {
  id: string
  attemptId: string
  rawScore: number
  percentage: number
  qualified: boolean
  rank?: number | null
  sectionScores: SectionResult[]
}

export interface SectionResult {
  id: string
  sectionId: string
  score: number
  percentage: number
  order: number
}

export interface CandidateAssignment {
  id: string
  assessmentId: string
  studentId: string
  assignedAt: string
  isActive: boolean
}

export interface ProctoringEvent {
  id: string
  attemptId: string
  eventType: 'TAB_SWITCH' | 'WINDOW_BLUR' | 'FULLSCREEN_EXIT' | 'COPY_PASTE' | 'MULTIPLE_SESSION' | 'SUSPICIOUS_ACTIVITY'
  metadata?: string | null
  createdAt: string
}

// Assessment creation input
export interface AssessmentCreateInput {
  title: string
  description?: string
  duration: number
  totalMarks: number
  sections: SectionCreateInput[]
}

export interface SectionCreateInput {
  title: string
  description?: string
  duration: number
  totalMarks: number
  questionIds: string[]
}

// Question input
export interface QuestionCreateInput {
  type: string
  title: string
  description?: string
  categoryId?: string
  topic?: string
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  marks: number
  negativeMarks: number
  explanation?: string
  options?: QuestionOptionCreateInput[]
  testCases?: TestCaseCreateInput[]
}

export interface QuestionOptionCreateInput {
  text: string
  isCorrect: boolean
  order: number
}

export interface TestCaseCreateInput {
  input?: string
  expectedOutput?: string
  points: number
  isHidden: boolean
}

// Candidate import row
export interface CandidateImportRow {
  rollNumber: string
  name: string
  email?: string
  branch?: string
  section?: string
  graduationYear?: number
}

// Statistics
export interface DashboardStats {
  totalCandidates: number
  totalAssessments: number
  activeAssessments: number
  upcomingAssessments: number
  participatingCandidates: number
  completedExaminations: number
  recentActivity: number
  averageScore: number
  qualificationRate: number
}

// Programming languages
export const PROGRAMMING_LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'javascript', label: 'JavaScript' },
]

// Question categories
export const QUESTION_CATEGORIES = [
  'Quantitative Aptitude',
  'Logical Reasoning',
  'Verbal Ability',
  'Computer Fundamentals',
  'Object-Oriented Programming',
  'Operating Systems',
  'DBMS',
  'Computer Networks',
  'Data Structures and Algorithms',
  'Java',
  'Python',
  'C',
  'C++',
  'JavaScript',
  'SQL',
]

// Question difficulties
export const QUESTION_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const

// Assessment statuses
export const ASSESSMENT_STATUSES = [
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
  'LIVE',
  'ENDED',
  'EVALUATING',
  'RESULTS_PUBLISHED',
  'ARCHIVED',
] as const

// Attempt statuses
export const ATTEMPT_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'SUBMITTED',
  'EVALUATING',
  'COMPLETED',
  'FINALIZED',
  'INVALIDATED',
] as const

// Code submission statuses
export const CODE_SUBMISSION_STATUSES = [
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
] as const