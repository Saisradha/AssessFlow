'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { ArrowLeft, Download, Award, Trophy } from 'lucide-react'

interface ResultEntry {
  id: string
  rawScore: number
  percentage: number
  qualified: boolean
  rank: number | null
  attempt: {
    submittedAt: string | null
    student: {
      rollNumber: string
      name: string
      email: string | null
      branch: string | null
      section: string | null
    }
    proctoringEvents: {id:string; createdAt:string}[]
    _count: { proctoringEvents: number }
  }
}

export default function AssessmentResultDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { toast } = useToast()

  const [assessment, setAssessment] = useState<{
    id: string
    title: string
    totalMarks: number
    status: string
  } | null>(null)
  const [results, setResults] = useState<ResultEntry[]>([])

  const loadResults = useCallback(async () => {
    const res = await fetch(`/api/admin/results/${id}`, { cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setAssessment(json.assessment)
      setResults(json.results || [])
    }
  }, [id])

  useEffect(() => {
    loadResults()
  }, [loadResults])

  const publishResults = async () => {
    const res = await fetch(`/api/admin/results/${id}`, { method: 'POST' })
    if (res.ok) {
      toast({ title: 'Results Published', description: 'Students can now view published standings.' })
      await loadResults()
    }
  }

  const exportCsv = () => {
    const header = ['Rank', 'Roll Number', 'Name', 'Branch', 'Score', 'Total Marks', 'Percentage', 'Qualified', 'Proctoring Flags']
    const rows = results.map((r) => [
      r.rank ?? '',
      r.attempt.student.rollNumber,
      `"${r.attempt.student.name}"`,
      `"${r.attempt.student.branch ?? ''}"`,
      r.rawScore,
      assessment?.totalMarks ?? '',
      `${r.percentage}%`,
      r.qualified ? 'YES' : 'NO',
      r.attempt._count.proctoringEvents,
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${assessment?.title || 'results'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/results">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {assessment?.title || 'Assessment Results'}
            </h1>
            <p className="text-sm text-slate-500">{results.length} evaluated submissions</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {assessment?.status !== 'RESULTS_PUBLISHED' && (
            <Button onClick={publishResults} className="rounded-xl gap-2 bg-purple-600 hover:bg-purple-700 text-white">
              <Award className="h-4 w-4" />
              Publish Results
            </Button>
          )}
          <Button variant="outline" onClick={exportCsv} disabled={results.length === 0} className="rounded-xl gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card className="bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 border-b">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Percentage</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Alerts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <Trophy className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                    No completed submissions yet.
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold">#{r.rank ?? '—'}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{r.attempt.student.name}</p>
                      <p className="font-mono text-xs text-slate-500">{r.attempt.student.rollNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {r.attempt.student.branch || '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {r.rawScore} / {assessment?.totalMarks}
                    </td>
                    <td className="px-4 py-3 font-semibold">{r.percentage}%</td>
                    <td className="px-4 py-3">
                      <Badge
                        className={
                          r.qualified
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                        }
                      >
                        {r.qualified ? 'Qualified' : 'Not Qualified'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.attempt._count.proctoringEvents} flag(s)
                      {r.attempt.proctoringEvents.map(ev => <details key={ev.id}><summary>Red flag photo · {new Date(ev.createdAt).toLocaleTimeString()}</summary><img loading="lazy" src={'/api/admin/flag-photo/'+ev.id} alt="Dark camera frame for review" width={240} /></details>)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
