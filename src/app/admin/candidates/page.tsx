'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { Search, UserPlus, Users, CheckCircle2, KeyRound, ShieldOff, ShieldCheck } from 'lucide-react'

interface StudentRow {
  id: string
  rollNumber: string
  name: string
  email: string | null
  branch: string | null
  section: string | null
  graduationYear: number | null
  profile: { isActive: boolean; lastLogin: string | null } | null
  _count: { candidateAssignments: number; attempts: number }
}

export default function AdminCandidatesPage() {
  const { toast } = useToast()
  const [students, setStudents] = useState<StudentRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const [rollNumber, setRollNumber] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [branch, setBranch] = useState('Computer Science')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [resetTarget, setResetTarget] = useState<{ id: string; rollNumber: string } | null>(null)
  const [resetPwd, setResetPwd] = useState('')

  const [importReport, setImportReport] = useState('')
  const [importing, setImporting] = useState(false)
  async function importWorkbook(file: File) {
    setImporting(true)
    setImportReport('Reading workbook...')
    let added = 0
    const issues: string[] = []
    try {
      const {Workbook} = await import('exceljs')
      const workbook = new Workbook()
      await workbook.xlsx.load(await file.arrayBuffer())
      const credentials = new Workbook()
      const accounts = credentials.addWorksheet('New accounts')
      accounts.addRow(['rollNumber','password'])
      const sheet = workbook.worksheets[0]
      if (!sheet) throw new Error('The workbook has no worksheets.')
      const fields = new Map<string, number>()
      sheet.getRow(1).eachCell((cell, index) => fields.set(cell.text.trim().toLowerCase(), index))
      if (!fields.has('rollnumber') || !fields.has('name')) throw new Error('First row must contain rollNumber and name.')
      for (let n = 2; n <= sheet.rowCount; n++) {
        const row = sheet.getRow(n)
        if (!row.hasValues) continue
        const data = Object.fromEntries(['rollNumber','name','branch','section','email','password','graduationYear'].map(key => [key, fields.has(key.toLowerCase()) ? row.getCell(fields.get(key.toLowerCase())!).text.trim() : '']))
        const response = await fetch('/api/admin/candidates', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)})
        if (response.ok) {
          const saved = await response.json()
          accounts.addRow([saved.student.rollNumber,saved.generatedPassword])
          added++
        }
        else issues.push('Row ' + n + ': ' + (await response.json()).error)
        setImportReport(added + ' added. Processing row ' + n)
      }
      if (added) {
        const url = URL.createObjectURL(new Blob([await credentials.xlsx.writeBuffer()]))
        const link = document.createElement('a')
        link.href = url
        link.download = 'new-student-credentials.xlsx'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url),1000)
      }
    } catch (error) { issues.push(error instanceof Error ? error.message : 'Import interrupted') }
    finally {
      setImportReport([added + ' students added.', ...issues].join('\n'))
      setImporting(false)
      await loadCandidates()
    }
  }
  async function deleteCandidate(id: string, roll: string) {
    if (!window.confirm('Permanently delete ' + roll + ', including answers, attempts, results and flag photos?')) return
    try {
      const response = await fetch('/api/admin/candidates/' + id, {method:'DELETE'})
      if (!response.ok) throw new Error('Delete failed')
      await loadCandidates()
    } catch { toast({variant:'destructive',title:'Could not delete student'}) }
  }
  const loadCandidates = useCallback(async () => {
    const params = new URLSearchParams({ limit: '100' })
    if (search) params.set('search', search)
    const res = await fetch(`/api/admin/candidates?${params.toString()}`, { cache: 'no-store' })
    if (res.ok) {
      const json = await res.json()
      setStudents(json.students || [])
      setTotal(json.total || 0)
    }
  }, [search])

  useEffect(() => {
    loadCandidates()
  }, [loadCandidates])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rollNumber, name, email, branch, password, assignToLive: true }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to add student')
      toast({
        title: 'Candidate Added',
        description: `Credentials: ${json.student.rollNumber} / ${json.generatedPassword} (assigned to live tests)`,
      })
      setRollNumber('')
      setName('')
      setEmail('')
      setPassword('')
      setShowAdd(false)
      await loadCandidates()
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

  const toggleActive = async (id: string, currentActive: boolean) => {
    const res = await fetch(`/api/admin/candidates/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !currentActive }),
    })
    if (res.ok) {
      toast({
        title: !currentActive ? 'Access Enabled' : 'Access Disabled',
        description: 'Student portal access updated in real time.',
      })
      await loadCandidates()
    }
  }

  const submitResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetTarget || resetPwd.trim().length < 6) {
      toast({ variant: 'destructive', title: 'Invalid password', description: 'Minimum 6 characters.' })
      return
    }
    const res = await fetch(`/api/admin/candidates/${resetTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: resetPwd.trim() }),
    })
    if (res.ok) {
      toast({
        title: 'Credentials Updated',
        description: `${resetTarget.rollNumber} password set to "${resetPwd.trim()}"`,
      })
      setResetTarget(null)
      setResetPwd('')
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Candidates</h1>
          <p className="text-slate-500 mt-1">
            {total} registered candidates. Students log in strictly with credentials issued here.
          </p>
        </div>
        <div><label className="block text-sm font-medium">Import Excel (.xlsx)<input disabled={importing} type="file" accept=".xlsx" className="block" onChange={event => { const file = event.target.files?.[0]; event.target.value=''; if (file) void importWorkbook(file) }} /></label>
          <small>First sheet headers: rollNumber, name. Optional: email, branch, section, graduationYear, password.</small>
          <pre role="status" className="max-h-32 overflow-auto whitespace-pre-wrap">{importReport}</pre></div>
        <Button onClick={() => setShowAdd((v) => !v)} className="rounded-xl gap-2 h-11">
          <UserPlus className="h-4 w-4" />
          {showAdd ? 'Close Form' : 'Add Candidate'}
        </Button>
      </div>

      {showAdd && (
        <Card className="bg-white dark:bg-slate-900 border-blue-200 dark:border-blue-900">
          <CardHeader>
            <CardTitle className="text-lg">Register New Candidate</CardTitle>
            <CardDescription>Issues student credentials and automatically grants access to live tests</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Roll Number</Label>
                <Input placeholder="e.g., TEST251" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input placeholder="Student Name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Email (optional)</Label>
                <Input type="email" placeholder="student@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Branch</Label>
                <Input value={branch} onChange={(e) => setBranch(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Assigned Password (min 6 chars)</Label>
                <Input type="text" placeholder="Defaults to roll+123" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={saving} className="rounded-xl w-full">
                  {saving ? 'Creating...' : 'Create & Grant Access'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {resetTarget && (
        <Card className="bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-800">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-sm font-medium">
              Set new password for <span className="font-mono font-bold">{resetTarget.rollNumber}</span>:
            </span>
            <form onSubmit={submitResetPassword} className="flex items-center gap-2 flex-1 max-w-md">
              <Input
                placeholder="New password (min 6 chars)"
                value={resetPwd}
                onChange={(e) => setResetPwd(e.target.value)}
                required
              />
              <Button type="submit" size="sm" className="rounded-lg">Save</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setResetTarget(null)}>Cancel</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          placeholder="Search by roll number, name, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Card className="bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Roll Number</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Branch / Sec</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Access & Credentials</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <Users className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    No candidates found.
                  </td>
                </tr>
              ) : (
                students.map((s) => {
                  const active = Boolean(s.profile?.isActive)
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-white">
                        {s.rollNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">{s.name}</p>
                        {s.email && <p className="text-xs text-slate-500">{s.email}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {s.branch || '—'} {s.section ? `• ${s.section}` : ''}
                      </td>
                      <td className="px-4 py-3">{s._count.candidateAssignments}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={
                            active
                              ? 'gap-1 text-emerald-700 border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-300'
                              : 'gap-1 text-red-700 border-red-200 bg-red-50 dark:bg-red-900/20 dark:text-red-300'
                          }
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {active ? 'Active' : 'Disabled'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs rounded-lg gap-1"
                            onClick={() => {
                              setResetTarget({ id: s.id, rollNumber: s.rollNumber })
                              setResetPwd('')
                            }}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            Set Password
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className={`h-8 text-xs rounded-lg gap-1 ${
                              active ? 'text-red-600 border-red-200' : 'text-emerald-600 border-emerald-200'
                            }`}
                            onClick={() => toggleActive(s.id, active)}
                          >
                            {active ? <ShieldOff className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                            {active ? 'Disable' : 'Enable'}
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteCandidate(s.id,s.rollNumber)}>Delete</Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
