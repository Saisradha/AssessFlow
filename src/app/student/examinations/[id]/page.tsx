'use client'

import { ExamProctor, PreExamSystemCheck } from '@/components/exam-proctor'
import { memo, useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { useTheme } from '@/components/theme-provider'
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  Play,
  ShieldAlert,
  Megaphone,
  Code2,
  Loader2,
  Save,
  ArrowLeft,
  Radio,
  Eraser,
  User,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'

interface ExamQuestion {
  id: string
  order: number
  type: string
  categoryId?: string | null
  topic?: string | null
  title: string
  description: string | null
  difficulty: string
  marks: number
  negativeMarks: number
  options: Array<{ id: string; text: string; order: number }>
  testCases: Array<{ id: string; input: string | null; expectedOutput: string | null; points: number }>
}

interface AnswerState {
  selectedOptionId?: string | null
  answerText?: string | null
  markedForReview: boolean
}

interface AnnouncementItem {
  id: string
  title: string
  message: string
  createdAt: string
}

interface ExamPayload {
  student?: { name: string; rollNumber: string; branch: string | null }
  assessment: {
    id: string
    title: string
    description: string | null
    duration: number
    totalMarks: number
    status: string
    questionCount: number
    questions: ExamQuestion[]
    announcements: AnnouncementItem[]
  }
  attempt: {
    id: string
    status: string
    serverRemainingSeconds: number
    proctoringCount?: number
    answers: Array<{
      questionId: string
      selectedOptionId: string | null
      answerText: string | null
      markedForReview: boolean
    }>
    codeSubmissions: Array<{
      questionId: string
      code: string
      language: string
    }>
  } | null
}

function formatTimer(totalSec: number) {
  const hrs = Math.floor(totalSec / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  const secs = totalSec % 60
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Isolated timer so 1-second ticks never re-render the question options or editor.
 */
const ExamTimer = memo(function ExamTimer({ syncedSeconds }: { syncedSeconds: number }) {
  const [secondsLeft, setSecondsLeft] = useState(syncedSeconds)

  useEffect(() => {
    setSecondsLeft(syncedSeconds)
  }, [syncedSeconds])

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold border ${
        secondsLeft < 60
          ? 'bg-red-600 text-white border-red-700 animate-pulse'
          : secondsLeft < 300
            ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700'
            : 'bg-slate-900 text-white border-slate-700 dark:bg-slate-800'
      }`}
    >
      <Clock className="h-4 w-4" />
      <span>{formatTimer(secondsLeft)}</span>
    </div>
  )
})

const STARTER_TEMPLATES: Record<string, string> = {
  javascript: `function solve(input) {\n  // Parse the input string and return the exact output\n  \n}\n`,
  python: `def solve(input_str):\n    # Parse input_str and return the output\n    pass\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}\n`,
  c: "#include <stdio.h>\nint main(void) {\n    return 0;\n}\n",
  csharp: "using System;\nclass Program { static void Main() { } }\n",
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F']

function getSectionKey(q: ExamQuestion): 'APTITUDE' | 'CORE_CS' | 'CODING' {
  if (q.type === 'PROGRAMMING' || q.type === 'SQL' || q.type === 'DEBUGGING') return 'CODING'
  if (q.categoryId === 'aptitude' || q.categoryId === 'reasoning' || q.categoryId === 'verbal') {
    return 'APTITUDE'
  }
  return 'CORE_CS'
}

export default function StudentExaminationPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()
  const { toast } = useToast()
  const { resolvedTheme, setTheme } = useTheme()

  const [exam, setExam] = useState<ExamPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [activeSection, setActiveSection] = useState<'ALL' | 'APTITUDE' | 'CORE_CS' | 'CODING'>('ALL')
  const [syncedSeconds, setSyncedSeconds] = useState(0)
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({})
  const [visitedIds, setVisitedIds] = useState<Record<string, boolean>>({})
  const [codeMap, setCodeMap] = useState<Record<string, { code: string; language: string }>>({})
  const [codeRunResult, setCodeRunResult] = useState<
    Record<
      string,
      {
        samplePassed: number
        sampleTotal: number
        note?: string
        sampleDetails?: Array<{
          testCaseId: string
          passed: boolean
          input: string | null
          expectedOutput: string | null
          actualOutput: string
          error?: string
        }>
      }
    >
  >({})
  const [runningCode, setRunningCode] = useState(false)
  const lastRun = useRef<Record<string,{language:string;code:string}>>({})
  const [pendingSaves, setPendingSaves] = useState(0)
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([])
  const [systemReady, setSystemReady] = useState(false)
  const proctorStreamRef = useRef<MediaStream | null>(null)

  const seenAnnRef = useRef<Set<string>>(new Set())
  const debounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const saves = useRef<Record<string, Promise<void>>>({})
  const dirty = useRef<Record<string, AnswerState>>({})
  const [saveFailed, setSaveFailed] = useState(false)

  const loadExam = useCallback(async () => {
    try {
      const res = await fetch(`/api/student/examinations/${id}`, { cache: 'no-store' })
      if (!res.ok) {
        const err = await res.json()
        toast({ variant: 'destructive', title: 'Access Denied', description: err.error })
        router.push('/student/dashboard')
        return
      }
      const json: ExamPayload = await res.json()
      setExam(json)
      setAnnouncements(json.assessment.announcements || [])
      json.assessment.announcements.forEach((a) => seenAnnRef.current.add(a.id))

      if (json.attempt) {
        if (json.attempt.status === 'COMPLETED' || json.attempt.status === 'FINALIZED') {
          router.replace(`/student/results/${id}`)
          return
        }
        setSyncedSeconds(json.attempt.serverRemainingSeconds)

        const initAnswers: Record<string, AnswerState> = {}
        const initVisited: Record<string, boolean> = {}
        for (const a of json.attempt.answers) {
          initAnswers[a.questionId] = {
            selectedOptionId: a.selectedOptionId,
            answerText: a.answerText,
            markedForReview: a.markedForReview,
          }
          initVisited[a.questionId] = true
        }
        if (json.assessment.questions[0]) {
          initVisited[json.assessment.questions[0].id] = true
        }
        setAnswers(initAnswers)
        setVisitedIds(initVisited)

        const initCode: Record<string, { code: string; language: string }> = {}
        for (const sub of json.attempt.codeSubmissions) {
          if (!initCode[sub.questionId]) {
            initCode[sub.questionId] = { code: sub.code, language: sub.language }
          }
        }
        lastRun.current = {...initCode}
        let drafts = {}
        try { drafts = JSON.parse(sessionStorage.getItem('code-drafts-' + json.attempt.id) || '{}') } catch {}
        setCodeMap({...initCode, ...drafts})
      }
    } finally {
      setLoading(false)
    }
  }, [id, router, toast])

  useEffect(() => {
    loadExam()
  }, [loadExam])

  const attemptStatus = exam?.attempt?.status

  useEffect(() => {
    if (exam?.attempt?.status !== 'IN_PROGRESS' || !Object.keys(codeMap).length) return
    try { sessionStorage.setItem('code-drafts-' + exam.attempt.id, JSON.stringify(codeMap)) } catch {}
  }, [codeMap,exam?.attempt?.id,exam?.attempt?.status])

  // Mark current question as visited when navigating
  useEffect(() => {
    const q = exam?.assessment.questions[currentIndex]
    if (q && attemptStatus === 'IN_PROGRESS') {
      setVisitedIds((prev) => (prev[q.id] ? prev : { ...prev, [q.id]: true }))
    }
  }, [currentIndex, exam, attemptStatus])

  // Real-time 3s server heartbeat
  useEffect(() => {
    if (attemptStatus !== 'IN_PROGRESS') return
    const hb = setInterval(async () => {
      try {
        const res = await fetch(`/api/student/examinations/${id}/heartbeat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        })
        if (res.status === 403) {
          toast({
            variant: 'destructive',
            title: 'Access Revoked',
            description: 'An administrator has revoked access to this assessment.',
          })
          router.replace('/student/dashboard')
          return
        }
        if (!res.ok) return
        const json = await res.json()
        setSyncedSeconds(json.serverRemainingSeconds)
        if (json.attemptStatus === 'COMPLETED') {
          toast({ title: 'Examination Ended', description: 'Your responses have been recorded.' })
          router.replace(`/student/results/${id}`)
          return
        }
        if (Array.isArray(json.announcements)) {
          setAnnouncements(json.announcements)
          for (const ann of json.announcements as AnnouncementItem[]) {
            if (!seenAnnRef.current.has(ann.id)) {
              seenAnnRef.current.add(ann.id)
              toast({ title: `Announcement: ${ann.title}`, description: ann.message })
            }
          }
        }
      } catch {
        // transient error recovered on next tick
      }
    }, 3000)
    return () => clearInterval(hb)
  }, [attemptStatus, id, router, toast])

  const handleSystemCheckChange = useCallback((ready: boolean, stream: MediaStream | null) => {
    setSystemReady(ready)
    proctorStreamRef.current = stream
  }, [])

  const startExam = async () => {
    if (!systemReady) {
      toast({
        variant: 'destructive',
        title: 'System Check Required',
        description: 'Allow camera and microphone access and make sure your face is visible before starting.',
      })
      return
    }
    setStarting(true)
    try {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
      } catch {
        // ExamProctor enforces fullscreen inside the active workspace
      }
      const res = await fetch(`/api/student/examinations/${id}/start`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Cannot start exam')
      await loadExam()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Cannot Start',
        description: err instanceof Error ? err.message : 'Error starting exam',
      })
    } finally {
      setStarting(false)
    }
  }

  const sendSaveRequest = useCallback(
    (questionId: string, next: AnswerState) => {
      const previous = saves.current[questionId] ?? Promise.resolve()
      setPendingSaves(c => c + 1)
      const task = previous.catch(() => {}).then(async () => {
        if (dirty.current[questionId] !== next) return
        const response = await fetch(`/api/student/examinations/${id}/answer`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionId, ...next }),
          signal: AbortSignal.timeout(15000),
        })
        if (!response.ok) throw new Error('Answer could not be saved. Please retry.')
        if (dirty.current[questionId] === next) delete dirty.current[questionId]
        if (!Object.keys(dirty.current).length) setSaveFailed(false)
      }).finally(() => setPendingSaves(c => c - 1))
      saves.current[questionId] = task
      task.catch(() => setSaveFailed(true))
      return task
    },
    [id]
  )

  const persistAnswer = useCallback(
    (questionId: string, next: AnswerState, debounceMs = 0) => {
      dirty.current[questionId] = next
      setAnswers((prev) => ({ ...prev, [questionId]: next }))

      if (debounceTimersRef.current[questionId]) {
        clearTimeout(debounceTimersRef.current[questionId])
      }

      if (debounceMs > 0) {
        debounceTimersRef.current[questionId] = setTimeout(() => {
          sendSaveRequest(questionId, next)
        }, debounceMs)
      } else {
        sendSaveRequest(questionId, next)
      }
    },
    [sendSaveRequest]
  )

  const handleRunCode = async (questionId: string) => {
    const entry = codeMap[questionId] || {
      code: STARTER_TEMPLATES.javascript,
      language: 'javascript',
    }
    setRunningCode(true)
    try {
      const res = await fetch(`/api/student/examinations/${id}/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId,
          code: entry.code,
          language: entry.language,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Execution failed')
      lastRun.current[questionId] = entry
      setCodeRunResult((prev) => ({ ...prev, [questionId]: json }))
      // Mark code submission locally as answered too
      setExam((prev) => {
        if (!prev?.attempt) return prev
        const exists = prev.attempt.codeSubmissions.some((s) => s.questionId === questionId)
        if (exists) return prev
        return {
          ...prev,
          attempt: {
            ...prev.attempt,
            codeSubmissions: [
              ...prev.attempt.codeSubmissions,
              { questionId, code: entry.code, language: entry.language },
            ],
          },
        }
      })
      toast({
        title: `Sample Test Cases: ${json.samplePassed}/${json.sampleTotal} Passed`,
        description: 'Your code has been saved for final evaluation.',
      })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Execution Error',
        description: err instanceof Error ? err.message : 'Failed',
      })
    } finally {
      setRunningCode(false)
    }
  }

  const submitExam = async () => {
    setSubmitting(true)
    try {
      // Flush any pending debounced text saves immediately
      Object.values(debounceTimersRef.current).forEach(clearTimeout)
      await Promise.all(Object.entries(dirty.current).map(([qid, answer]) => sendSaveRequest(qid, answer)))
      const res = await fetch(`/api/student/examinations/${id}/submit`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Submit failed')
      toast({
        title: 'Examination Submitted',
        description: 'Your responses have been securely recorded.',
      })
      try {sessionStorage.removeItem('code-drafts-' + exam?.attempt?.id)} catch {}
      window.location.replace(`/student/results/${id}`)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Submit Failed',
        description: err instanceof Error ? err.message : 'Please try again',
      })
      setSubmitting(false)
    }
  }

  const questions = exam?.assessment.questions || []
  const hasUnrunCodeChanges = questions.some((question) => {
    const draft = codeMap[question.id]
    if (getSectionKey(question) !== 'CODING' || !draft) return false
    const saved = lastRun.current[question.id]
    return saved?.language !== draft.language || saved?.code !== draft.code
  })

  const parseMulti = (text?: string | null): string[] => {
    if (!text) return []
    try {
      const arr = JSON.parse(text)
      return Array.isArray(arr) ? arr : []
    } catch {
      return []
    }
  }

  const isQuestionAnswered = useCallback(
    (q: ExamQuestion) => {
      if (q.type === 'PROGRAMMING' || q.type === 'SQL' || q.type === 'DEBUGGING') {
        return Boolean(
          codeRunResult[q.id] || exam?.attempt?.codeSubmissions.some((s) => s.questionId === q.id)
        )
      }
      const a = answers[q.id]
      if (!a) return false
      if (q.type === 'MCQ_MULTIPLE') return parseMulti(a.answerText).length > 0
      return Boolean(a.selectedOptionId || (a.answerText && a.answerText.trim()))
    },
    [answers, codeRunResult, exam?.attempt?.codeSubmissions]
  )

  const counts = useMemo(() => {
    let answered = 0
    let notAnswered = 0
    let notVisited = 0
    let marked = 0
    let answeredAndMarked = 0

    for (const q of questions) {
      const isAns = isQuestionAnswered(q)
      const isMarked = Boolean(answers[q.id]?.markedForReview)
      const isVisited = Boolean(visitedIds[q.id])

      if (isAns && isMarked) answeredAndMarked++
      else if (isMarked) marked++
      else if (isAns) answered++
      else if (isVisited) notAnswered++
      else notVisited++
    }
    return { answered, notAnswered, notVisited, marked, answeredAndMarked }
  }, [questions, answers, visitedIds, isQuestionAnswered])

  const sectionCounts = useMemo(() => {
    const map = { ALL: questions.length, APTITUDE: 0, CORE_CS: 0, CODING: 0 }
    for (const q of questions) {
      map[getSectionKey(q)]++
    }
    return map
  }, [questions])

  const switchSection = (sec: 'ALL' | 'APTITUDE' | 'CORE_CS' | 'CODING') => {
    setActiveSection(sec)
    if (sec === 'ALL') return
    const firstIdx = questions.findIndex((q) => getSectionKey(q) === sec)
    if (firstIdx !== -1) setCurrentIndex(firstIdx)
  }

  if (loading || !exam) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading CBT Examination Environment...
      </div>
    )
  }

  // Pre-exam Lobby (IIT/NTA Instructions Screen)
  if (!exam.attempt || exam.attempt.status === 'NOT_STARTED') {
    const isLive = exam.assessment.status === 'LIVE'
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 px-4">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <Link href="/student/dashboard">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>

          <Card className="bg-white dark:bg-slate-900 shadow-lg rounded-2xl overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 px-6 py-5 text-white">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  AssessFlow Computer-Based Test (CBT)
                </span>
                <Badge className={isLive ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-200'}>
                  {isLive ? 'LIVE NOW' : exam.assessment.status}
                </Badge>
              </div>
              <h1 className="text-2xl font-bold mt-2">{exam.assessment.title}</h1>
              {exam.assessment.description && (
                <p className="text-sm text-blue-100/90 mt-1">{exam.assessment.description}</p>
              )}
            </div>

            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 border border-slate-200/70 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Duration</p>
                  <p className="font-bold text-xl mt-0.5">{exam.assessment.duration} min</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 border border-slate-200/70 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Questions</p>
                  <p className="font-bold text-xl mt-0.5">{exam.assessment.questionCount}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 border border-slate-200/70 dark:border-slate-700">
                  <p className="text-xs text-slate-500">Maximum Marks</p>
                  <p className="font-bold text-xl mt-0.5">{exam.assessment.totalMarks}</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-blue-600" />
                  General Instructions (Read Carefully)
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
                  <li>Each candidate receives an individualized, randomized set of questions and shuffled options.</li>
                  <li>The countdown clock is server-synchronized. When the timer hits 00:00:00, your exam auto-submits.</li>
                  <li>For coding problems, <strong>Run Sample Cases</strong> runs your code against test inputs in an isolated compiler environment. Only sample results are displayed. Run the code you want graded. You can leave coding questions unanswered.</li>
                  <li>Scores and ranks remain confidential until published by the Examination Administrator.</li>
                  <li>Switching tabs or leaving the exam window is monitored and logged automatically.</li>
                </ol>
              </div>

              <PreExamSystemCheck onReadyChange={handleSystemCheckChange} />

              <Button
                onClick={startExam}
                disabled={!isLive || !systemReady || starting}
                className="w-full h-12 rounded-xl text-base font-semibold bg-blue-700 hover:bg-blue-800 text-white gap-2"
              >
                {starting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Initializing Candidate Paper...
                  </>
                ) : !isLive ? (
                  'Examination Not Live Yet'
                ) : !systemReady ? (
                  'Complete Camera, Face Visibility & Mic Check to Start'
                ) : (
                  <>
                    <Play className="h-5 w-5" />
                    I am ready to begin — Start Test
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const currentQ = questions[currentIndex]
  const currentAns = answers[currentQ?.id] || { markedForReview: false }
  const currentLang = codeMap[currentQ?.id]?.language || 'javascript'
  const currentCodeText = codeMap[currentQ?.id]?.code ?? STARTER_TEMPLATES[currentLang] ?? ''

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col select-none">
      {/* Official IIT CBT Top Header */}
      <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-bold tracking-wide shrink-0">
              CBT EXAM
            </div>
            <h1 className="font-bold text-slate-900 dark:text-white truncate text-sm sm:text-base max-w-xs sm:max-w-sm">
              {exam.assessment.title}
            </h1>
          </div>

          {/* Section Tabs */}
          <div className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-medium">
            {(
              [
                { key: 'ALL', label: `All (${sectionCounts.ALL})` },
                { key: 'APTITUDE', label: `Aptitude & Logic (${sectionCounts.APTITUDE})` },
                { key: 'CORE_CS', label: `Core CS (${sectionCounts.CORE_CS})` },
                { key: 'CODING', label: `Programming (${sectionCounts.CODING})` },
              ] as const
            )
              .filter((s) => s.key === 'ALL' || sectionCounts[s.key] > 0)
              .map((sec) => (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => switchSection(sec.key)}
                  className={`px-3 py-1.5 rounded-md transition-colors ${
                    activeSection === sec.key
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Save className={`h-3.5 w-3.5 ${pendingSaves > 0 ? 'text-blue-500' : 'text-emerald-500'}`} />
              {saveFailed ? 'Save failed' : pendingSaves > 0 ? 'Syncing' : 'Synced'}
            </span>

            <ExamProctor
              examId={id}
              initialStream={proctorStreamRef.current}
              initialFlagCount={exam.attempt?.proctoringCount ?? 0}
            />
            <ExamTimer syncedSeconds={syncedSeconds} />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              className="h-9 w-9 rounded-lg"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Button
              onClick={() => setShowSubmitModal(true)}
              disabled={submitting || runningCode}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-9 px-4 text-sm font-semibold"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Test
            </Button>
          </div>
        </div>
      </header>

      {/* Live Announcements */}
      {announcements.length > 0 && (
        <div className="bg-blue-700 text-white px-4 py-1.5 text-xs">
          <div className="max-w-[1440px] mx-auto flex items-center gap-2">
            <Megaphone className="h-3.5 w-3.5 shrink-0" />
            <span className="font-semibold">{announcements[0].title}:</span>
            <span>{announcements[0].message}</span>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Confirm Final Submission
              </CardTitle>
              <CardDescription>
                Once submitted, you cannot modify your responses.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {hasUnrunCodeChanges && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  You have code changes that haven’t been run. If you submit now, only previously saved code runs will be considered for grading. Coding questions with no saved run will stay unanswered.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                  <p className="text-slate-500 dark:text-slate-400">Answered</p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {counts.answered + counts.answeredAndMarked}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900">
                  <p className="text-slate-500 dark:text-slate-400">Not Answered</p>
                  <p className="text-lg font-bold text-red-700 dark:text-red-300">{counts.notAnswered}</p>
                </div>
                <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900">
                  <p className="text-slate-500 dark:text-slate-400">Marked for Review</p>
                  <p className="text-lg font-bold text-purple-700 dark:text-purple-300">
                    {counts.marked + counts.answeredAndMarked}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500 dark:text-slate-400">Not Visited</p>
                  <p className="text-lg font-bold text-slate-700 dark:text-slate-200">{counts.notVisited}</p>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <Button variant="outline" onClick={() => setShowSubmitModal(false)} disabled={submitting}>
                  Return to Exam
                </Button>
                <Button
                  onClick={submitExam}
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm & Submit
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main CBT Split Area */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 grid gap-5 lg:grid-cols-4">
        {/* Left Question Canvas (3/4 width) */}
        <div className="lg:col-span-3 flex flex-col">
          {currentQ && (
            <Card className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border-slate-200 dark:border-slate-800 shadow-sm">
              {/* Question Header Strip */}
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between flex-wrap gap-2 rounded-t-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    Question No. {currentIndex + 1}
                  </span>
                  <Badge variant="secondary" className="text-[11px]">
                    {currentQ.type.replace('_', ' ')}
                  </Badge>
                  {currentQ.topic && (
                    <Badge variant="outline" className="text-[11px]">
                      {currentQ.topic}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-[11px]">
                    {currentQ.difficulty}
                  </Badge>
                </div>
                <div className="text-xs font-semibold flex items-center gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400">+{currentQ.marks} Marks</span>
                  {currentQ.negativeMarks > 0 && (
                    <span className="text-red-600 dark:text-red-400">-{currentQ.negativeMarks} Negative</span>
                  )}
                </div>
              </div>

              {/* Question Body */}
              <CardContent className="flex-1 p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {currentQ.title}
                  </h2>
                  {currentQ.description && (
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line mt-2 leading-relaxed">
                      {currentQ.description}
                    </p>
                  )}
                </div>

                {/* Single Choice / True-False */}
                {(currentQ.type === 'MCQ_SINGLE' || currentQ.type === 'TRUE_FALSE') && (
                  <div className="space-y-2.5">
                    {currentQ.options.map((opt, idx) => {
                      const selected = currentAns.selectedOptionId === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            persistAnswer(currentQ.id, {
                              ...currentAns,
                              selectedOptionId: opt.id,
                            })
                          }
                          className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition-colors duration-75 ${
                            selected
                              ? 'border-blue-600 bg-blue-50/90 dark:bg-blue-950/60 ring-1 ring-blue-600'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 border ${
                              selected
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {OPTION_LABELS[idx] || idx + 1}
                          </span>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">
                            {opt.text}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Multiple Choice */}
                {currentQ.type === 'MCQ_MULTIPLE' && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-500">Select all correct options:</p>
                    {currentQ.options.map((opt, idx) => {
                      const chosenIds = parseMulti(currentAns.answerText)
                      const checked = chosenIds.includes(opt.id)
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const nextIds = checked
                              ? chosenIds.filter((x) => x !== opt.id)
                              : [...chosenIds, opt.id]
                            persistAnswer(currentQ.id, {
                              ...currentAns,
                              answerText: JSON.stringify(nextIds),
                            })
                          }}
                          className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition-colors duration-75 ${
                            checked
                              ? 'border-blue-600 bg-blue-50/90 dark:bg-blue-950/60 ring-1 ring-blue-600'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 border ${
                              checked
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {OPTION_LABELS[idx] || idx + 1}
                          </span>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">
                            {opt.text}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Numerical / Short Answer */}
                {(currentQ.type === 'NUMERICAL' || currentQ.type === 'SHORT_ANSWER') && (
                  <div className="space-y-2 max-w-sm">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Numerical / Text Response
                    </label>
                    <Input
                      type={currentQ.type === 'NUMERICAL' ? 'number' : 'text'}
                      placeholder="Enter your numerical answer"
                      value={currentAns.answerText || ''}
                      onChange={(e) =>
                        persistAnswer(
                          currentQ.id,
                          {
                            ...currentAns,
                            answerText: e.target.value,
                          },
                          250
                        )
                      }
                      className="h-11 rounded-lg font-mono text-base"
                    />
                  </div>
                )}

                {/* Programming Workspace (NO solution leaked, NO hidden test counts, NO scores) */}
                {(currentQ.type === 'PROGRAMMING' ||
                  currentQ.type === 'SQL' ||
                  currentQ.type === 'DEBUGGING') && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Code2 className="h-4 w-4 text-blue-600" />
                        Algorithmic Code Editor
                      </div>
                      <select
                        value={currentLang}
                        onChange={(e) => {
                          const nextLang = e.target.value
                          setCodeMap((prev) => ({
                            ...prev,
                            [currentQ.id]: {
                              language: nextLang,
                              code:
                                prev[currentQ.id]?.code &&
                                prev[currentQ.id]?.code !== STARTER_TEMPLATES[currentLang]
                                  ? prev[currentQ.id].code
                                  : STARTER_TEMPLATES[nextLang] || '',
                            },
                          }))
                        }}
                        className="h-8 rounded-md border border-input bg-background px-2.5 text-xs"
                      >
                        <option value="javascript">JavaScript (Node Sandbox)</option>
                        <option value="python">Python</option>
                        <option value="java">Java</option>
                        <option value="c">C</option>
                        <option value="csharp">C#</option>
                        <option value="cpp">C++</option>
                      </select>
                    </div>

                    <textarea
                      rows={11}
                      spellCheck={false}
                      value={currentCodeText}
                      onChange={(e) =>
                        setCodeMap((prev) => ({
                          ...prev,
                          [currentQ.id]: { code: e.target.value, language: currentLang },
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100 font-mono text-xs p-4 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 select-text"
                    />

                    {currentQ.testCases.length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {currentQ.testCases.map((tc, idx) => (
                          <div
                            key={tc.id}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs font-mono"
                          >
                            <p className="font-sans font-semibold text-slate-600 dark:text-slate-300 mb-1">
                              Sample Case {idx + 1}
                            </p>
                            <p className="whitespace-pre-wrap">Input: {tc.input}</p>
                            <p>Expected: {tc.expectedOutput}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        onClick={() => handleRunCode(currentQ.id)}
                        disabled={runningCode}
                        className="rounded-lg bg-blue-700 hover:bg-blue-800 text-white gap-2 h-9 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {runningCode ? 'Executing...' : 'Run Sample Cases & Save Code'}
                      </Button>
                    </div>

                    {codeRunResult[currentQ.id] && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 bg-slate-50 dark:bg-slate-800/40">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Sample Test Cases: {codeRunResult[currentQ.id].samplePassed} /{' '}
                          {codeRunResult[currentQ.id].sampleTotal} Passed
                          <span className="ml-2 font-normal text-slate-500">
                            (Hidden test cases will be evaluated after final submission)
                          </span>
                        </p>
                        {codeRunResult[currentQ.id].note && (
                          <p className="text-xs text-slate-500">{codeRunResult[currentQ.id].note}</p>
                        )}
                        <div className="space-y-1.5">
                          {codeRunResult[currentQ.id].sampleDetails?.map((d, i) => (
                            <div
                              key={d.testCaseId}
                              className={`text-xs font-mono p-2 rounded-lg ${
                                d.passed
                                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
                                  : 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300'
                              }`}
                            >
                              Sample {i + 1}: {d.passed ? 'PASSED' : 'FAILED'}
                              {!d.passed && (
                                <span>
                                  {' '}
                                  — Expected `{d.expectedOutput}`, Got `{d.actualOutput}`
                                  {d.error ? ` (${d.error})` : ''}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>

              {/* Official IIT CBT Bottom Action Strip */}
              <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2 rounded-b-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="rounded-lg gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      persistAnswer(currentQ.id, {
                        selectedOptionId: null,
                        answerText: null,
                        markedForReview: false,
                      })
                    }
                    className="rounded-lg gap-1.5 text-slate-600 dark:text-slate-300"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Clear Response
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      persistAnswer(currentQ.id, {
                        ...currentAns,
                        markedForReview: !currentAns.markedForReview,
                      })
                      if (currentIndex < questions.length - 1) {
                        setCurrentIndex((i) => i + 1)
                      }
                    }}
                    className="rounded-lg gap-1.5 bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {currentAns.markedForReview ? 'Unmark & Next' : 'Mark for Review & Next'}
                  </Button>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (currentIndex < questions.length - 1) {
                      setCurrentIndex((i) => i + 1)
                    } else {
                      setShowSubmitModal(true)
                    }
                  }}
                  className="rounded-lg gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4"
                >
                  {currentIndex < questions.length - 1 ? (
                    <>
                      Save & Next
                      <ChevronRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Review & Submit
                      <Send className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right IIT CBT Navigator Sidebar (1/4 width) */}
        <div className="space-y-4">
          {/* Candidate Card */}
          <Card className="bg-white dark:bg-slate-900 rounded-xl border-slate-200 dark:border-slate-800">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold shrink-0">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {exam.student?.name || 'Candidate'}
                </p>
                <p className="font-mono text-xs text-slate-500 truncate">
                  {exam.student?.rollNumber}
                  {exam.student?.branch ? ` • ${exam.student.branch}` : ''}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 5-State NTA/IIT Status Legend + Palette */}
          <Card className="bg-white dark:bg-slate-900 rounded-xl border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-3 pt-4 px-4 border-b border-slate-100 dark:border-slate-800">
              <CardTitle className="text-sm font-bold">Question Palette</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {/* 5-state legend */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">
                    {counts.answered}
                  </span>
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-red-500 text-white font-bold flex items-center justify-center text-[10px]">
                    {counts.notAnswered}
                  </span>
                  <span>Not Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold flex items-center justify-center text-[10px]">
                    {counts.notVisited}
                  </span>
                  <span>Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-purple-600 text-white font-bold flex items-center justify-center text-[10px]">
                    {counts.marked}
                  </span>
                  <span>Marked</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5">
                  <span className="relative w-5 h-5 rounded bg-purple-600 text-white font-bold flex items-center justify-center text-[10px]">
                    {counts.answeredAndMarked}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-white" />
                  </span>
                  <span>Answered & Marked for Review</span>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const isAns = isQuestionAnswered(q)
                    const isMarked = Boolean(answers[q.id]?.markedForReview)
                    const isVisited = Boolean(visitedIds[q.id])
                    const isCurrent = idx === currentIndex

                    let stateClass =
                      'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    if (isAns && isMarked) {
                      stateClass = 'bg-purple-600 text-white border-purple-700'
                    } else if (isMarked) {
                      stateClass = 'bg-purple-600 text-white border-purple-700'
                    } else if (isAns) {
                      stateClass = 'bg-emerald-600 text-white border-emerald-700'
                    } else if (isVisited) {
                      stateClass = 'bg-red-500 text-white border-red-600'
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`relative h-9 rounded-lg font-bold text-xs border transition-transform ${stateClass} ${
                          isCurrent ? 'ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900 scale-105' : ''
                        }`}
                      >
                        {idx + 1}
                        {isAns && isMarked && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
