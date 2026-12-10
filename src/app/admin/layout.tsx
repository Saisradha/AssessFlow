import { redirect } from 'next/navigation'
import { getServerAdmin } from '@/lib/session'
import { PortalHeader } from '@/components/layout/portal-header'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getServerAdmin()

  if (!admin) {
    redirect('/auth/admin-signin')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <PortalHeader
        portal="admin"
        userName={admin.name}
        userSubtitle={admin.email}
      />
      <main className="flex-1">{children}</main>
    </div>
  )
}
