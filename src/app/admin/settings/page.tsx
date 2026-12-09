'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { Shield, Database, Radio, UserPlus } from 'lucide-react'

export default function AdminSettingsPage() {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [creating, setCreating] = useState(false)

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch('/api/auth/admin-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, autoSignIn: false }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to create admin')
      toast({
        title: 'Admin Account Created',
        description: `${json.admin.name} (${json.admin.email}) can now sign in.`,
      })
      setName('')
      setEmail('')
      setPassword('')
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed',
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Platform Settings</h1>
        <p className="text-slate-500 mt-1">Manage administrator accounts, Google Sign-In, and real-time engine settings.</p>
      </div>

      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-600" />
            Create Administrator Account
          </CardTitle>
          <CardDescription>Add another admin account for your organization</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createAdmin} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input placeholder="Admin Name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Email Address</Label>
              <Input type="email" placeholder="admin@college.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Password (min 6 chars)</Label>
              <Input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" disabled={creating} className="rounded-xl gap-2">
                <UserPlus className="h-4 w-4" />
                {creating ? 'Creating...' : 'Create Admin Account'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="h-5 w-5 text-indigo-600" />
            Google Sign-In Configuration (Admins)
          </CardTitle>
          <CardDescription>Enable Google account sign-in for administrators</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p>
            Set <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">GOOGLE_CLIENT_ID</code> and{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">GOOGLE_CLIENT_SECRET</code> in{' '}
            <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">.env</code> and restart the Next.js server.
          </p>
          <p>
            Students continue signing in strictly with the roll number / email and password credentials issued by an administrator.
          </p>
        </CardContent>
      </Card>

      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Radio className="h-5 w-5 text-emerald-600" />
            Real-Time Monitoring & Exam Engine
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-400" />
            Server-authoritative exam timing persisted in PostgreSQL via Prisma ORM.
          </p>
          <p>
            Live Monitor polls every 2 seconds for active examinee progress, heartbeats, and tab-switch proctoring events.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
