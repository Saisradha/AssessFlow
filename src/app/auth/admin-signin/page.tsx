'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { useTheme } from '@/components/theme-provider'
import {
  Loader2,
  Shield,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Sun,
  Moon,
  UserPlus,
} from 'lucide-react'

const schema = z
  .object({
    name: z.string().optional(),
    email: z.string().email('Please enter a valid email'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    mode: z.enum(['signin', 'signup']),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'signup' && (!data.name || data.name.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Name must be at least 2 characters',
        path: ['name'],
      })
    }
  })

type FormData = z.infer<typeof schema>

function AdminSignInContent() {
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null)
  const [showGoogleGuide, setShowGoogleGuide] = useState(false)
  const [origin, setOrigin] = useState('http://localhost:3001')

  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    setOrigin(window.location.origin)
    fetch('/api/auth/google/status')
      .then((r) => r.json())
      .then((d) => setGoogleConfigured(Boolean(d.configured)))
      .catch(() => setGoogleConfigured(false))
  }, [])

  useEffect(() => {
    if (searchParams.get('googleError') === 'not_configured') {
      setShowGoogleGuide(true)
    }
  }, [searchParams])

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { mode: 'signin' },
  })

  const mode = watch('mode')

  const onSubmit = async (data: FormData) => {
    setIsLoading(true)
    try {
      const endpoint = data.mode === 'signup' ? '/api/auth/admin-register' : '/api/auth/admin-signin'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Authentication failed')

      router.push('/admin/dashboard')
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Something went wrong',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/70 to-blue-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 px-4 py-10">
      <div className="fixed top-4 right-4 z-50">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          className="rounded-xl bg-white/90 dark:bg-slate-900/90"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </Button>
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-700 dark:from-blue-600 dark:to-indigo-600 mb-4 shadow-lg ring-4 ring-white/80 dark:ring-slate-900/80">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            AssessFlow Admin
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Administrator Portal</p>
        </div>

        <Card className="rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-none border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md">
          <CardHeader className="pb-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">
                  {mode === 'signup' ? 'Create Admin Account' : 'Welcome back'}
                </CardTitle>
                <CardDescription className="text-slate-500 dark:text-slate-400">
                  {mode === 'signup'
                    ? 'Register an administrator account'
                    : 'Sign in to access the administration dashboard'}
                </CardDescription>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setValue('mode', 'signin', { shouldValidate: true })}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    mode === 'signin'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setValue('mode', 'signup', { shouldValidate: true })}
                  className={`px-2.5 py-1 rounded-md font-medium ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  Create
                </button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (googleConfigured === false) {
                  setShowGoogleGuide(true)
                  return
                }
                window.location.href = '/api/auth/google?from=admin'
              }}
              className="w-full h-11 rounded-xl gap-2 bg-white dark:bg-slate-800"
            >
              Continue with Google
            </Button>

            {showGoogleGuide && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-semibold">Add Google OAuth keys in .env:</p>
                <pre className="bg-white/80 dark:bg-slate-900 rounded p-2 font-mono text-[11px] overflow-x-auto">
                  {`GOOGLE_CLIENT_ID="your-client-id"\nGOOGLE_CLIENT_SECRET="your-secret"`}
                </pre>
                <p>Redirect URI: <code className="font-mono">{`${origin}/api/auth/google/callback`}</code></p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input id="name" placeholder="Administrator name" {...register('name')} className="h-11 rounded-xl pl-10" />
                  </div>
                  {errors.name && (
                    <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" />{errors.name.message}</p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@example.com"
                    {...register('email')}
                    className="h-11 rounded-xl pl-10"
                    autoComplete="email"
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" />{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    {...register('password')}
                    className="h-11 rounded-xl pl-10 pr-10"
                    autoComplete="current-password"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3.5 w-3.5" />{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full h-11 rounded-xl font-semibold" disabled={isLoading}>
                {isLoading ? (
                  <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Please wait...</span>
                ) : mode === 'signup' ? (
                  <span className="flex items-center gap-2"><UserPlus className="h-4 w-4" /> Create Admin Account</span>
                ) : (
                  <span className="flex items-center gap-2">Sign In <ArrowRight className="h-4 w-4" /></span>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex-col items-center gap-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 rounded-b-2xl py-4">
            <button
              type="button"
              onClick={() => {
                setValue('mode', 'signin')
                setValue('email', 'admin@example.com', { shouldValidate: true })
                setValue('password', 'admin123', { shouldValidate: true })
              }}
              className="text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600"
            >
              Demo: <span className="font-mono bg-white dark:bg-slate-900 border px-2 py-1 rounded-md">admin@example.com / admin123</span>
            </button>
            <Link href="/auth/signin" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
              <ArrowLeft className="h-3 w-3" />
              Back to unified sign in
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

export default function AdminSignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <AdminSignInContent />
    </Suspense>
  )
}
