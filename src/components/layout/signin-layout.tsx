import { PublicHeader } from './public-header'
import { PaperStudy } from './paper-study'

export function SignInLayout({ title, subtitle, children }: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="public-page">
      <PublicHeader />
      <main className="page-width signin-layout">
        <div className="signin-intro">
          <p className="eyebrow"><span />{subtitle}</p>
          <h1>{title}</h1>
          <PaperStudy />
        </div>
        <div className="signin-form">{children}</div>
      </main>
    </div>
  )
}
