'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Wordmark } from './wordmark'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/components/theme-provider'
import {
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
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="border-b">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Wordmark href={portal === 'admin' ? '/admin/dashboard' : '/student/dashboard'} />
            <span className="hidden border-l pl-4 text-xs font-medium uppercase tracking-widest text-muted-foreground sm:inline">
              {portal === 'admin' ? 'Admin' : 'Student'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="mr-3 hidden text-right md:block">
              <p className="text-sm font-semibold">{userName}</p>
              <p className="text-xs text-muted-foreground">{userSubtitle}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Toggle theme"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
              {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
            </Button>
            <Button variant="outline" size="sm" aria-label="Sign out" disabled={signingOut}
              onClick={handleSignOut} className="gap-2">
              <LogOut /><span className="hidden sm:inline">{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </Button>
          </div>
        </div>
      </div>
      <nav className="portal-nav mx-auto max-w-7xl px-2 sm:px-3" aria-label={portal === 'admin' ? 'Admin navigation' : 'Student navigation'}>
        {navItems.map(({ href, label, icon: Icon, liveDot }) => (
          <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined}>
            <Icon className="h-4 w-4" />{label}
            {liveDot && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
          </Link>
        ))}
      </nav>
    </header>
  )
}
