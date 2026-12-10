'use client'

import {useEffect, useRef, useState} from 'react'

export function ExamProctor({examId}: {examId: string}) {
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState(false)
  const [fullscreen, setFullscreen] = useState(true)
  const [message, setMessage] = useState('')
  const resumeDialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!fullscreen) resumeDialog.current?.showModal()
    else resumeDialog.current?.close()
  }, [fullscreen])
  const stream = useRef<MediaStream | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; stream.current?.getTracks().forEach(t => t.stop()) }
  }, [])
  useEffect(() => {
    let active = true
    async function flag(eventType: string, metadata: string) {
      try {
        const response = await fetch('/api/student/examinations/' + examId + '/heartbeat', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({eventType,metadata}),
          keepalive:true,
        })
        if (!response.ok) throw new Error()
        if (active) setMessage((eventType === 'SUSPICIOUS_ACTIVITY' ? 'Red' : 'Yellow') + ' flag recorded')
      } catch { if (active) setMessage('Flag could not be synced') }
    }
    const onFullscreen = () => {
      setFullscreen(Boolean(document.fullscreenElement))
      if (!document.fullscreenElement) void flag('FULLSCREEN_EXIT','Left fullscreen')
    }
    setFullscreen(Boolean(document.fullscreenElement))
    const onVisibility = () => { if (document.hidden) void flag('TAB_SWITCH','Tab hidden') }
    let blurTimer: ReturnType<typeof setTimeout>
    const onBlur = () => {
      clearTimeout(blurTimer)
      blurTimer = setTimeout(() => {
        if (!document.hidden && !document.hasFocus()) void flag('WINDOW_BLUR','Exam window lost focus')
      }, 350)
    }
    document.addEventListener('fullscreenchange',onFullscreen)
    document.addEventListener('visibilitychange',onVisibility)
    const onShortcut = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (!event.repeat && (key === 'f12' || ((event.ctrlKey && event.shiftKey || event.metaKey && event.altKey) && ['i','j','c'].includes(key)))) {
        void flag('DEVTOOLS_SHORTCUT','Developer tools keyboard shortcut pressed')
      }
    }
    window.addEventListener('keydown',onShortcut)
    window.addEventListener('blur',onBlur)
    let darkFrames = 0
    let reported = false
    const timer = setInterval(() => {
      const element = video.current
      if (!element || !stream.current || element.readyState < 2 || document.hidden) return
      const frame = document.createElement('canvas')
      frame.width = 240; frame.height = 180
      const ctx = frame.getContext('2d', {willReadFrequently:true})
      if (!ctx) return
      ctx.drawImage(element,0,0,240,180)
      const pixels = ctx.getImageData(0,0,240,180).data
      let total = 0
      for (let i = 0; i < pixels.length; i+=16) total += (pixels[i]+pixels[i+1]+pixels[i+2])/3
      const dark = total / (pixels.length/16) < 12
      darkFrames = dark ? darkFrames+1 : 0
      if (!dark) reported = false
      if (darkFrames >= 3 && !reported) {
        reported = true
        void flag('SUSPICIOUS_ACTIVITY',frame.toDataURL('image/jpeg',0.55))
      }
    }, 2500)
    return () => {
      active = false
      clearInterval(timer); clearTimeout(blurTimer)
      document.removeEventListener('fullscreenchange',onFullscreen)
      document.removeEventListener('visibilitychange',onVisibility)
      window.removeEventListener('keydown',onShortcut)
      window.removeEventListener('blur',onBlur)
    }
  }, [examId])
  async function enableCamera() {
    try {
      const media = await navigator.mediaDevices.getUserMedia({video:{width:320,height:240},audio:false})
      if (!mounted.current) {media.getTracks().forEach(t=>t.stop()); return}
      stream.current = media
      video.current!.srcObject = media
      await video.current!.play()
      setCamera(true)
      media.getVideoTracks()[0].onended = () => { setCamera(false); setMessage('Webcam disconnected') }
    } catch { setMessage('Camera unavailable. Check browser camera permissions.') }
  }
  return <div className="flex flex-wrap items-center gap-2 text-xs">
    <dialog ref={resumeDialog} aria-label="Resume fullscreen exam" onCancel={e=>e.preventDefault()} className="rounded-xl border p-6 shadow-lg backdrop:bg-slate-950/70">
      <h2 className="font-bold text-lg">Return to fullscreen</h2>
      <p className="my-3 text-sm">The exam timer continues while this window is open.</p>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={() => document.documentElement.requestFullscreen().catch(()=>setMessage('Fullscreen unavailable'))}>Enter fullscreen</button>
    </dialog>
    <video ref={video} muted playsInline className={camera ? 'w-16 rounded' : 'hidden'} />
    {!camera && <button className="underline" onClick={enableCamera}>Enable webcam and save dark-frame photos for admin review</button>}
    <span role="status">{message}</span>
  </div>
}
