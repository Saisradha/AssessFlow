import Link from 'next/link'

export function Wordmark({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="wordmark" aria-label="AssessFlow home">
      <span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span>
      AssessFlow
    </Link>
  )
}
