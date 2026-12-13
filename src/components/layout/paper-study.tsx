import Image from 'next/image'
import { RotatingCollegeLogo } from './rotating-college-logo'

export function PaperStudy() {
  return (
    <div className="paper-study college-logo-study">
      <div className="paper-shadow" aria-hidden="true" />
      <Image src="/art/geethanjali-college.svg" alt="Geethanjali College emblem"
        width={449} height={457} priority unoptimized className="paper-sculpture college-logo-poster" />
      <RotatingCollegeLogo />
    </div>
  )
}
