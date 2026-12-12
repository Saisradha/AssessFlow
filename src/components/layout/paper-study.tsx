import Image from 'next/image'

export function PaperStudy({ priority = false, children }: { priority?: boolean; children?: React.ReactNode }) {
  return (
    <div className="paper-study" aria-hidden={children ? undefined : true}>
      <i className="register-mark top-left" /><i className="register-mark top-right" />
      <div className="paper-shadow" />
      <Image src="/art/folded-paper.webp" alt="" width={1050} height={984} priority={priority}
        sizes="(max-width: 700px) 90vw, 48vw" className="paper-sculpture" />
      {children}
      <i className="register-mark bottom-left" /><i className="register-mark bottom-right" />
    </div>
  )
}
