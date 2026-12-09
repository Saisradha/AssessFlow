'use client'

import { toast as sonnerToast, Toaster } from 'sonner'

type ToastProps = {
  title?: string
  description?: string
  variant?: 'default' | 'destructive'
}

export function useToast() {
  const toast = ({ title, description, variant }: ToastProps) => {
    if (variant === 'destructive') {
      sonnerToast.error(title, { description })
    } else {
      sonnerToast(title, { description })
    }
  }

  return { toast }
}

export { Toaster }