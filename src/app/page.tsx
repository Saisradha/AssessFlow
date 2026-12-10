'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useTheme } from '@/components/theme-provider'
import {
  Shield,
  GraduationCap,
  Clock,
  Code2,
  CheckCircle2,
  ArrowRight,
  Sun,
  Moon,
  Lock,
} from 'lucide-react'

const highlights = [
  {
    icon: Clock,
    title: 'Real-Time Synced Timer',
    description: 'Server-authoritative countdown with instant auto-save for every response.',
  },
  {
    icon: Code2,
    title: 'Coding & Aptitude',
    description: 'Supports single/multiple choice, numerical problems, and algorithmic coding.',
  },
  {
    icon: CheckCircle2,
    title: 'Fair & Proctored',
    description: 'Randomized question papers per candidate with live invigilation monitoring.',
  },
]

export default function HomePage() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-100/60 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/50">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-400/15 blur-3xl dark:bg-blue-600/10" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-600/10" />

      {/* Top Navigation */}
      <header className="relative z-10 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/75 dark:bg-slate-900/75 backdrop-blur-md">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm shadow-blue-600/25">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">
              AssessFlow
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              className="rounded-xl text-slate-600 dark:text-slate-300"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            <Link href="/auth/signin">
              <Button className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white gap-2 shadow-sm">
                <GraduationCap className="h-4 w-4" />
                Student Login
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 py-16 text-center space-y-12">
          <div className="space-y-5 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-blue-200 dark:border-blue-800/80 bg-white/80 dark:bg-slate-900/80 text-xs font-medium text-blue-700 dark:text-blue-300 shadow-sm">
              <Lock className="h-3.5 w-3.5" />
              Online Examination & Recruitment Portal
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Secure, Real-Time Online Assessments
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
              Sign in with the student credentials issued by your institution to view scheduled tests,
              complete your examination in real time, and check published results.
            </p>

            <div className="pt-2 flex items-center justify-center">
              <Link href="/auth/signin">
                <Button
                  size="lg"
                  className="h-12 px-8 rounded-xl text-base font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-600/25 gap-2.5"
                >
                  <GraduationCap className="h-5 w-5" />
                  Login as Student
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="grid gap-4 sm:grid-cols-3 text-left">
            {highlights.map((item) => (
              <Card
                key={item.title}
                className="rounded-2xl border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/80 backdrop-blur-sm shadow-sm"
              >
                <CardContent className="p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">{item.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
        AssessFlow • Secure & Fair Examination Platform
      </footer>
    </div>
  )
}
