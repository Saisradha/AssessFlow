'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  PlusCircle,
  Users,
  FileText,
  BarChart2,
  GraduationCap,
  TrendingUp,
  Clock,
  Settings,
  Activity,
  AlertTriangle,
  Radio,
  CheckCircle2,
} from 'lucide-react'

interface DashboardData {
  stats: {
    totalCandidates: number
    totalAssessments: number
    activeAssessments: number
    pendingAssessments: number
    completedAssessments: number
    inProgressAttempts: number
    totalAttended: number
    totalQualified: number
    averageScore: number
  }
  recentAttempts: Array<{
    id: string
    status: string
    score: number
    percentage: number
    updatedAt: string
    student: { name: string; rollNumber: string }
    assessment: { id: string; title: string; totalMarks: number }
  }>
  recentEvents: Array<{
    id: string
    eventType: string
    metadata?: string | null
    createdAt: string
    attempt: {
      student: { name: string; rollNumber: string }
      assessment: { title: string }
    }
  }>
  serverTime: string
}

const quickActions = [
  {
    title: 'Manage Assessments',
    description: 'Create, edit, schedule & launch exams',
    icon: FileText,
    href: '/admin/assessments',
    iconBg: 'bg-brand-50 dark:bg-brand-900/30',
    iconText: 'text-brand-600 dark:text-brand-400',
  },
  {
    title: 'Manage Candidates',
    description: 'Search, add & organize students',
    icon: Users,
    href: '/admin/candidates',
    iconBg: 'bg-emerald-50 dark:bg-emerald-900/30',
    iconText: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    title: 'Question Bank',
    description: 'Create MCQs, numerical & coding tasks',
    icon: GraduationCap,
    href: '/admin/questions',
    iconBg: 'bg-purple-50 dark:bg-purple-900/30',
    iconText: 'text-purple-600 dark:text-purple-400',
  },
  {
    title: 'Live Monitor',
    description: 'Track active examinees in real time',
    icon: BarChart2,
    href: '/admin/monitor',
    iconBg: 'bg-orange-50 dark:bg-orange-900/30',
    iconText: 'text-orange-600 dark:text-orange-400',
  },
  {
    title: 'Results & Analytics',
    description: 'Rankings, scores & CSV export',
    icon: TrendingUp,
    href: '/admin/results',
    iconBg: 'bg-pink-50 dark:bg-pink-900/30',
    iconText: 'text-pink-600 dark:text-pink-400',
  },
  {
    title: 'Settings',
    description: 'Platform & organization info',
    icon: Settings,
    href: '/admin/settings',
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconText: 'text-slate-600 dark:text-slate-300',
  },
]

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/dashboard', { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
    const interval = setInterval(fetchDashboard, 3000)
    return () => clearInterval(interval)
  }, [fetchDashboard])

  const stats = data?.stats

  const statCards = [
    {
      title: 'Total Candidates',
      value: stats?.totalCandidates ?? '—',
      icon: Users,
      bgColor: 'bg-brand-50 dark:bg-brand-900/20',
      textColor: 'text-brand-600 dark:text-brand-400',
      description: 'Registered in organization',
    },
    {
      title: 'Live Assessments',
      value: stats?.activeAssessments ?? '—',
      icon: Radio,
      bgColor: 'bg-emerald-50 dark:bg-emerald-900/20',
      textColor: 'text-emerald-600 dark:text-emerald-400',
      description: `${stats?.inProgressAttempts ?? 0} students writing right now`,
    },
    {
      title: 'Total Assessments',
      value: stats?.totalAssessments ?? '—',
      icon: FileText,
      bgColor: 'bg-purple-50 dark:bg-purple-900/20',
      textColor: 'text-purple-600 dark:text-purple-400',
      description: `${stats?.totalAttended ?? 0} completed submissions`,
    },
    {
      title: 'Avg Score',
      value: stats ? `${stats.averageScore}%` : '—',
      icon: TrendingUp,
      bgColor: 'bg-orange-50 dark:bg-orange-900/20',
      textColor: 'text-orange-600 dark:text-orange-400',
      description: `${stats?.totalQualified ?? 0} qualified candidates`,
    },
  ]

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Admin Dashboard
            </h1>
            <Badge variant="outline" className="gap-1.5 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-900/20">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Real-Time
            </Badge>
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Live overview of assessments, active examinees, and results.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/admin/monitor">
            <Button variant="outline" className="h-11 rounded-xl gap-2">
              <Activity className="h-4 w-4 text-emerald-600" />
              Live Monitor
            </Button>
          </Link>
          <Link href="/admin/assessments/create">
            <Button className="h-11 px-5 rounded-xl font-medium shadow-md shadow-brand-600/20 gap-2">
              <PlusCircle className="h-4 w-4" />
              Create Assessment
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => (
          <Card
            key={index}
            className="relative overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-slate-900"
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {stat.title}
                  </p>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white">
                    {loading && !data ? '...' : stat.value}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                    {stat.description}
                  </p>
                </div>
                <div className={`${stat.bgColor} rounded-xl p-3`}>
                  <stat.icon className={`h-6 w-6 ${stat.textColor}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {quickActions.map((action, index) => (
          <Link key={index} href={action.href}>
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 bg-white dark:bg-slate-900 group h-full">
              <CardContent className="p-5">
                <div
                  className={`${action.iconBg} rounded-xl p-3 w-11 h-11 mb-3.5 flex items-center justify-center group-hover:scale-105 transition-transform`}
                >
                  <action.icon className={`h-5 w-5 ${action.iconText}`} />
                </div>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-1">
                  {action.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {action.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Live Activity & Proctoring */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-lg">Live Examination Activity</CardTitle>
              <CardDescription>Auto-updating candidate attempts</CardDescription>
            </div>
            <Link href="/admin/monitor">
              <Button variant="ghost" size="sm">Open Monitor</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!data || data.recentAttempts.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-slate-500 dark:text-slate-400">No candidate attempts yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Sign in as a student (e.g., TEST001) and start an exam to watch live activity here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {att.student.name}{' '}
                        <span className="font-mono text-xs text-slate-500">({att.student.rollNumber})</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate">{att.assessment.title}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {att.status === 'IN_PROGRESS' ? (
                        <Badge className="bg-brand-600 text-white gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                          Writing
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1 text-emerald-700 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {att.score}/{att.assessment.totalMarks} ({att.percentage}%)
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-lg">Proctoring Alerts</CardTitle>
              <CardDescription>Real-time tab switch & focus warnings</CardDescription>
            </div>
            <Link href="/admin/monitor">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!data || data.recentEvents.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="h-10 w-10 text-emerald-300 dark:text-emerald-700 mx-auto mb-3" />
                <p className="text-sm text-slate-500 dark:text-slate-400">No proctoring alerts</p>
                <p className="text-xs text-slate-400 mt-1">
                  Tab switches, window blurs, and copy/paste flags appear here immediately.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentEvents.map((ev) => {
                  const isRed = ev.eventType === 'SUSPICIOUS_ACTIVITY' || ev.eventType === 'MULTIPLE_SESSION'
                  const reasonText = ev.metadata && !ev.metadata.startsWith('data:image/') ? ev.metadata : null
                  return (
                    <div
                      key={ev.id}
                      className={`flex items-center justify-between p-3 rounded-xl border ${
                        isRed
                          ? 'border-red-200/80 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20'
                          : 'border-amber-200/70 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-900/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AlertTriangle className={`h-4 w-4 shrink-0 ${isRed ? 'text-red-600' : 'text-amber-600'}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {ev.attempt.student.name} ({ev.attempt.student.rollNumber})
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {ev.attempt.assessment.title}
                            {reasonText ? ` • ${reasonText}` : ''}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[11px] shrink-0 ${
                          isRed ? 'text-red-700 border-red-300' : 'text-amber-700 border-amber-300'
                        }`}
                      >
                        {isRed ? 'Red: ' : 'Yellow: '}
                        {ev.eventType.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
