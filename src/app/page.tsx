import Link from 'next/link'
import Image from 'next/image'
import { ArrowDown, ArrowUpRight, Braces, Fingerprint, Timer } from 'lucide-react'
import { PublicHeader } from '@/components/layout/public-header'
import { RotatingCollegeLogo } from '@/components/layout/rotating-college-logo'
import { Wordmark } from '@/components/layout/wordmark'

const highlights = [
  { icon: Timer, title: 'Synchronized timing', description: 'Follow a server-synced countdown. Each response saves automatically as you work.' },
  { icon: Braces, title: 'Coding & aptitude', description: 'Work through multiple-choice questions, numerical problems, and coding challenges.' },
  { icon: Fingerprint, title: 'Fair examinations', description: 'Individual question papers and live proctoring support a fair assessment for every candidate.' },
]

export default function HomePage() {
  return (
    <div className="public-page landing-page">
      <PublicHeader home />
      <main className="page-width">
        <section className="landing-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span />Examination &amp; recruitment</p>
            <h1 id="hero-title">Online<br /><em>assessments.</em></h1>
            <p className="hero-description">Access your scheduled exams, complete assessments, and review your results with your institution’s student credentials.</p>
            <div className="hero-actions">
              <Link href="/auth/signin" className="ink-button">Enter student portal <ArrowUpRight size={18} /></Link>
              <a href="#platform" className="text-link">Explore platform <ArrowDown size={15} /></a>
            </div>
          </div>
          <div className="paper-study college-logo-study">
            <div className="paper-shadow" aria-hidden="true" />
            <Image src="/art/geethanjali-college.svg" alt="Geethanjali College of Engineering and Technology"
              width={1132} height={714} priority unoptimized className="paper-sculpture college-logo-poster" />
            <RotatingCollegeLogo />
          </div>
        </section>
        <section className="platform-section" id="platform" aria-labelledby="platform-title">
          <h2 id="platform-title">Inside the platform</h2>
          <div className="feature-grid">
            {highlights.map(({ icon: Icon, title, description }) => (
              <article key={title} className="feature">
                <div className="feature-icon"><Icon size={23} strokeWidth={1.65} /></div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="public-footer"><div className="page-width"><Wordmark /><span>Online examination &amp; recruitment portal</span></div></footer>
    </div>
  )
}
