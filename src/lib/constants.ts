// Question categories
export const QUESTION_CATEGORIES = [
  { id: 'aptitude', name: 'Quantitative Aptitude' },
  { id: 'reasoning', name: 'Logical Reasoning' },
  { id: 'verbal', name: 'Verbal Ability' },
  { id: 'computer-fundamentals', name: 'Computer Fundamentals' },
  { id: 'oop', name: 'Object-Oriented Programming' },
  { id: 'os', name: 'Operating Systems' },
  { id: 'dbms', name: 'DBMS' },
  { id: 'networks', name: 'Computer Networks' },
  { id: 'dsa', name: 'Data Structures and Algorithms' },
  { id: 'java', name: 'Java' },
  { id: 'python', name: 'Python' },
  { id: 'c', name: 'C' },
  { id: 'cpp', name: 'C++' },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'sql', name: 'SQL' },
]

// Question difficulties
export const QUESTION_DIFFICULTIES = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
] as const

// Question types
export const QUESTION_TYPES = [
  { value: 'MCQ_SINGLE', label: 'Single Answer MCQ' },
  { value: 'MCQ_MULTIPLE', label: 'Multiple Answer MCQ' },
  { value: 'TRUE_FALSE', label: 'True/False' },
  { value: 'NUMERICAL', label: 'Numerical' },
  { value: 'SHORT_ANSWER', label: 'Short Answer' },
  { value: 'PROGRAMMING', label: 'Programming' },
  { value: 'SQL', label: 'SQL' },
  { value: 'DEBUGGING', label: 'Debugging' },
]

// Programming languages for coding questions
export const PROGRAMMING_LANGUAGES = [
  { value: 'python', label: 'Python', extension: '.py' },
  { value: 'java', label: 'Java', extension: '.java' },
  { value: 'cpp', label: 'C++', extension: '.cpp' },
  { value: 'c', label: 'C', extension: '.c' },
  { value: 'javascript', label: 'JavaScript', extension: '.js' },
]

// Language configurations for Judge0
export const JUDGE0_LANGUAGES = {
  python: 71,
  java: 62,
  cpp: 54,
  c: 50,
  javascript: 63,
}

// Assessment statuses
export const ASSESSMENT_STATUSES = [
  { value: 'DRAFT', label: 'Draft', color: 'gray' },
  { value: 'SCHEDULED', label: 'Scheduled', color: 'blue' },
  { value: 'PUBLISHED', label: 'Published', color: 'cyan' },
  { value: 'LIVE', label: 'Live', color: 'green' },
  { value: 'ENDED', label: 'Ended', color: 'orange' },
  { value: 'EVALUATING', label: 'Evaluating', color: 'yellow' },
  { value: 'RESULTS_PUBLISHED', label: 'Results Published', color: 'purple' },
  { value: 'ARCHIVED', label: 'Archived', color: 'gray' },
]

// Attempt statuses
export const ATTEMPT_STATUSES = [
  { value: 'NOT_STARTED', label: 'Not Started', color: 'gray' },
  { value: 'IN_PROGRESS', label: 'In Progress', color: 'blue' },
  { value: 'SUBMITTED', label: 'Submitted', color: 'yellow' },
  { value: 'EVALUATING', label: 'Evaluating', color: 'yellow' },
  { value: 'COMPLETED', label: 'Completed', color: 'green' },
  { value: 'FINALIZED', label: 'Finalized', color: 'green' },
  { value: 'INVALIDATED', label: 'Invalidated', color: 'red' },
]

// Proctoring event types
export const PROCTORED_EVENT_TYPES = [
  { value: 'TAB_SWITCH', label: 'Tab Switch', severity: 'warning' },
  { value: 'WINDOW_BLUR', label: 'Window Blur', severity: 'warning' },
  { value: 'FULLSCREEN_EXIT', label: 'Fullscreen Exit', severity: 'warning' },
  { value: 'COPY_PASTE', label: 'Copy/Paste', severity: 'info' },
  { value: 'MULTIPLE_SESSION', label: 'Multiple Session', severity: 'critical' },
  { value: 'SUSPICIOUS_ACTIVITY', label: 'Suspicious Activity', severity: 'critical' },
]

// Roles
export const ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'EXAM_ADMIN', label: 'Exam Admin' },
] as const

// Branch names for candidates
export const BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Computer Engineering',
  'Electronics Engineering',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Civil Engineering',
  'Electronics & Telecommunication',
  'Electronics & Communication',
  'Mechanical',
]

// Sections
export const SECTIONS = ['A', 'B', 'C', 'D', 'E']

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100

// Rate limiting
export const LOGIN_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
}

// Session durations (in milliseconds)
export const ADMIN_SESSION_DURATION = 8 * 60 * 60 * 1000 // 8 hours
export const STUDENT_SESSION_DURATION = 24 * 60 * 60 * 1000 // 24 hours

// Judge0 limits
export const JUDGE0_CONFIG = {
  cpuTimeLimit: 10, // seconds
  wallTimeLimit: 15, // seconds
  memoryLimit: 256000, // KB (256 MB)
  outputLimit: 10000000, // bytes (10 MB)
}

// Exam day settings
export const EXAM_DAY_SETTINGS = {
  maxExamDuration: 180, // 3 hours in minutes
  minExamDuration: 5, // 5 minutes minimum
  maxCandidates: 250,
  targetConcurrency: 250,
  stressTarget: 500,
}

// Status colors
export const STATUS_COLORS = {
  success: 'green',
  danger: 'red',
  warning: 'yellow',
  info: 'blue',
  neutral: 'gray',
} as const