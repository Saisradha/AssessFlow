'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import {
  PlusCircle,
  Play,
  Square,
  Award,
  Users,
  FileText,
  Clock,
  Settings2,
  Trash2,
  Activity,
} from 'lucide-react'

interface AssessmentRow {
  id: string
  title: string
  description: string | null
  duration: number
  totalMarks: number
  status: string
  createdAt: string
  _count: {
    questions: number
    candidateAssignments: number
    attempts: number
  }
}

const statusStyles: Record<string, string> = {
  LIVE: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
  SCHEDULED: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300',
  PUBLISHED: 'bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300',
  ENDED: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300',
  RESULTS_PUBLISHED: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300',
}

export default function AdminAssessmentsPage() {
  const [assessments, setAssessments] = useState<AssessmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const { toast } = useToast()

  const loadAssessments = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/assessments', { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        setAssessments(json.assessments || [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAssessments()
  }, [loadAssessments])

  const updateStatus = async (id: string, status: string) => {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/assessments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update status')
      toast({ title: 'Assessment updated', description: `Status changed to ${status}` })
      await loadAssessments()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Action failed',
      })
    } finally {
      setBusyId(null)
    }
  }

  const deleteAssessment = async (id: string, title: string) => {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/assessments/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to delete')
      toast({ title: 'Deleted', description: `"${title}" removed.` })
      await loadAssessments()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Cannot delete',
        description: err instanceof Error ? err.message : 'Action failed',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Assessments</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Create exams, launch them live for students, and publish results.
          </p>
        </div>
        <Link href="/admin/assessments/create">
          <Button className="rounded-xl gap-2 h-11 px-5">
            <PlusCircle className="h-4 w-4" />
            Create Assessment
          </Button>
        </Link>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-slate-500">Loading assessments...</Card>
      ) : assessments.length === 0 ? (
        <Card className="p-12 text-center space-y-4">
          <FileText className="h-12 w-12 text-slate-300 mx-auto" />
          <div>
            <h3 className="text-lg font-semibold">No Assessments Yet</h3>
            <p className="text-sm text-slate-500 mt-1">Create your first assessment to get started.</p>
          </div>
          <Link href="/admin/assessments/create">
            <Button className="rounded-xl">Create Assessment</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {assessments.map((a) => (
            <Card key={a.id} className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <CardHeader className="pb-3">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <CardTitle className="text-xl">{a.title}</CardTitle>
                      <Badge variant="outline" className={statusStyles[a.status] || ''}>
                        {a.status === 'LIVE' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse mr-1.5" />
                        )}
                        {a.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    {a.description && (
                      <CardDescription className="max-w-2xl">{a.description}</CardDescription>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {a.status !== 'LIVE' && (
                      <Button
                        size="sm"
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                        disabled={busyId === a.id}
                        onClick={() => updateStatus(a.id, 'LIVE')}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Go Live
                      </Button>
                    )}
                    {a.status === 'LIVE' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg text-amber-700 border-amber-300 hover:bg-amber-50 gap-1.5"
                        disabled={busyId === a.id}
                        onClick={() => updateStatus(a.id, 'ENDED')}
                      >
                        <Square className="h-3.5 w-3.5" />
                        End Exam
                      </Button>
                    )}
                    {['ENDED', 'RESULTS_PUBLISHED'].includes(a.status) && <Link href={`/admin/results/${a.id}`}><Button variant="outline">View results</Button></Link>}
                    {(a.status === 'ENDED' || a.status === 'LIVE') && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg text-purple-700 border-purple-300 hover:bg-purple-50 gap-1.5"
                        disabled={busyId === a.id}
                        onClick={() => updateStatus(a.id, 'RESULTS_PUBLISHED')}
                      >
                        <Award className="h-3.5 w-3.5" />
                        Publish Results
                      </Button>
                    )}
                    <Link href={`/admin/assessments/${a.id}`}>
                      <Button size="sm" variant="outline" className="rounded-lg gap-1.5">
                        <Settings2 className="h-3.5 w-3.5" />
                        Configure
                      </Button>
                    </Link>
                    <Link href={`/admin/monitor?assessmentId=${a.id}`}>
                      <Button size="sm" variant="ghost" className="rounded-lg gap-1.5">
                        <Activity className="h-3.5 w-3.5" />
                        Monitor
                      </Button>
                    </Link>
                    {a._count.attempts === 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
                        disabled={busyId === a.id}
                        onClick={() => deleteAssessment(a.id, a.title)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {a.duration} mins
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-slate-400" />
                    {a._count.questions} questions ({a.totalMarks} marks)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-slate-400" />
                    {a._count.candidateAssignments} assigned
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-slate-400" />
                    {a._count.attempts} attempts
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
