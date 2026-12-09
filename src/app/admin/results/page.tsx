'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { BarChart3, ArrowRight, Trophy, Users } from 'lucide-react'

interface AssessmentResultSummary {
  id: string
  title: string
  status: string
  duration: number
  totalMarks: number
  assignedCount: number
  attemptsCount: number
  completedCount: number
  qualifiedCount: number
  avgPercentage: number
  highestScore: number
}

export default function AdminResultsPage() {
  const [assessments, setAssessments] = useState<AssessmentResultSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/admin/results', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => setAssessments(json.assessments || []))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Results & Analytics</h1>
        <p className="text-slate-500 mt-1">View candidate rankings, pass rates, and export reports.</p>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-slate-500">Loading results...</Card>
      ) : assessments.length === 0 ? (
        <Card className="p-10 text-center text-slate-500">No assessments found.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assessments.map((a) => (
            <Card key={a.id} className="bg-white dark:bg-slate-900">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{a.title}</CardTitle>
                    <CardDescription>
                      {a.completedCount} completed out of {a.attemptsCount} started
                    </CardDescription>
                  </div>
                  <Badge variant="outline">{a.status.replace('_', ' ')}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <p className="text-xs text-slate-500">Avg Score</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{a.avgPercentage}%</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <p className="text-xs text-slate-500">Highest</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {a.highestScore}/{a.totalMarks}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                    <p className="text-xs text-slate-500">Qualified</p>
                    <p className="text-lg font-bold text-emerald-600">{a.qualifiedCount}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    {a.assignedCount} assigned
                  </span>
                  <Link href={`/admin/results/${a.id}`}>
                    <Button size="sm" className="rounded-lg gap-1.5">
                      <Trophy className="h-3.5 w-3.5" />
                      View Rankings
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
