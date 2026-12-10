'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { QuestionPoolPicker, PoolQuestionItem, QuestionMarkConfig } from '@/components/admin/question-pool-picker'
import {
  ArrowLeft,
  CheckSquare,
  Square,
  Play,
  Square as StopIcon,
  Users,
  Megaphone,
  Activity,
  Award,
  Save,
  Search,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'

interface AssessmentDetail {
  id: string
  title: string
  description: string | null
  duration: number
  totalMarks: number
  questionsPerStudent: number | null
  shuffleQuestions: boolean
  shuffleOptions: boolean
  status: string
  questions: Array<{ questionId: string; order: number; marks: number; negativeMarks: number; question: PoolQuestionItem }>
  candidateAssignments: Array<{
    id: string
    isActive: boolean
    student: { id: string; rollNumber: string; name: string; branch: string | null }
  }>
  announcements: Array<{ id: string; title: string; message: string; createdAt: string }>
}

interface AccessStudent {
  id: string
  rollNumber: string
  name: string
  branch: string | null
  section: string | null
  hasAccess: boolean
}

export default function ManageAssessmentPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { toast } = useToast()

  const [assessment, setAssessment] = useState<AssessmentDetail | null>(null)
  const [bankQuestions, setBankQuestions] = useState<PoolQuestionItem[]>([])
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([])
  const [questionMarks, setQuestionMarks] = useState<Record<string, QuestionMarkConfig>>({})
  const [accessStudents, setAccessStudents] = useState<AccessStudent[]>([])
  const [accessSearch, setAccessSearch] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [duration, setDuration] = useState(45)
  const [questionsPerStudent, setQuestionsPerStudent] = useState<number>(0)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const [annTitle, setAnnTitle] = useState('')
  const [annMsg, setAnnMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const loadData = useCallback(async () => {
    const [aRes, qRes] = await Promise.all([
      fetch(`/api/admin/assessments/${id}`, { cache: 'no-store' }),
      fetch('/api/admin/questions', { cache: 'no-store' }),
    ])
    if (aRes.ok && qRes.ok) {
      const aJson = await aRes.json()
      const qJson = await qRes.json()
      const a: AssessmentDetail = aJson.assessment
      const bank: PoolQuestionItem[] = qJson.questions || []
      setAssessment(a)
      setBankQuestions(bank)
      setTitle(a.title)
      setDescription(a.description || '')
      setDuration(a.duration)
      setQuestionsPerStudent(a.questionsPerStudent || 0)
      setShuffleQuestions(a.shuffleQuestions ?? true)
      setShuffleOptions(a.shuffleOptions ?? true)
      setSelectedQuestionIds(a.questions.map((q) => q.questionId))

      const initMarks: Record<string, QuestionMarkConfig> = {}
      for (const q of bank) {
        initMarks[q.id] = { marks: q.marks, negativeMarks: q.negativeMarks ?? 0 }
      }
      for (const aq of a.questions) {
        initMarks[aq.questionId] = { marks: aq.marks, negativeMarks: aq.negativeMarks ?? 0 }
      }
      setQuestionMarks(initMarks)
    } else {
      if (aRes.ok) {
        const aJson = await aRes.json()
        const a: AssessmentDetail = aJson.assessment
        setAssessment(a)
        setTitle(a.title)
        setDescription(a.description || '')
        setDuration(a.duration)
        setQuestionsPerStudent(a.questionsPerStudent || 0)
        setShuffleQuestions(a.shuffleQuestions ?? true)
        setShuffleOptions(a.shuffleOptions ?? true)
        setSelectedQuestionIds(a.questions.map((q) => q.questionId))
      }
      if (qRes.ok) {
        const qJson = await qRes.json()
        setBankQuestions(qJson.questions || [])
      }
    }
  }, [id])

  const loadAccess = useCallback(async () => {
    const qs = accessSearch ? `?search=${encodeURIComponent(accessSearch)}` : ''
    const res = await fetch(`/api/admin/assessments/${id}/access${qs}`, { cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setAccessStudents(json.students || [])
    }
  }, [id, accessSearch])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    loadAccess()
  }, [loadAccess])

  const saveDetails = async (overrideStatus?: string) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/assessments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          duration,
          questionsPerStudent: questionsPerStudent > 0 ? questionsPerStudent : null,
          shuffleQuestions,
          shuffleOptions,
          status: overrideStatus ?? assessment?.status,
          questionIds: selectedQuestionIds,
          questionConfigs: selectedQuestionIds.map((qid) => ({
            questionId: qid,
            marks: questionMarks[qid]?.marks ?? 4,
            negativeMarks: questionMarks[qid]?.negativeMarks ?? 0,
          })),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save')
      toast({ title: 'Saved', description: 'Assessment updated successfully.' })
      await loadData()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Save failed',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleAccessAction = async (
    action: 'TOGGLE_STUDENT' | 'GRANT_ALL' | 'REVOKE_ALL',
    studentId?: string,
    isActive?: boolean
  ) => {
    const res = await fetch(`/api/admin/assessments/${id}/access`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, studentId, isActive }),
    })
    if (res.ok) {
      toast({
        title: 'Student Access Updated',
        description:
          action === 'GRANT_ALL'
            ? 'All students now have real-time access.'
            : action === 'REVOKE_ALL'
              ? 'Access revoked for all students.'
              : isActive
                ? 'Access granted in real time.'
                : 'Access revoked in real time.',
      })
      await Promise.all([loadAccess(), loadData()])
    }
  }

  const sendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!annTitle.trim() || !annMsg.trim()) return
    const res = await fetch('/api/admin/monitor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'BROADCAST',
        assessmentId: id,
        title: annTitle,
        message: annMsg,
      }),
    })
    if (res.ok) {
      toast({ title: 'Announcement Sent', description: 'Visible immediately to live examinees.' })
      setAnnTitle('')
      setAnnMsg('')
      await loadData()
    }
  }

  if (!assessment) {
    return <div className="container mx-auto p-6 max-w-5xl text-slate-500">Loading assessment...</div>
  }

  const activeAssignedCount = assessment.candidateAssignments.filter((c) => c.isActive).length

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/assessments">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{assessment.title}</h1>
              <Badge>{assessment.status}</Badge>
            </div>
            <p className="text-sm text-slate-500">
              {activeAssignedCount} students with active access • {assessment.totalMarks} total marks
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {assessment.status !== 'LIVE' ? (
            <Button
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
              disabled={saving}
              onClick={() => saveDetails('LIVE')}
            >
              <Play className="h-4 w-4" />
              Go Live
            </Button>
          ) : (
            <Button
              variant="outline"
              className="rounded-xl text-amber-700 border-amber-300 gap-1.5"
              disabled={saving}
              onClick={() => saveDetails('ENDED')}
            >
              <StopIcon className="h-4 w-4" />
              End Exam
            </Button>
          )}
          <Link href={`/admin/monitor?assessmentId=${id}`}>
            <Button variant="outline" className="rounded-xl gap-1.5">
              <Activity className="h-4 w-4" />
              Live Monitor
            </Button>
          </Link>
          <Link href={`/admin/results/${id}`}>
            <Button variant="outline" className="rounded-xl gap-1.5">
              <Award className="h-4 w-4" />
              Results
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-lg">Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Questions per Student (0 = all)</Label>
                <Input
                  type="number"
                  min={0}
                  value={questionsPerStudent}
                  onChange={(e) => setQuestionsPerStudent(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <button type="button" onClick={() => setShuffleQuestions((v) => !v)} className="flex items-center gap-1.5">
                {shuffleQuestions ? <CheckSquare className="h-4 w-4 text-blue-600" /> : <Square className="h-4 w-4 text-slate-400" />}
                Randomize question set/order per student
              </button>
              <button type="button" onClick={() => setShuffleOptions((v) => !v)} className="flex items-center gap-1.5">
                {shuffleOptions ? <CheckSquare className="h-4 w-4 text-blue-600" /> : <Square className="h-4 w-4 text-slate-400" />}
                Shuffle MCQ options
              </button>
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="rounded-xl gap-2" disabled={saving} onClick={() => saveDetails()}>
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-blue-600" />
              Live Announcements
            </CardTitle>
            <CardDescription>Broadcast messages to students taking this exam</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={sendAnnouncement} className="space-y-3">
              <Input
                placeholder="Announcement title (e.g., Time Update)"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
              />
              <Input
                placeholder="Message to students..."
                value={annMsg}
                onChange={(e) => setAnnMsg(e.target.value)}
              />
              <Button type="submit" size="sm" className="rounded-lg">
                Send Live Announcement
              </Button>
            </form>
            {assessment.announcements.length > 0 && (
              <div className="space-y-2 pt-2 border-t dark:border-slate-800">
                {assessment.announcements.map((ann) => (
                  <div key={ann.id} className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-900/20 text-xs">
                    <p className="font-semibold text-blue-900 dark:text-blue-200">{ann.title}</p>
                    <p className="text-blue-700 dark:text-blue-300">{ann.message}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Real-Time Student Access Control */}
      <Card className="bg-white dark:bg-slate-900">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              Real-Time Student Access Control
            </CardTitle>
            <CardDescription>
              Grant or revoke exam access for students in real time. Changes apply within 3 seconds.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
              onClick={() => handleAccessAction('GRANT_ALL')}
            >
              <ShieldCheck className="h-4 w-4" />
              Grant All
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg text-red-600 border-red-200 gap-1.5"
              onClick={() => handleAccessAction('REVOKE_ALL')}
            >
              <ShieldOff className="h-4 w-4" />
              Revoke All
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search student roll number or name..."
              value={accessSearch}
              onChange={(e) => setAccessSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-72 overflow-y-auto pr-1">
            {accessStudents.map((stu) => (
              <div
                key={stu.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-medium text-slate-900 dark:text-white truncate">{stu.name}</p>
                  <p className="font-mono text-xs text-slate-500">{stu.rollNumber}</p>
                </div>
                <Button
                  size="sm"
                  variant={stu.hasAccess ? 'default' : 'outline'}
                  className={`h-8 text-xs rounded-lg ${
                    stu.hasAccess ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''
                  }`}
                  onClick={() => handleAccessAction('TOGGLE_STUDENT', stu.id, !stu.hasAccess)}
                >
                  {stu.hasAccess ? 'Granted' : 'Grant'}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg">Question Pool ({selectedQuestionIds.length} selected)</CardTitle>
          <CardDescription>Filter by topic, type, or difficulty, then click Save Changes above</CardDescription>
        </CardHeader>
        <CardContent>
          <QuestionPoolPicker
            questions={bankQuestions}
            selectedIds={selectedQuestionIds}
            onChange={setSelectedQuestionIds}
            questionMarks={questionMarks}
            onMarksChange={(qid, marks, negativeMarks) =>
              setQuestionMarks((prev) => ({ ...prev, [qid]: { marks, negativeMarks } }))
            }
            onBulkMarksChange={(qIds, marks, negativeMarks) =>
              setQuestionMarks((prev) => {
                const next = { ...prev }
                for (const qid of qIds) next[qid] = { marks, negativeMarks }
                return next
              })
            }
          />
        </CardContent>
      </Card>
    </div>
  )
}
