'use client'

import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { QUESTION_CATEGORIES } from '@/lib/constants'
import { CheckSquare, Square, Search, Shuffle } from 'lucide-react'

export interface PoolQuestionItem {
  id: string
  type: string
  title: string
  difficulty: string
  marks: number
  negativeMarks?: number
  categoryId?: string | null
  topic?: string | null
}

export interface QuestionMarkConfig {
  marks: number
  negativeMarks: number
}

interface QuestionPoolPickerProps {
  questions: PoolQuestionItem[]
  selectedIds: string[]
  onChange: (nextIds: string[]) => void
  questionMarks?: Record<string, QuestionMarkConfig>
  onMarksChange?: (questionId: string, marks: number, negativeMarks: number) => void
  onBulkMarksChange?: (questionIds: string[], marks: number, negativeMarks: number) => void
}

export function QuestionPoolPicker({
  questions,
  selectedIds,
  onChange,
  questionMarks,
  onMarksChange,
  onBulkMarksChange,
}: QuestionPoolPickerProps) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [difficultyFilter, setDifficultyFilter] = useState('ALL')
  const [bulkMarks, setBulkMarks] = useState(4)
  const [bulkNegMarks, setBulkNegMarks] = useState(1)

  const categoryNameMap = useMemo(
    () => new Map(QUESTION_CATEGORIES.map((c) => [c.id, c.name])),
    []
  )

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase()
    return questions.filter((item) => {
      if (categoryFilter !== 'ALL' && (item.categoryId || '') !== categoryFilter) return false
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false
      if (difficultyFilter !== 'ALL' && item.difficulty !== difficultyFilter) return false
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !(item.topic || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [questions, search, categoryFilter, typeFilter, difficultyFilter])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const toggleOne = (id: string) => {
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((x) => x !== id))
    } else {
      onChange([...selectedIds, id])
    }
  }

  const selectFiltered = () => {
    const next = new Set(selectedIds)
    filteredQuestions.forEach((q) => next.add(q.id))
    onChange(Array.from(next))
  }

  const deselectFiltered = () => {
    const filteredSet = new Set(filteredQuestions.map((q) => q.id))
    onChange(selectedIds.filter((id) => !filteredSet.has(id)))
  }

  const pickRandomFiveFromFiltered = () => {
    const pool = [...filteredQuestions]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    const next = new Set(selectedIds)
    pool.slice(0, 5).forEach((q) => next.add(q.id))
    onChange(Array.from(next))
  }

  const filteredSelectedIds = filteredQuestions
    .filter((q) => selectedSet.has(q.id))
    .map((q) => q.id)

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search title or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
        >
          <option value="ALL">All Topics / Categories</option>
          {QUESTION_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
        >
          <option value="ALL">All Types</option>
          <option value="MCQ_SINGLE">Single MCQ</option>
          <option value="MCQ_MULTIPLE">Multiple MCQ</option>
          <option value="TRUE_FALSE">True / False</option>
          <option value="NUMERICAL">Numerical</option>
          <option value="PROGRAMMING">Programming</option>
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-sm"
        >
          <option value="ALL">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Showing {filteredQuestions.length} of {questions.length} bank questions •{' '}
          <strong className="text-slate-900 dark:text-white">{selectedIds.length}</strong> in pool
        </span>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={selectFiltered} className="h-8 text-xs">
            Select Filtered ({filteredQuestions.length})
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={pickRandomFiveFromFiltered}
            className="h-8 text-xs gap-1"
          >
            <Shuffle className="h-3 w-3" />
            +5 Random
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={deselectFiltered} className="h-8 text-xs">
            Clear Filtered
          </Button>
        </div>
      </div>

      {onBulkMarksChange && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Bulk Assign Marks ({filteredSelectedIds.length} selected in current filter):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1">
              <span>+</span>
              <Input
                type="number"
                min={1}
                value={bulkMarks}
                onChange={(e) => setBulkMarks(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 h-7 text-xs text-center"
              />
            </label>
            <label className="flex items-center gap-1">
              <span>-</span>
              <Input
                type="number"
                min={0}
                value={bulkNegMarks}
                onChange={(e) => setBulkNegMarks(Math.max(0, Number(e.target.value) || 0))}
                className="w-16 h-7 text-xs text-center"
              />
            </label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={filteredSelectedIds.length === 0}
              onClick={() => onBulkMarksChange(filteredSelectedIds, bulkMarks, bulkNegMarks)}
              className="h-7 text-xs rounded-lg"
            >
              Apply to Filtered Selected
            </Button>
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto border rounded-xl border-slate-200 dark:border-slate-800 px-2">
        {filteredQuestions.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No questions match the current topic/type filter.
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const checked = selectedSet.has(q.id)
            const catLabel = q.categoryId ? categoryNameMap.get(q.categoryId) : null
            const cfg = questionMarks?.[q.id] ?? {
              marks: q.marks,
              negativeMarks: q.negativeMarks ?? 0,
            }

            return (
              <div
                key={q.id}
                className="w-full flex flex-col sm:flex-row sm:items-center justify-between py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg gap-2 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleOne(q.id)}
                  className="flex items-center gap-3 min-w-0 pr-3 text-left flex-1"
                >
                  {checked ? (
                    <CheckSquare className="h-4 w-4 text-blue-600 shrink-0" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {q.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {catLabel || 'General'}
                      {q.topic ? ` • ${q.topic}` : ''} • +{cfg.marks} / -{cfg.negativeMarks} marks
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {checked && onMarksChange && (
                    <div className="flex items-center gap-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1">
                      <span className="text-emerald-600 font-semibold">+</span>
                      <input
                        type="number"
                        min={1}
                        aria-label={`Marks for ${q.title}`}
                        value={cfg.marks}
                        onChange={(e) =>
                          onMarksChange(
                            q.id,
                            Math.max(1, Number(e.target.value) || 1),
                            cfg.negativeMarks
                          )
                        }
                        className="w-12 bg-transparent text-center font-medium focus:outline-none"
                      />
                      <span className="text-red-500 font-semibold">-</span>
                      <input
                        type="number"
                        min={0}
                        aria-label={`Negative marks for ${q.title}`}
                        value={cfg.negativeMarks}
                        onChange={(e) =>
                          onMarksChange(
                            q.id,
                            cfg.marks,
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="w-12 bg-transparent text-center font-medium focus:outline-none"
                      />
                    </div>
                  )}
                  <Badge variant="secondary" className="text-[11px]">
                    {q.type.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {q.difficulty}
                  </Badge>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
