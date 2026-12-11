'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/components/theme-provider'
import {
  Shield,
  GraduationCap,
  LayoutDashboard,
  FileText,
  HelpCircle,
  Users,
  Activity,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  liveDot?: boolean
}

const adminNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Assessments', href: '/admin/assessments', icon: FileText },
  { label: 'Questions', href: '/admin/questions', icon: HelpCircle },
  { label: 'Candidates', href: '/admin/candidates', icon: Users },
  { label: 'Live Monitor', href: '/admin/monitor', icon: Activity, liveDot: true },
  { label: 'Results', href: '/admin/results', icon: BarChart3 },
  { label: 'Settings', href: '/admin/settings', icon: Settings },
]

const studentNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
]

interface PortalHeaderProps {
  portal: 'admin' | 'student'
  userName: string
  userSubtitle: string
}

export function PortalHeader({ portal, userName, userSubtitle }: PortalHeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [signingOut, setSigningOut] = useState(false)

  // Hide full portal header during active exam taking view so the exam workspace stays focused
  const isExamFocusView = portal === 'student' && pathname.startsWith('/student/examinations/')
  if (isExamFocusView) {
    return null
  }

  const navItems = portal === 'admin' ? adminNavItems : studentNavItems

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await fetch('/api/auth/signout', { method: 'POST' })
      router.push(portal === 'admin' ? '/auth/admin-signin' : '/')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 lg:gap-6">
            <Link
              href={portal === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
              className="flex items-center gap-2.5 shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm shadow-blue-600/25">
                {portal === 'admin' ? (
                  <Shield className="h-5 w-5 text-white" />
                ) : (
                  <GraduationCap className="h-5 w-5 text-white" />
                )}
              </div>
              <div className="hidden sm:block">
                <span className="font-bold text-slate-900 dark:text-white tracking-tight">AssessFlow</span>
                <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                  {portal === 'admin' ? 'Admin' : 'Student'}
                </span>
              </div>
            </Link>

            <nav aria-label={portal === 'admin' ? 'Admin navigation' : 'Student navigation'} className="flex min-w-0 items-center gap-1 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/admin/dashboard' &&
                    item.href !== '/student/dashboard' &&
                    pathname.startsWith(item.href))
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {item.liveDot && (
                      <span className="relative flex h-2 w-2 ml-0.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-sm font-medium text-slate-900 dark:text-white leading-tight">
                {userName}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{userSubtitle}</span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg text-slate-600 dark:text-slate-300"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-lg gap-1.5 text-slate-700 dark:text-slate-200"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out...' : 'Sign Out'}</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
