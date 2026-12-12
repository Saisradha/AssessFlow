'use client'

import Link from 'next/link'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import { Wordmark } from './wordmark'

export function PublicHeader({ home = false }: { home?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()
  const dark = resolvedTheme === 'dark'
  return (
    <header className="public-header">
      <div className="page-width masthead">
        <Wordmark />
        <nav aria-label="Main navigation" className="masthead-nav">
          {home && <a href="#platform" className="overview-link">Platform overview</a>}
          <button className="theme-switch" type="button" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {home && <Link className="nav-signin" href="/auth/signin">Student login <span aria-hidden="true">↗</span></Link>}
        </nav>
      </div>
    </header>
  )
}
