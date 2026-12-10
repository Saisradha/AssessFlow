'use client'

import { Suspense, useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Megaphone,
  Pause,
  Play,
  Radio,
  Send,
  StopCircle,
  Users,
} from 'lucide-react'

interface AttemptFlagEvent {
  id: string
  eventType: string
  createdAt: string
  hasPhoto: boolean
  reason?: string | null
}

interface MonitorAttempt {
  id: string
  status: string
  score: number
  percentage: number
  timeRemaining: number
  answeredCount: number
  totalQuestions: number
  lastSeenSecAgo: number
  proctoringCount: number
  redFlags?: number
  yellowFlags?: number
  recentEvents?: AttemptFlagEvent[]
  student: { id: string; rollNumber: string; name: string; branch: string | null }
  assessment: { id: string; title: string; duration: number; totalMarks: number }
}

interface MonitorData {
  assessments: Array<{ id: string; title: string; status: string; duration: number }>
  attempts: MonitorAttempt[]
  recentEvents: Array<{
    id: string
    hasPhoto?: boolean
    reason?: string | null
    eventType: string
    createdAt: string
    attempt: {
      student: { name: string; rollNumber: string }
      assessment: { title: string }
    }
  }>
  announcements: Array<{
    id: string
    title: string
    message: string
    createdAt: string
    assessment: { title: string }
  }>
  serverTime: string
}

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function MonitorContent() {
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    searchParams.get('assessmentId') || 'ALL'
  )
  const [live, setLive] = useState(true)
  const [data, setData] = useState<MonitorData | null>(null)
  const [annAssessmentId, setAnnAssessmentId] = useState('')
  const [annTitle, setAnnTitle] = useState('')
  const [annMessage, setAnnMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null)

  const fetchMonitor = useCallback(async () => {
    const params = new URLSearchParams()
    if (selectedAssessmentId !== 'ALL') {
      params.set('assessmentId', selectedAssessmentId)
    }
    const res = await fetch(`/api/admin/monitor?${params.toString()}`, { cache: 'no-store' })
    if (res.ok) {
      const json: MonitorData = await res.json()
      setData(json)
      if (!annAssessmentId && json.assessments.length > 0) {
        const liveExam = json.assessments.find((a) => a.status === 'LIVE') || json.assessments[0]
        setAnnAssessmentId(liveExam.id)
      }
    }
  }, [selectedAssessmentId, annAssessmentId])

  useEffect(() => {
    fetchMonitor()
    if (!live) return
    const timer = setInterval(fetchMonitor, 2000)
    return () => clearInterval(timer)
  }, [fetchMonitor, live])

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!annAssessmentId || !annTitle.trim() || !annMessage.trim()) return
    setSending(true)
    try {
      const res = await fetch('/api/admin/monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'BROADCAST',
          assessmentId: annAssessmentId,
          title: annTitle,
          message: annMessage,
        }),
      })
      if (!res.ok) throw new Error('Broadcast failed')
      toast({ title: 'Announcement Broadcasted', description: 'Live candidates will see it within 3 seconds.' })
      setAnnTitle('')
      setAnnMessage('')
      await fetchMonitor()
    } catch {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to send announcement' })
    } finally {
      setSending(false)
    }
  }

  const handleForceSubmit = async (attemptId: string, name: string) => {
    const res = await fetch('/api/admin/monitor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'FORCE_SUBMIT', attemptId }),
    })
    if (res.ok) {
      toast({ title: 'Attempt Finalized', description: `Submitted and evaluated ${name}'s test.` })
      await fetchMonitor()
    }
  }

  const attempts = data?.attempts || []
  const inProgressCount = attempts.filter((a) => a.status === 'IN_PROGRESS').length
  const completedCount = attempts.filter((a) => a.status === 'COMPLETED').length
  const eventsCount = data?.recentEvents.length || 0

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Live Monitor</h1>
            <Badge
              variant="outline"
              className={
                live
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 gap-1.5'
                  : 'border-slate-200 bg-slate-100 text-slate-600'
              }
            >
              <span className={`h-2 w-2 rounded-full ${live ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              {live ? 'Live • 2s sync' : 'Paused'}
            </Badge>
          </div>
          <p className="text-slate-500 mt-1">
            Real-time tracking of active examinees, answers, timers, and proctoring alerts.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedAssessmentId}
            onChange={(e) => setSelectedAssessmentId(e.target.value)}
            className="h-10 rounded-xl border border-input bg-white dark:bg-slate-900 px-3 text-sm"
          >
            <option value="ALL">All Assessments</option>
            {data?.assessments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} ({a.status})
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            onClick={() => setLive((v) => !v)}
            className="rounded-xl gap-1.5"
          >
            {live ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {live ? 'Pause' : 'Resume'}
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Writing Now</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{inProgressCount}</p>
            </div>
            <Radio className="h-8 w-8 text-blue-500/80" />
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Completed</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{completedCount}</p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-emerald-500/80" />
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Proctoring Flags</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{eventsCount}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-amber-500/80" />
          </CardContent>
        </Card>
        <Card className="bg-white dark:bg-slate-900">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Exams</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {data?.assessments.filter((a) => a.status === 'LIVE').length ?? 0}
              </p>
            </div>
            <Users className="h-8 w-8 text-slate-400" />
          </CardContent>
        </Card>
      </div>

      {/* Candidate Attempts Table */}
      <Card className="bg-white dark:bg-slate-900 overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Live Candidate Sessions
          </CardTitle>
          <CardDescription>Updated automatically every 2 seconds</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 border-y">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Assessment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Time Left</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No active or completed attempts yet. Have a student open `/student/dashboard` and start an exam.
                  </td>
                </tr>
              ) : (
                attempts.map((att) => {
                  const pct =
                    att.totalQuestions > 0
                      ? Math.round((att.answeredCount / att.totalQuestions) * 100)
                      : 0
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">{att.student.name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {att.student.rollNumber} •{' '}
                          {att.lastSeenSecAgo < 10 ? 'Online now' : `${att.lastSeenSecAgo}s ago`}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {att.assessment.title}
                      </td>
                      <td className="px-4 py-3">
                        {att.status === 'IN_PROGRESS' ? (
                          <Badge className="bg-blue-600 text-white gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                            IN PROGRESS
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                            {att.status} ({att.score}/{att.assessment.totalMarks})
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                            {att.answeredCount}/{att.totalQuestions}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {att.status === 'IN_PROGRESS' ? (
                          <span className="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {formatTimer(att.timeRemaining)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {att.proctoringCount > 0 ? (
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(att.redFlags ?? 0) > 0 && (
                                <Badge variant="outline" className="border-red-400 text-red-700 bg-red-50 dark:bg-red-950/60 dark:text-red-300 gap-1">
                                  <Flag className="h-3 w-3" />
                                  {att.redFlags} Red
                                </Badge>
                              )}
                              {(att.yellowFlags ?? 0) > 0 && (
                                <Badge variant="outline" className="border-amber-300 text-amber-800 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300 gap-1">
                                  <Flag className="h-3 w-3" />
                                  {att.yellowFlags} Yellow
                                </Badge>
                              )}
                              {att.redFlags === undefined && (
                                <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50">
                                  {att.proctoringCount} alert(s)
                                </Badge>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedAttemptId((cur) => (cur === att.id ? null : att.id))
                                }
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-600 hover:underline"
                              >
                                {expandedAttemptId === att.id ? 'Hide' : 'Details'}
                                {expandedAttemptId === att.id ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </button>
                            </div>
                            {expandedAttemptId === att.id && att.recentEvents && (
                              <div className="mt-2 space-y-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2 text-[11px] max-w-xs">
                                {att.recentEvents.map((ev) => (
                                  <div key={ev.id} className="border-b border-slate-200/60 dark:border-slate-700/60 pb-1 last:border-0 last:pb-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-semibold">
                                        {ev.eventType.replace(/_/g, ' ')}
                                      </span>
                                      <span className="text-slate-400">
                                        {new Date(ev.createdAt).toLocaleTimeString()}
                                      </span>
                                    </div>
                                    {ev.reason && <p className="text-slate-600 dark:text-slate-300">{ev.reason}</p>}
                                    {ev.hasPhoto && (
                                      <details className="mt-1">
                                        <summary className="cursor-pointer text-blue-600">View snapshot</summary>
                                        <img
                                          loading="lazy"
                                          src={`/api/admin/flag-photo/${ev.id}`}
                                          width={200}
                                          alt="Camera frame at alert time"
                                          className="mt-1 rounded border"
                                        />
                                      </details>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            0 Flags (Clean)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {att.status === 'IN_PROGRESS' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50 gap-1"
                            onClick={() => handleForceSubmit(att.id, att.student.name)}
                          >
                            <StopCircle className="h-3.5 w-3.5" />
                            Force Submit
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Broadcast Announcement */}
        <Card className="bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-blue-600" />
              Broadcast Live Announcement
            </CardTitle>
            <CardDescription>Pushes immediately to active student exam screens</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBroadcast} className="space-y-3">
              <select
                value={annAssessmentId}
                onChange={(e) => setAnnAssessmentId(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {data?.assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
              <Input
                placeholder="Announcement Title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                required
              />
              <Input
                placeholder="Message to candidates..."
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                required
              />
              <Button type="submit" disabled={sending} className="rounded-xl gap-2">
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Broadcast Now'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Proctoring Feed */}
        <Card className="bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Proctoring Event Feed
            </CardTitle>
            <CardDescription>Latest tab switches, window blurs, and copy attempts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-72 overflow-y-auto">
            {!data || data.recentEvents.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No proctoring alerts recorded yet.</p>
            ) : (
              data.recentEvents.map((ev) => {
                const isRed =
                  ev.eventType === 'SUSPICIOUS_ACTIVITY' || ev.eventType === 'MULTIPLE_SESSION'
                return (
                  <div
                    key={ev.id}
                    className={`flex items-start justify-between gap-3 p-2.5 rounded-lg border text-xs ${
                      isRed
                        ? 'bg-red-50/70 dark:bg-red-950/20 border-red-200 dark:border-red-900/50'
                        : 'bg-amber-50/70 dark:bg-amber-900/10 border-amber-200/70 dark:border-amber-900/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {ev.attempt.student.rollNumber} ({ev.attempt.student.name})
                      </span>
                      <p className="text-slate-500">{ev.attempt.assessment.title}</p>
                      {ev.reason && (
                        <p className="text-slate-700 dark:text-slate-300 mt-0.5">{ev.reason}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <Badge
                        variant="outline"
                        className={
                          isRed
                            ? 'text-red-700 border-red-400 bg-red-50 dark:bg-red-950/50 dark:text-red-300'
                            : 'text-amber-800 border-amber-300 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300'
                        }
                      >
                        {isRed ? 'Red flag: ' : 'Yellow flag: '}
                        {ev.eventType.replace(/_/g, ' ')}
                      </Badge>
                      {ev.hasPhoto && (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-blue-600">Review photo</summary>
                          <img
                            loading="lazy"
                            src={`/api/admin/flag-photo/${ev.id}`}
                            width={240}
                            alt="Camera frame recorded at alert time"
                            className="mt-1 rounded border ml-auto"
                          />
                        </details>
                      )}
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(ev.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function AdminMonitorPage() {
  return (
    <Suspense fallback={<div className="container mx-auto p-6 text-slate-500">Loading Live Monitor...</div>}>
      <MonitorContent />
    </Suspense>
  )
}
