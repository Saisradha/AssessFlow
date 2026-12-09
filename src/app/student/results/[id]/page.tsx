'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, CheckCircle2, XCircle, Trophy, Award, Clock, ShieldCheck } from 'lucide-react'

interface StudentResultPayload {
  resultsPublished: boolean
  student?: { name: string; rollNumber: string }
  assessment: {
    id: string
    title: string
    totalMarks?: number
    duration: number
    status: string
  }
  attempt: {
    id: string
    startedAt: string | null
    submittedAt: string | null
    score?: number
    percentage?: number
    answeredCount: number
    totalQuestions: number
  }
  result?: {
    rawScore: number
    percentage: number
    qualified: boolean
    rank: number | null
  } | null
  breakdown?: Array<{
    questionId: string
    order: number
    title: string
    type: string
    marks: number
    explanation: string | null
    studentAnswerText: string
    correctAnswerText: string
    isCorrect: boolean
  }>
}

export default function StudentResultDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const [data, setData] = useState<StudentResultPayload | null>(null)
  const [loading, setLoading] = useState(true)

  const loadResult = useCallback(async () => {
    try {
      const res = await fetch(`/api/student/results/${id}`, { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadResult()
    // Auto-poll every 5s while waiting for admin to publish results
    const timer = setInterval(loadResult, 5000)
    return () => clearInterval(timer)
  }, [loadResult])

  if (loading) {
    return <div className="container mx-auto p-6 max-w-4xl text-slate-500">Loading submission status...</div>
  }

  if (!data) {
    return (
      <div className="container mx-auto p-6 max-w-4xl space-y-4">
        <Link href="/student/dashboard">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
        <Card className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900">
          Submission not found yet. Complete the examination to view your status.
        </Card>
      </div>
    )
  }

  // Official Submission Receipt (when admin has NOT published results yet)
  if (!data.resultsPublished) {
    return (
      <div className="container mx-auto p-6 max-w-2xl space-y-6">
        <Link href="/student/dashboard">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>

        <Card className="bg-white dark:bg-slate-900 overflow-hidden shadow-lg rounded-2xl">
          <div className="h-2 bg-gradient-to-r from-emerald-500 to-blue-600" />
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 mb-2">
                Submission Confirmed
              </Badge>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {data.assessment.title}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Your responses have been securely encrypted and recorded.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 text-xs">
              <div>
                <p className="text-slate-500">Candidate</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {data.student?.name} ({data.student?.rollNumber})
                </p>
              </div>
              <div>
                <p className="text-slate-500">Submitted At</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {data.attempt.submittedAt
                    ? new Date(data.attempt.submittedAt).toLocaleString()
                    : 'Just now'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Questions Answered</p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {data.attempt.answeredCount} / {data.attempt.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Reference ID</p>
                <p className="font-mono text-slate-700 dark:text-slate-300 truncate">
                  {data.attempt.id.slice(0, 12)}...
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 text-xs text-blue-800 dark:text-blue-300 flex items-center justify-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                Scores, ranks, and answer keys are hidden until the Administrator publishes results. This page refreshes automatically.
              </span>
            </div>

            <Link href="/student/dashboard" className="block">
              <Button className="w-full rounded-xl">Return to Student Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Published Scorecard View
  const score = data.result?.rawScore ?? data.attempt.score ?? 0
  const pct = data.result?.percentage ?? data.attempt.percentage ?? 0
  const qualified = data.result?.qualified ?? pct >= 40

  return (
    <div className="container mx-auto p-6 max-w-4xl space-y-6">
      <Link href="/student/dashboard">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
      </Link>

      <Card className="bg-white dark:bg-slate-900 overflow-hidden shadow-md rounded-2xl">
        <div className="h-2 bg-gradient-to-r from-blue-600 to-indigo-600" />
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-2xl">{data.assessment.title}</CardTitle>
              <p className="text-sm text-slate-500 mt-1">Official Published Score Report</p>
            </div>
            <Badge
              className={
                qualified
                  ? 'bg-emerald-100 text-emerald-700 text-sm px-3 py-1'
                  : 'bg-red-100 text-red-700 text-sm px-3 py-1'
              }
            >
              {qualified ? 'Qualified' : 'Not Qualified'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3 text-center">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs text-slate-500">Score</p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {score}{' '}
                <span className="text-base font-normal text-slate-500">
                  / {data.assessment.totalMarks}
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs text-slate-500">Percentage</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{pct}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Rank
              </p>
              <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                #{data.result?.rank ?? '—'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Award className="h-5 w-5 text-blue-600" />
          Question Breakdown
        </h2>
        {data.breakdown?.map((q) => (
          <Card key={q.questionId} className="bg-white dark:bg-slate-900">
            <CardContent className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {q.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                  )}
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                    Q{q.order}. {q.title}
                  </h3>
                </div>
                <Badge variant="outline">{q.marks} marks</Badge>
              </div>
              <div className="pl-7 text-xs space-y-1">
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Your Answer:</span> {q.studentAnswerText}
                </p>
                <p className="text-emerald-700 dark:text-emerald-400">
                  <span className="font-medium">Correct Answer:</span> {q.correctAnswerText}
                </p>
                {q.explanation && <p className="text-slate-500 pt-1 italic">{q.explanation}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
