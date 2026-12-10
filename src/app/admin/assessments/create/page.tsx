'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { QuestionPoolPicker, PoolQuestionItem, QuestionMarkConfig } from '@/components/admin/question-pool-picker'
import { ArrowLeft, CheckSquare, Square, Rocket, Save, Shuffle } from 'lucide-react'

export default function CreateAssessmentPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [questions, setQuestions] = useState<PoolQuestionItem[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [questionMarks, setQuestionMarks] = useState<Record<string, QuestionMarkConfig>>({})
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [duration, setDuration] = useState(45)
  const [questionsPerStudent, setQuestionsPerStudent] = useState<number>(10)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const [assignAll, setAssignAll] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/admin/questions')
      .then((r) => r.json())
      .then((json) => {
        const list: PoolQuestionItem[] = json.questions || []
        setQuestions(list)
        setSelectedIds(list.map((q) => q.id))
        const initMarks: Record<string, QuestionMarkConfig> = {}
        for (const q of list) {
          initMarks[q.id] = { marks: q.marks, negativeMarks: q.negativeMarks ?? 0 }
        }
        setQuestionMarks(initMarks)
      })
  }, [])

  const totalPoolMarks = questions
    .filter((q) => selectedIds.includes(q.id))
    .reduce((sum, q) => sum + (questionMarks[q.id]?.marks ?? q.marks), 0)

  const handleMarksChange = (questionId: string, marks: number, negativeMarks: number) => {
    setQuestionMarks((prev) => ({ ...prev, [questionId]: { marks, negativeMarks } }))
  }

  const handleBulkMarksChange = (qIds: string[], marks: number, negativeMarks: number) => {
    setQuestionMarks((prev) => {
      const next = { ...prev }
      for (const qid of qIds) next[qid] = { marks, negativeMarks }
      return next
    })
  }

  const handleSubmit = async (status: 'DRAFT' | 'LIVE') => {
    if (!title.trim()) {
      toast({ variant: 'destructive', title: 'Missing title', description: 'Please enter an assessment title.' })
      return
    }
    if (selectedIds.length === 0) {
      toast({ variant: 'destructive', title: 'No questions selected', description: 'Select at least one question.' })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          duration,
          status,
          questionIds: selectedIds,
          questionConfigs: selectedIds.map((qid) => ({
            questionId: qid,
            marks: questionMarks[qid]?.marks ?? 4,
            negativeMarks: questionMarks[qid]?.negativeMarks ?? 0,
          })),
          questionsPerStudent:
            questionsPerStudent > 0 && questionsPerStudent < selectedIds.length
              ? questionsPerStudent
              : null,
          shuffleQuestions,
          shuffleOptions,
          assignAll,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to create assessment')
      toast({
        title: status === 'LIVE' ? 'Assessment is Live!' : 'Draft saved',
        description: `"${title}" created with ${selectedIds.length} pool questions.`,
      })
      router.push('/admin/assessments')
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Something went wrong',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/assessments">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create Assessment</h1>
          <p className="text-sm text-slate-500">
            Configure exam rules, choose topics/questions, and randomize papers per student.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-lg">Assessment Details & Randomization</CardTitle>
            <CardDescription>Ensure every student receives a unique randomized question paper</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Assessment Title</Label>
              <Input
                id="title"
                placeholder="e.g., IIT-Style Technical Screening Round 1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Instructions</Label>
              <textarea
                id="description"
                rows={2}
                placeholder="Instructions shown to students in the CBT exam lobby..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min={5}
                  max={360}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qPerStudent">Questions per Student</Label>
                <Input
                  id="qPerStudent"
                  type="number"
                  min={0}
                  max={selectedIds.length || 100}
                  value={questionsPerStudent}
                  onChange={(e) => setQuestionsPerStudent(Number(e.target.value))}
                />
                <p className="text-[11px] text-slate-500">For 10 students, select at least {5 * (questionsPerStudent || selectedIds.length)} pool questions. Each question can appear twice per group.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Candidate Access</Label>
                <button
                  type="button"
                  onClick={() => setAssignAll((v) => !v)}
                  className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {assignAll ? (
                    <CheckSquare className="h-4 w-4 text-blue-600" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-400" />
                  )}
                  <span>Assign to all students</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <button
                type="button"
                onClick={() => setShuffleQuestions((v) => !v)}
                className="flex items-center gap-2 text-sm"
              >
                {shuffleQuestions ? (
                  <CheckSquare className="h-4 w-4 text-blue-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                <span>Unique randomized question set/order per student</span>
              </button>
              <button
                type="button"
                onClick={() => setShuffleOptions((v) => !v)}
                className="flex items-center gap-2 text-sm"
              >
                {shuffleOptions ? (
                  <CheckSquare className="h-4 w-4 text-blue-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                <span>Shuffle MCQ options per student</span>
              </button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white dark:bg-slate-900 h-fit">
          <CardHeader>
            <CardTitle className="text-lg">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Question Pool</span>
                <span className="font-semibold">{selectedIds.length} questions</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Served per Student</span>
                <span className="font-semibold flex items-center gap-1">
                  <Shuffle className="h-3.5 w-3.5 text-blue-600" />
                  {questionsPerStudent > 0 && questionsPerStudent < selectedIds.length
                    ? `${questionsPerStudent} randomized`
                    : `${selectedIds.length} (all)`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pool Total Marks</span>
                <span className="font-semibold">{totalPoolMarks}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold">{duration} min</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                disabled={submitting}
                onClick={() => handleSubmit('LIVE')}
              >
                <Rocket className="h-4 w-4" />
                Create & Launch Live
              </Button>
              <Button
                variant="outline"
                className="w-full rounded-xl gap-2"
                disabled={submitting}
                onClick={() => handleSubmit('DRAFT')}
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg">Choose Questions by Topic, Type & Difficulty</CardTitle>
          <CardDescription>
            Filter by any topic (DSA, OS, DBMS, Networks, Aptitude, Coding, etc.) and build your question pool
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QuestionPoolPicker
            questions={questions}
            selectedIds={selectedIds}
            onChange={setSelectedIds}
            questionMarks={questionMarks}
            onMarksChange={handleMarksChange}
            onBulkMarksChange={handleBulkMarksChange}
          />
        </CardContent>
      </Card>
    </div>
  )
}
