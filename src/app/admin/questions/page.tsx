'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { QUESTION_CATEGORIES } from '@/lib/constants'
import { Plus, Trash2, Search, CheckCircle2, Code2, HelpCircle, Pencil, Save } from 'lucide-react'

interface QuestionRow {
  id: string
  type: string
  title: string
  description: string | null
  difficulty: string
  marks: number
  negativeMarks: number
  categoryId: string | null
  topic: string | null
  options: Array<{ id: string; text: string; isCorrect: boolean }>
  testCases: Array<{ id: string; input: string | null; expectedOutput: string | null; points: number }>
  _count: { assessments: number }
}

export default function AdminQuestionsPage() {
  const { toast } = useToast()
  const [questions, setQuestions] = useState<QuestionRow[]>([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  // Inline mark edits keyed by question id
  const [markDrafts, setMarkDrafts] = useState<Record<string, { marks: number; negativeMarks: number }>>({})
  const [savingMarkId, setSavingMarkId] = useState<string | null>(null)

  // Form state
  const [qType, setQType] = useState('MCQ_SINGLE')
  const [qTitle, setQTitle] = useState('')
  const [qDesc, setQDesc] = useState('')
  const [qDifficulty, setQDifficulty] = useState('MEDIUM')
  const [qMarks, setQMarks] = useState(4)
  const [qNegMarks, setQNegMarks] = useState(1)
  const [qCategory, setQCategory] = useState('dsa')
  const [qTopic, setQTopic] = useState('')
  const [options, setOptions] = useState([
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ])
  const [numAnswer, setNumAnswer] = useState('')
  const [tcInput, setTcInput] = useState('1 2 3')
  const [tcExpected, setTcExpected] = useState('6')
  const [saving, setSaving] = useState(false)

  const loadQuestions = useCallback(async () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (typeFilter !== 'ALL') params.set('type', typeFilter)
    const res = await fetch(`/api/admin/questions?${params.toString()}`, { cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      const list: QuestionRow[] = json.questions || []
      setQuestions(list)
      setMarkDrafts((prev) => {
        const next: Record<string, { marks: number; negativeMarks: number }> = {}
        for (const q of list) {
          next[q.id] = prev[q.id] ?? { marks: q.marks, negativeMarks: q.negativeMarks }
        }
        return next
      })
    }
  }, [search, typeFilter])

  useEffect(() => {
    loadQuestions()
  }, [loadQuestions])

  const resetForm = () => {
    setEditingId(null)
    setQType('MCQ_SINGLE')
    setQTitle('')
    setQDesc('')
    setQDifficulty('MEDIUM')
    setQMarks(4)
    setQNegMarks(1)
    setQCategory('dsa')
    setQTopic('')
    setOptions([
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
    ])
    setNumAnswer('')
    setTcInput('1 2 3')
    setTcExpected('6')
  }

  const startEditing = (q: QuestionRow) => {
    setEditingId(q.id)
    setQType(q.type)
    setQTitle(q.title)
    setQDesc(q.description || '')
    setQDifficulty(q.difficulty)
    setQMarks(q.marks)
    setQNegMarks(q.negativeMarks)
    setQCategory(q.categoryId || 'dsa')
    setQTopic(q.topic || '')
    if (q.type === 'NUMERICAL') {
      setNumAnswer(q.options[0]?.text || '')
    } else if (q.options.length > 0) {
      setOptions(q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect })))
    }
    if (q.testCases.length > 0) {
      setTcInput(q.testCases[0].input || '')
      setTcExpected(q.testCases[0].expectedOutput || '')
    }
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!qTitle.trim()) return

    let payloadOptions: Array<{ text: string; isCorrect: boolean }> = []
    let payloadTestCases: Array<{ input: string; expectedOutput: string; points: number; isHidden: boolean }> = []

    if (qType === 'MCQ_SINGLE' || qType === 'MCQ_MULTIPLE') {
      payloadOptions = options.filter((o) => o.text.trim())
      if (payloadOptions.length < 2) {
        toast({ variant: 'destructive', title: 'Add options', description: 'Provide at least 2 options.' })
        return
      }
    } else if (qType === 'TRUE_FALSE') {
      payloadOptions = [
        { text: 'True', isCorrect: options[0]?.isCorrect ?? true },
        { text: 'False', isCorrect: !(options[0]?.isCorrect ?? true) },
      ]
    } else if (qType === 'NUMERICAL') {
      payloadOptions = [{ text: numAnswer.trim(), isCorrect: true }]
    } else if (qType === 'PROGRAMMING') {
      payloadTestCases = [{ input: tcInput, expectedOutput: tcExpected, points: qMarks, isHidden: false }]
    }

    setSaving(true)
    try {
      const url = editingId ? `/api/admin/questions/${editingId}` : '/api/admin/questions'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: qType,
          title: qTitle,
          description: qDesc,
          difficulty: qDifficulty,
          marks: qMarks,
          negativeMarks: qNegMarks,
          categoryId: qCategory,
          topic: qTopic,
          options: payloadOptions,
          testCases: payloadTestCases,
          syncAssessments: true,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save question')
      toast({
        title: editingId ? 'Question updated' : 'Question added',
        description: `${qTitle} (+${qMarks} / -${qNegMarks} marks)`,
      })
      resetForm()
      setShowForm(false)
      await loadQuestions()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed',
      })
    } finally {
      setSaving(false)
    }
  }

  const saveQuickMarks = async (q: QuestionRow) => {
    const draft = markDrafts[q.id]
    if (!draft) return
    setSavingMarkId(q.id)
    try {
      const res = await fetch(`/api/admin/questions/${q.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marks: Math.max(1, Number(draft.marks) || 1),
          negativeMarks: Math.max(0, Number(draft.negativeMarks) || 0),
          syncAssessments: true,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update marks')
      toast({
        title: 'Marks Updated',
        description: `"${q.title}" set to +${json.question.marks} / -${json.question.negativeMarks} marks.`,
      })
      await loadQuestions()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Error',
      })
    } finally {
      setSavingMarkId(null)
    }
  }

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/questions/${id}`, { method: 'DELETE' })
    const json = await res.json()
    if (!res.ok) {
      toast({ variant: 'destructive', title: 'Cannot delete', description: json.error })
      return
    }
    toast({ title: 'Deleted', description: 'Question removed.' })
    await loadQuestions()
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Question Bank</h1>
          <p className="text-slate-500 mt-1">
            Create, edit, and assign marks or negative marks for MCQs, numerical, and programming problems.
          </p>
        </div>
        <Button
          onClick={() => {
            if (showForm) {
              setShowForm(false)
              resetForm()
            } else {
              resetForm()
              setShowForm(true)
            }
          }}
          className="rounded-xl gap-2 h-11"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Close Builder' : 'Add Question'}
        </Button>
      </div>

      {showForm && (
        <Card className="bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-900">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingId ? 'Edit Question & Marks' : 'New Question'}
            </CardTitle>
            <CardDescription>
              {editingId
                ? 'Update question details, options, or assigned marks'
                : 'Add a question directly to the Question Bank'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <select
                    value={qType}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setQType(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"
                  >
                    <option value="MCQ_SINGLE">Single Choice MCQ</option>
                    <option value="MCQ_MULTIPLE">Multiple Choice MCQ</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="NUMERICAL">Numerical</option>
                    <option value="PROGRAMMING">Programming (JS)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Difficulty</Label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Marks (+)</Label>
                  <Input type="number" min={1} value={qMarks} onChange={(e) => setQMarks(Number(e.target.value))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Negative Marks (-)</Label>
                  <Input type="number" min={0} value={qNegMarks} onChange={(e) => setQNegMarks(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Title</Label>
                  <Input
                    placeholder="Question title"
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category / Subject</Label>
                  <select
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {QUESTION_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Sub-Topic</Label>
                  <Input
                    placeholder="e.g., Dynamic Programming, Indexing"
                    value={qTopic}
                    onChange={(e) => setQTopic(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Question Prompt / Description</Label>
                <textarea
                  rows={3}
                  placeholder="Full question text..."
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              {(qType === 'MCQ_SINGLE' || qType === 'MCQ_MULTIPLE') && (
                <div className="space-y-2">
                  <Label>Options (check correct answers)</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type={qType === 'MCQ_SINGLE' ? 'radio' : 'checkbox'}
                          name="correctOpt"
                          checked={opt.isCorrect}
                          onChange={(e) => {
                            if (qType === 'MCQ_SINGLE') {
                              setOptions((prev) => prev.map((o, i) => ({ ...o, isCorrect: i === idx })))
                            } else {
                              setOptions((prev) =>
                                prev.map((o, i) => (i === idx ? { ...o, isCorrect: e.target.checked } : o))
                              )
                            }
                          }}
                        />
                        <Input
                          placeholder={`Option ${idx + 1}`}
                          value={opt.text}
                          onChange={(e) =>
                            setOptions((prev) =>
                              prev.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o))
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {qType === 'TRUE_FALSE' && (
                <div className="flex items-center gap-4 text-sm">
                  <Label>Correct Answer:</Label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      checked={options[0]?.isCorrect}
                      onChange={() => setOptions([{ text: 'True', isCorrect: true }, { text: 'False', isCorrect: false }])}
                    />
                    True
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      checked={!options[0]?.isCorrect}
                      onChange={() => setOptions([{ text: 'True', isCorrect: false }, { text: 'False', isCorrect: true }])}
                    />
                    False
                  </label>
                </div>
              )}

              {qType === 'NUMERICAL' && (
                <div className="space-y-1.5 max-w-xs">
                  <Label>Expected Numerical Answer</Label>
                  <Input
                    placeholder="e.g., 42"
                    value={numAnswer}
                    onChange={(e) => setNumAnswer(e.target.value)}
                  />
                </div>
              )}

              {qType === 'PROGRAMMING' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Sample Test Input</Label>
                    <Input value={tcInput} onChange={(e) => setTcInput(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Expected Output</Label>
                    <Input value={tcExpected} onChange={(e) => setTcExpected(e.target.value)} />
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button type="submit" disabled={saving} className="rounded-xl">
                  {saving ? 'Saving...' : editingId ? 'Update Question' : 'Save Question'}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      resetForm()
                      setShowForm(false)
                    }}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="ALL">All Types</option>
          <option value="MCQ_SINGLE">Single Choice MCQ</option>
          <option value="MCQ_MULTIPLE">Multiple Choice MCQ</option>
          <option value="TRUE_FALSE">True / False</option>
          <option value="NUMERICAL">Numerical</option>
          <option value="PROGRAMMING">Programming</option>
        </select>
      </div>

      {/* List */}
      <div className="grid gap-4">
        {questions.length === 0 ? (
          <Card className="p-10 text-center text-slate-500">
            <HelpCircle className="h-10 w-10 mx-auto mb-2 text-slate-300" />
            No questions match your filter.
          </Card>
        ) : (
          questions.map((q) => {
            const draft = markDrafts[q.id] ?? { marks: q.marks, negativeMarks: q.negativeMarks }
            const marksChanged = draft.marks !== q.marks || draft.negativeMarks !== q.negativeMarks

            return (
              <Card key={q.id} className="bg-white dark:bg-slate-900">
                <CardContent className="p-5 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">{q.type.replace('_', ' ')}</Badge>
                      <Badge variant="outline">{q.difficulty}</Badge>
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        +{q.marks} / -{q.negativeMarks} marks
                      </span>
                      {q.topic && <span className="text-xs text-blue-600">{q.topic}</span>}
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{q.title}</h3>
                    {q.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-line">
                        {q.description}
                      </p>
                    )}
                    {q.options.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {q.options.map((o) => (
                          <span
                            key={o.id}
                            className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border ${
                              o.isCorrect
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {o.isCorrect && <CheckCircle2 className="h-3 w-3" />}
                            {o.text}
                          </span>
                        ))}
                      </div>
                    )}
                    {q.testCases.length > 0 && (
                      <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                        <Code2 className="h-3.5 w-3.5" />
                        {q.testCases.length} automated test case(s)
                      </div>
                    )}
                  </div>

                  {/* Quick Marks Assignment + Edit + Delete */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center gap-1 text-xs">
                      <span className="text-slate-500 font-medium">+</span>
                      <Input
                        type="number"
                        min={1}
                        aria-label="Question marks"
                        value={draft.marks}
                        onChange={(e) =>
                          setMarkDrafts((prev) => ({
                            ...prev,
                            [q.id]: { ...draft, marks: Number(e.target.value) },
                          }))
                        }
                        className="w-16 h-8 text-xs text-center"
                      />
                    </div>
                    <div className="flex items-center gap-1 text-xs">
                      <span className="text-slate-500 font-medium">-</span>
                      <Input
                        type="number"
                        min={0}
                        aria-label="Negative marks"
                        value={draft.negativeMarks}
                        onChange={(e) =>
                          setMarkDrafts((prev) => ({
                            ...prev,
                            [q.id]: { ...draft, negativeMarks: Number(e.target.value) },
                          }))
                        }
                        className="w-16 h-8 text-xs text-center"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant={marksChanged ? 'default' : 'outline'}
                      disabled={!marksChanged || savingMarkId === q.id}
                      onClick={() => saveQuickMarks(q)}
                      className="h-8 text-xs rounded-lg gap-1"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingMarkId === q.id ? 'Saving...' : 'Save Marks'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startEditing(q)}
                      className="h-8 text-xs rounded-lg gap-1"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDelete(q.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
