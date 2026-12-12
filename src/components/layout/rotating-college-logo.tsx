'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { createLogoRenderer, loadCollegeLogo } from './college-logo-renderer'

export function RotatingCollegeLogo() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playingRef = useRef(false)
  const refresh = useRef<() => void>(() => {})
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const request = new AbortController()
    let draw: ReturnType<typeof createLogoRenderer> | undefined
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let yaw = 0, pitch = 0, width = 0, height = 0
    let pointer: number | null = null
    let lastX = 0, lastY = 0
    let visible = true
    let frame = 0, previousTime = 0
    const schedule = () => {
      if (draw && !frame && visible && !document.hidden && width && height) frame = requestAnimationFrame(render)
    }
    function render(time: number) {
      frame = 0
      const spinning = playingRef.current && pointer === null
      if (spinning && previousTime) yaw += Math.min(time - previousTime, 64) * Math.PI * 2 / 36000
      previousTime = spinning ? time : 0
      draw?.(yaw, pitch)
      if (spinning) schedule()
    }
    function syncVisibility() {
      cancelAnimationFrame(frame)
      frame = 0
      previousTime = 0
      schedule()
    }
    function syncPreference() {
      playingRef.current = !motion.matches
      setPlaying(playingRef.current)
      previousTime = 0
      schedule()
    }
    function rotate(dx: number, dy: number) {
      yaw += dx
      pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch + dy))
      schedule()
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || pointer !== null) return
      pointer = e.pointerId
      lastX = e.clientX
      lastY = e.clientY
      previousTime = 0
      canvas!.setPointerCapture(e.pointerId)
      schedule()
    }
    function move(e: PointerEvent) {
      if (pointer !== e.pointerId) return
      rotate((e.clientX - lastX) * .012, (e.clientY - lastY) * .009)
      lastX = e.clientX
      lastY = e.clientY
    }
    function release(e: PointerEvent) {
      if (pointer !== e.pointerId) return
      pointer = null
      previousTime = 0
      schedule()
    }
    function key(e: KeyboardEvent) {
      switch (e.key) {
        case 'ArrowLeft': rotate(-.18, 0); break
        case 'ArrowRight': rotate(.18, 0); break
        case 'ArrowUp': rotate(0, -.15); break
        case 'ArrowDown': rotate(0, .15); break
        default: return
      }
      e.preventDefault()
    }
    const sizeObserver = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width
      height = entry.contentRect.height
      if (!width || !height) return
      const density = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      if (draw) {
        draw(yaw, pitch)
        setReady(true)
      }
      schedule()
    })
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncVisibility()
    })
    loadCollegeLogo(request.signal).then(meshes => {
      if (request.signal.aborted) return
      draw = createLogoRenderer(ctx, meshes)
      if (width && height) {
        draw(yaw, pitch)
        setReady(true)
        schedule()
      }
    }).catch(() => {
      // The matching SVG stays visible when the model is unavailable.
    })
    sizeObserver.observe(canvas)
    viewObserver.observe(canvas)
    refresh.current = () => { previousTime = 0; schedule() }
    syncPreference()
    motion.addEventListener('change', syncPreference)
    document.addEventListener('visibilitychange', syncVisibility)
    canvas.addEventListener('keydown', key)
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', release)
    return () => {
      request.abort()
      cancelAnimationFrame(frame)
      sizeObserver.disconnect()
      viewObserver.disconnect()
      motion.removeEventListener('change', syncPreference)
      document.removeEventListener('visibilitychange', syncVisibility)
      canvas.removeEventListener('keydown', key)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', release)
    }
  }, [])

  return (
    <div className="paper-viewer" data-ready={ready}>
      <canvas ref={canvasRef} tabIndex={ready ? 0 : -1} role="group"
        aria-label="3D Geethanjali College of Engineering and Technology logo. Drag or use the arrow keys to rotate." />
      {ready && (
        <div className="paper-controls">
          <button type="button" aria-label={playing ? 'Pause rotation' : 'Play rotation'} title={playing ? 'Pause rotation' : 'Play rotation'}
            onClick={() => {
              playingRef.current = !playingRef.current
              setPlaying(playingRef.current)
              refresh.current()
            }}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      )}
    </div>
  )
}
