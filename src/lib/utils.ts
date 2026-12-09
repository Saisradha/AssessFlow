import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(date: Date | string) {
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function calculateTimeRemaining(deadline: Date | string): { minutes: number; seconds: number } {
  const now = new Date()
  const deadlineDate = new Date(deadline)
  const diff = Math.max(0, Math.floor((deadlineDate.getTime() - now.getTime()) / 1000))
  return {
    minutes: Math.floor(diff / 60),
    seconds: diff % 60,
  }
}

export function formatNumber(num: number) {
  return num.toLocaleString('en-IN')
}

export function calculatePercentage(score: number, total: number) {
  if (total === 0) return 0
  return Math.round((score / total) * 100)
}

export function truncateString(str: string, maxLength: number) {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength) + '...'
}