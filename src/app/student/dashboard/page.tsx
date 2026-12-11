'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { startDashboardPolling } from '@/lib/dashboard-polling'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Clock,
  FileText,
  CheckCircle2,
  Calendar,
  GraduationCap,
  Award,
  PlayCircle,
  ArrowRight,
  Radio,
  Trophy,
} from 'lucide-react'

interface StudentAssessmentItem {
  assessment: {
    id: string
    title: string
    description: string | null
    duration: number
    totalMarks: number
    status: string
    scheduledStart: string | null
    questionCount: number
  }
  attemptStatus: string
  resultsPublished: boolean
  score: number | null
  percentage: number | null
  qualified: boolean | null
  rank: number | null
}

interface DashboardResponse {
  student: { id: string; name: string; rollNumber: string; branch: string | null }
  assessments: StudentAssessmentItem[]
  serverTime: string
}

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncFailed, setSyncFailed] = useState(false)

  useEffect(() => startDashboardPolling(document, async (signal) => {
    const res = await fetch('/api/student/dashboard', { cache: 'no-store', signal })
    if (!res.ok) throw new Error('Dashboard refresh failed')
    const json: DashboardResponse = await res.json()
    if (signal.aborted) return
    setData(json)
    setSyncFailed(false)
    setLoading(false)
  }, () => {
    setSyncFailed(true)
    setLoading(false)
  }), [])

  const assessments = data?.assessments || []
  const liveOrInProgress = assessments.filter(
    (a) =>
      (a.assessment.status === 'LIVE' || a.attemptStatus === 'IN_PROGRESS') &&
      a.attemptStatus !== 'COMPLETED' &&
      a.attemptStatus !== 'FINALIZED'
  )
  const upcoming = assessments.filter(
    (a) =>
      (a.assessment.status === 'SCHEDULED' || a.assessment.status === 'PUBLISHED') &&
      a.attemptStatus === 'NOT_STARTED'
  )
  const completed = assessments.filter(
    (a) => a.attemptStatus === 'COMPLETED' || a.attemptStatus === 'FINALIZED'
  )

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Welcome{data?.student ? `, ${data.student.name}` : ''}
              </h1>
              <Badge variant="outline" className="gap-1.5">
                <span className={syncFailed ? "h-2 w-2 rounded-full bg-amber-500" : "h-2 w-2 rounded-full bg-emerald-500"} />
                {syncFailed ? "Retrying sync" : "Live Sync"}
              </Badge>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {data?.student ? `Roll Number: ${data.student.rollNumber}` : syncFailed ? 'Student profile unavailable' : 'Loading student profile...'}
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium text-slate-500 mb-1">Live Now</CardTitle>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">
                {liveOrInProgress.length}
              </div>
              <p className="text-xs text-slate-500 mt-1">Ready to start or resume</p>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-3">
              <Radio className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium text-slate-500 mb-1">Upcoming</CardTitle>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">{upcoming.length}</div>
              <p className="text-xs text-slate-500 mt-1">Scheduled exams</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
              <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium text-slate-500 mb-1">Completed</CardTitle>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">{completed.length}</div>
              <p className="text-xs text-slate-500 mt-1">Submitted assessments</p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-medium text-slate-500 mb-1">Total Assigned</CardTitle>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">{assessments.length}</div>
              <p className="text-xs text-slate-500 mt-1">All examinations</p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3">
              <FileText className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {syncFailed && !data ? (
        <Card role="status" className="p-10 text-center text-slate-500">Could not load your assessments. Retrying automatically.</Card>
      ) : loading && !data ? (
        <Card className="p-10 text-center text-slate-500">Loading your assessments...</Card>
      ) : (
        <div className="space-y-8">
          {/* Live & In Progress */}
          {liveOrInProgress.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-red-500" />
                Live & In Progress
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {liveOrInProgress.map((item) => {
                  const inProgress = item.attemptStatus === 'IN_PROGRESS'
                  return (
                    <Card
                      key={item.assessment.id}
                      className="relative overflow-hidden border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900 shadow-sm hover:shadow-lg transition-all"
                    >
                      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 to-indigo-600" />
                      <CardContent className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                              {item.assessment.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              {item.assessment.questionCount} questions • {item.assessment.duration} min •{' '}
                              {item.assessment.totalMarks} marks
                            </p>
                          </div>
                          <Badge className={inProgress ? 'bg-amber-500 text-white' : 'bg-red-600 text-white'}>
                            {inProgress ? 'In Progress' : 'Live Now'}
                          </Badge>
                        </div>
                        {item.assessment.description && (
                          <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                            {item.assessment.description}
                          </p>
                        )}
                        <Link href={`/student/examinations/${item.assessment.id}`} className="block">
                          <Button className="w-full rounded-xl gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                            {inProgress ? 'Resume Examination' : 'Enter Examination'}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </section>
          )}

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-500" />
                Upcoming Assessments
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((item) => (
                  <Card key={item.assessment.id} className="bg-white dark:bg-slate-900">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-slate-900 dark:text-white">{item.assessment.title}</h3>
                        <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
                          Upcoming
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {item.assessment.duration} min
                        </span>
                        <span className="flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" />
                          {item.assessment.totalMarks} marks
                        </span>
                      </p>
                      <Link href={`/student/examinations/${item.assessment.id}`} className="block">
                        <Button variant="outline" className="w-full rounded-xl">
                          View Lobby
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="h-5 w-5 text-emerald-500" />
                Completed Assessments
              </h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {completed.map((item) => (
                  <Card key={item.assessment.id} className="bg-white dark:bg-slate-900">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">
                            {item.assessment.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.resultsPublished
                              ? `Score: ${item.score ?? 0}/${item.assessment.totalMarks} (${item.percentage ?? 0}%)${item.rank ? ` • Rank #${item.rank}` : ''}`
                              : 'Submitted • Results pending publication'}
                          </p>
                        </div>
                        <Badge className={item.resultsPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}>
                          {item.resultsPublished ? 'Published' : 'Submitted'}
                        </Badge>
                      </div>
                      <Link href={`/student/results/${item.assessment.id}`} className="block">
                        <Button variant="outline" className="w-full rounded-xl gap-2">
                          {item.resultsPublished ? 'View Result & Review' : 'View Submission Receipt'}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {assessments.length === 0 && (
            <Card className="p-12 text-center bg-white dark:bg-slate-900">
              <GraduationCap className="h-14 w-14 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-semibold">No Assessments Assigned Yet</h3>
              <p className="text-sm text-slate-500 mt-1">
                When an administrator launches an exam for you, it will appear here automatically.
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
