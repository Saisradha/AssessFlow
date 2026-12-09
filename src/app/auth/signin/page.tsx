'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
  GraduationCap,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sun,
  Moon,
  UserPlus,
  KeyRound,
} from 'lucide-react'

const signinSchema = z
  .object({
    name: z.string().optional(),
    email: z.string().trim().min(1, 'This field is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['admin', 'student']),
    mode: z.enum(['signin', 'signup']),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'admin' && !z.string().email().safeParse(data.email).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please enter a valid admin email address',
        path: ['email'],
      })
    }
    if (data.role === 'admin' && data.mode === 'signup' && (!data.name || data.name.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please enter your full name (min 2 characters)',
        path: ['name'],
      })
    }
  })

type SigninFormData = z.infer<typeof signinSchema>

const roleOptions = [
  {
    value: 'admin',
    label: 'Administrator',
    icon: Shield,
    description: 'Manage assessments & candidates',
  },
  {
    value: 'student',
    label: 'Student',
    icon: GraduationCap,
    description: 'Sign in with given credentials',
  },
] as const

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

function SignInContent() {
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null)
  const [showGoogleGuide, setShowGoogleGuide] = useState(false)
  const [origin, setOrigin] = useState('http://localhost:3001')

  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const { resolvedTheme, setTheme } = useTheme()

  const googleError = searchParams.get('googleError')

  useEffect(() => {
    setOrigin(window.location.origin)
    fetch('/api/auth/google/status')
      .then((r) => r.json())
      .then((d) => setGoogleConfigured(Boolean(d.configured)))
      .catch(() => setGoogleConfigured(false))
  }, [])

  useEffect(() => {
    if (googleError === 'not_configured') {
      setShowGoogleGuide(true)
    } else if (googleError) {
      toast({
        variant: 'destructive',
        title: 'Google Sign-In Error',
        description: `Authentication could not complete (${googleError.replace(/_/g, ' ')}).`,
      })
    }
  }, [googleError, toast])

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SigninFormData>({
    resolver: zodResolver(signinSchema),
    defaultValues: {
      role: 'admin',
      mode: 'signin',
    },
  })

  const role = watch('role')
  const mode = watch('mode')
  const selectedRole = roleOptions.find((r) => r.value === role)

  const onSubmit = async (data: SigninFormData) => {
    setIsLoading(true)
    try {
      if (data.role === 'admin' && data.mode === 'signup') {
        const response = await fetch('/api/auth/admin-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: data.name,
            email: data.email,
            password: data.password,
          }),
        })
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.error || 'Failed to create admin account')
        }
        toast({ title: 'Admin Account Created', description: `Welcome, ${result.admin.name}!` })
        router.push('/admin/dashboard')
        return
      }

      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          role: data.role,
        }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || 'Signin failed')
      }

      if (data.role === 'admin') {
        router.push('/admin/dashboard')
      } else {
        router.push('/student/dashboard')
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: error instanceof Error ? error.message : 'Something went wrong',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fillDemoCredentials = (targetRole: 'admin' | 'student', email: string, password: string) => {
    setValue('role', targetRole, { shouldValidate: true })
    setValue('mode', 'signin', { shouldValidate: true })
    setValue('email', email, { shouldValidate: true })
    setValue('password', password, { shouldValidate: true })
  }

  const handleGoogleClick = () => {
    if (googleConfigured === false) {
      setShowGoogleGuide(true)
      return
    }
    window.location.href = '/api/auth/google?from=signin'
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/60 to-indigo-100/70 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60 px-4 py-10">
      {/* Theme Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          className="rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </Button>
      </div>

      {/* Subtle ambient background accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-400/15 blur-3xl dark:bg-blue-600/10" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-400/15 blur-3xl dark:bg-indigo-600/10" />

      <div className="relative w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 mb-3 shadow-lg shadow-blue-600/25 ring-4 ring-white/80 dark:ring-slate-900/80">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            AssessFlow
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Online Recruitment & Examination Platform
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid grid-cols-2 gap-3 mb-5" role="radiogroup" aria-label="Select role">
          {roleOptions.map((option) => {
            const Icon = option.icon
            const isSelected = role === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setValue('role', option.value, { shouldValidate: true })
                  if (option.value === 'student') {
                    setValue('mode', 'signin', { shouldValidate: true })
                  }
                }}
                role="radio"
                aria-checked={isSelected}
                className={`relative p-4 rounded-2xl border transition-colors duration-100 flex flex-col items-center text-center cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-white dark:bg-slate-800/90 shadow-md shadow-blue-600/10 ring-2 ring-blue-600/15'
                    : 'border-slate-200/80 dark:border-slate-700/80 bg-white/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/70'
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="absolute top-2.5 right-2.5 h-4 w-4 text-blue-600 dark:text-blue-400" />
                )}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                      : 'bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span
                  className={`font-semibold text-sm ${
                    isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {option.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {option.description}
                </span>
              </button>
            )
          })}
        </div>

        {/* Form Card */}
        <Card className="rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-none border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md">
          <CardHeader className="pb-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">
                  {role === 'admin' && mode === 'signup' ? 'Create Admin Account' : 'Welcome back'}
                </CardTitle>
                <CardDescription className="text-slate-500 dark:text-slate-400 mt-0.5">
                  {role === 'admin' && mode === 'signup'
                    ? 'Register a new administrator account'
                    : `Sign in to your ${selectedRole?.label.toLowerCase()} account`}
                </CardDescription>
              </div>
              {role === 'admin' && (
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setValue('mode', 'signin', { shouldValidate: true })}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      mode === 'signin'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('mode', 'signup', { shouldValidate: true })}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Create
                  </button>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {role === 'admin' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleGoogleClick}
                  className="w-full h-11 rounded-xl gap-2.5 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium"
                >
                  <GoogleIcon />
                  Continue with Google
                </Button>

                {showGoogleGuide && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                    <p className="font-semibold">Google OAuth setup required in .env</p>
                    <p>Add your Google Cloud OAuth credentials to `.env` and restart the server:</p>
                    <pre className="bg-white/80 dark:bg-slate-900 rounded p-2 font-mono text-[11px] overflow-x-auto">
                      {`GOOGLE_CLIENT_ID="your-client-id"\nGOOGLE_CLIENT_SECRET="your-secret"`}
                    </pre>
                    <p>
                      Authorized Redirect URI:{' '}
                      <code className="font-mono underline">{`${origin}/api/auth/google/callback`}</code>
                    </p>
                  </div>
                )}

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="mx-3 shrink text-xs uppercase text-slate-400">or with email</span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>
              </>
            )}

            {role === 'student' && (
              <div className="rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3 text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
                <KeyRound className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Students must sign in using the exact Roll Number / Email and Password issued by the administrator.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {role === 'admin' && mode === 'signup' && (
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="Your full name"
                      {...register('name')}
                      className="h-11 rounded-xl pl-10 bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                      disabled={isLoading}
                    />
                  </div>
                  {errors.name && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 pt-0.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.name.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {role === 'admin' ? 'Email Address' : 'Assigned Roll Number or Email'}
                </Label>
                <div className="relative">
                  {role === 'admin' ? (
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  ) : (
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  )}
                  <Input
                    id="email"
                    type={role === 'admin' ? 'email' : 'text'}
                    placeholder={role === 'admin' ? 'admin@example.com' : 'e.g., TEST001 or student@email.com'}
                    {...register('email')}
                    className="h-11 rounded-xl pl-10 bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                    autoComplete={role === 'admin' ? 'email' : 'username'}
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 pt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={mode === 'signup' ? 'Create a password (min 6 chars)' : 'Enter your password'}
                    {...register('password')}
                    className="h-11 rounded-xl pl-10 pr-10 bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 pt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-600/20"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'signup' ? 'Creating Account...' : 'Signing in...'}
                  </span>
                ) : mode === 'signup' && role === 'admin' ? (
                  <span className="flex items-center justify-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    Create Admin Account
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex-col items-stretch gap-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 rounded-b-2xl py-4">
            <p className="text-xs font-medium text-center text-slate-500 dark:text-slate-400">
              Demo Credentials (click to autofill)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemoCredentials('admin', 'admin@example.com', 'admin123')}
                className="flex flex-col items-start rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-left hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Admin
                </span>
                <span className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate w-full">
                  admin@example.com
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">admin123</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('student', 'TEST001', 'test001123')}
                className="flex flex-col items-start rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-left hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Student
                </span>
                <span className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate w-full">
                  TEST001
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">test001123</span>
              </button>
            </div>
          </CardFooter>
        </Card>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          Built for secure, fair recruitment assessments
        </p>
      </div>
    </div>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <SignInContent />
    </Suspense>
  )
}
