import { redirect } from 'next/navigation'
import { getServerAdmin } from '@/lib/session'
import { PortalHeader } from '@/components/layout/portal-header'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getServerAdmin()

  if (!admin) {
    redirect('/auth/admin-signin')
  }

  return (
    <div className="portal-shell min-h-screen bg-background flex flex-col">
      <PortalHeader
        portal="admin"
        userName={admin.name}
        userSubtitle={admin.email}
      />
      <main className="flex-1">{children}</main>
    </div>
  )
}
