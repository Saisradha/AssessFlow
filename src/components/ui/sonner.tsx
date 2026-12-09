'use client'

import { Toaster as Sonner } from 'sonner'
import { useTheme } from '@/components/theme-provider'

export function Toaster(props?: Record<string, unknown>) {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toast]:bg-background group-[.toast]:border-border group-[.toast]:text-foreground group-[.toast]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  )
}
