import { redirect } from 'next/navigation'
import { getServerStudent } from '@/lib/session'
import { PortalHeader } from '@/components/layout/portal-header'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const student = await getServerStudent()

  if (!student) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <PortalHeader
        portal="student"
        userName={student.name}
        userSubtitle={`Roll: ${student.rollNumber}`}
      />
      <main className="flex-1">{children}</main>
    </div>
  )
}
