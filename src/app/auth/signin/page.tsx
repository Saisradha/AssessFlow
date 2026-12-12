'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { SignInLayout } from '@/components/layout/signin-layout'
import {
  Loader2,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  KeyRound,
} from 'lucide-react'

const studentSigninSchema = z.object({
  email: z.string().trim().min(1, 'Roll number or email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type StudentSigninFormData = z.infer<typeof studentSigninSchema>

export default function StudentSignInPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StudentSigninFormData>({
    resolver: zodResolver(studentSigninSchema),
  })

  const onSubmit = async (data: StudentSigninFormData) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          role: 'student',
        }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || 'Invalid credentials')
      }

      router.push('/student/dashboard')
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Sign in failed',
        description: error instanceof Error ? error.message : 'Something went wrong',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <SignInLayout title="Student portal" subtitle="Examination & recruitment">
      <Card className="overflow-hidden bg-card">
        <CardHeader className="pb-4 space-y-1">
          <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">
            Student Sign In
          </CardTitle>
          <CardDescription className="text-slate-500 dark:text-slate-400">
            Enter your assigned credentials to access your examinations
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-md border border-brand-200/80 dark:border-brand-900/60 bg-brand-50/70 dark:bg-brand-950/30 p-3 text-xs text-brand-800 dark:text-brand-300 flex items-start gap-2">
            <KeyRound className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Students must sign in using the exact Roll Number / Email and Password issued by the administrator.
            </span>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Assigned Roll Number or Email
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="text"
                  placeholder="e.g., TEST001 or student@email.com"
                  {...register('email')}
                  className="h-11 rounded-md pl-10 bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                  autoComplete="username"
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
                  placeholder="Enter your password"
                  {...register('password')}
                  className="h-11 rounded-md pl-10 pr-10 bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700"
                  autoComplete="current-password"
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
              className="w-full h-11 text-sm font-semibold rounded-md bg-primary text-primary-foreground"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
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

        <CardFooter className="justify-center border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 py-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </CardFooter>
      </Card>
    </SignInLayout>
  )
}
