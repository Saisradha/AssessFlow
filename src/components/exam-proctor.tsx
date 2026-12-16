'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/use-toast'
import { useCameraVisibility } from '@/components/use-camera-visibility'
import { CAMERA_GUIDANCE, type CameraIssue } from '@/lib/camera-visibility'
import {
  Camera,
  Mic,
  Monitor,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flag,
  Maximize2,
  Loader2,
} from 'lucide-react'

export interface ProctorCheckResult {
  stream: MediaStream
}

interface PreExamSystemCheckProps {
  onReadyChange: (ready: boolean, stream: MediaStream | null) => void
}

export function PreExamSystemCheck({ onReadyChange }: PreExamSystemCheckProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const [checking, setChecking] = useState(false)
  const [browserOk, setBrowserOk] = useState(false)
  const [cameraOk, setCameraOk] = useState(false)
  const [micOk, setMicOk] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const visibility = useCameraVisibility(videoRef, cameraOk)

  useEffect(() => {
    const ready = cameraOk && micOk && !checking && (visibility === 'clear' || visibility === 'limited')
    onReadyChange(ready, ready ? streamRef.current : null)
  }, [cameraOk, micOk, checking, visibility, onReadyChange])

  useEffect(() => {
    const supported =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      Boolean(document.documentElement.requestFullscreen)
    setBrowserOk(supported)
    if (!supported) {
      setErrorMsg('Your browser does not support camera, microphone, or fullscreen APIs.')
    }
  }, [])

  const stopPreview = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current)
    animRef.current = null
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {})
    }
    audioCtxRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      stopPreview()
    }
  }, [stopPreview])

  const runSystemCheck = useCallback(async () => {
    setChecking(true)
    setCameraOk(false)
    setMicOk(false)
    onReadyChange(false, null)
    setErrorMsg(null)
    stopPreview()
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }

    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: { ideal: 'user' } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })

      const vTrack = media.getVideoTracks()[0]
      const aTrack = media.getAudioTracks()[0]

      if (!vTrack || vTrack.readyState !== 'live' || !aTrack || aTrack.readyState !== 'live') {
        media.getTracks().forEach((t) => t.stop())
        throw new Error('Both an active camera and microphone are required to start the test.')
      }

      streamRef.current = media

      if (videoRef.current) {
        videoRef.current.srcObject = media
        await videoRef.current.play().catch(() => {})
      }

      // Live microphone audio meter
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(media)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        source.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)

        const tick = () => {
          analyser.getByteFrequencyData(data)
          let sum = 0
          for (let i = 0; i < data.length; i++) sum += data[i]
          const avg = sum / data.length
          setMicLevel(Math.min(100, Math.round((avg / 64) * 100)))
          animRef.current = requestAnimationFrame(tick)
        }
        tick()
      }

      vTrack.onended = () => {
        setCameraOk(false)
        onReadyChange(false, null)
        setErrorMsg('Camera disconnected. Re-run check to continue.')
      }
      aTrack.onended = () => {
        setMicOk(false)
        onReadyChange(false, null)
        setErrorMsg('Microphone disconnected. Re-run check to continue.')
      }

      setCameraOk(true)
      setMicOk(true)
    } catch (err) {
      setCameraOk(false)
      setMicOk(false)
      onReadyChange(false, null)
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Camera and Microphone permissions were denied. Please allow both in browser settings.'
      )
    } finally {
      setChecking(false)
    }
  }, [onReadyChange, stopPreview])

  // Auto-run if permissions were already granted in this browser
  useEffect(() => {
    if (!browserOk) return
    if (navigator.permissions?.query) {
      Promise.all([
        navigator.permissions.query({ name: 'camera' as PermissionName }).catch(() => null),
        navigator.permissions.query({ name: 'microphone' as PermissionName }).catch(() => null),
      ]).then(([camPerm, micPerm]) => {
        if (camPerm?.state === 'granted' && micPerm?.state === 'granted') {
          void runSystemCheck()
        }
      })
    }
  }, [browserOk, runSystemCheck])

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <p className="font-semibold text-sm text-slate-900 dark:text-white">
            Mandatory Browser, Camera & Microphone Check
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Camera and microphone must stay enabled throughout the entire examination.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={runSystemCheck}
          disabled={checking || !browserOk}
          className="rounded-lg gap-1.5"
        >
          {checking ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Checking...
            </>
          ) : cameraOk && micOk ? (
            'Re-check Devices'
          ) : (
            'Allow Camera & Mic'
          )}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Monitor className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="flex-1 font-medium">Browser & Fullscreen</span>
          {browserOk ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Camera className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="flex-1 font-medium">Camera Access</span>
          {cameraOk ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-amber-500 shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Mic className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="flex-1 font-medium">Microphone Access</span>
          {micOk ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 text-amber-500 shrink-0" />
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="w-36 h-24 rounded-lg overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
          <video
            ref={videoRef}
            muted
            playsInline
            className={cameraOk ? 'w-full h-full object-cover' : 'hidden'}
          />
          {!cameraOk && (
            <span className="text-[11px] text-slate-400 text-center px-2">
              Camera preview
            </span>
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Live Microphone Level
            </span>
            <span className="font-mono text-slate-500">{micOk ? `${micLevel}%` : 'Inactive'}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-75"
              style={{ width: `${micOk ? Math.max(4, micLevel) : 0}%` }}
            />
          </div>
          {cameraOk && (
            <p role="status" className={visibility === 'clear' ? 'text-xs text-emerald-700 dark:text-emerald-400' : 'text-xs text-amber-800 dark:text-amber-300'}>
              {CAMERA_GUIDANCE[visibility]}
            </p>
          )}
          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

interface ExamProctorProps {
  examId: string
  initialStream?: MediaStream | null
  initialFlagCount?: number
  onFlagCountChange?: (count: number) => void
}

export function ExamProctor({
  examId,
  initialStream = null,
  initialFlagCount = 0,
  onFlagCountChange,
}: ExamProctorProps) {
  const { toast } = useToast()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(initialStream)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const mountedRef = useRef(true)
  const lastAudioFlagRef = useRef(0)

  const [cameraOk, setCameraOk] = useState(false)
  const [micOk, setMicOk] = useState(false)
  const [micLevel, setMicLevel] = useState(0)
  const [fullscreen, setFullscreen] = useState(true)
  const [flagCount, setFlagCount] = useState(initialFlagCount)
  const [lastFlag, setLastFlag] = useState<{ severity: 'RED' | 'YELLOW'; text: string } | null>(null)
  const [deviceError, setDeviceError] = useState<string | null>(null)

  useEffect(() => {
    setFlagCount(initialFlagCount)
  }, [initialFlagCount])

  const recordFlag = useCallback(
    async (eventType: string, metadata: string, severity: 'RED' | 'YELLOW' = 'YELLOW') => {
      const label =
        eventType === 'FULLSCREEN_EXIT'
          ? 'Fullscreen exited'
          : eventType === 'TAB_SWITCH'
            ? 'Tab switched'
            : eventType === 'WINDOW_BLUR'
              ? 'Window lost focus'
              : eventType === 'DEVTOOLS_SHORTCUT'
                ? 'DevTools shortcut pressed'
                : eventType === 'COPY_PASTE'
                  ? 'Copy/Paste blocked'
                  : metadata

      setLastFlag({ severity, text: label })
      setFlagCount((c) => {
        const next = c + 1
        onFlagCountChange?.(next)
        return next
      })

      toast({
        variant: 'destructive',
        title: `${severity === 'RED' ? 'Red' : 'Yellow'} Flag Recorded`,
        description: label,
      })

      try {
        const response = await fetch(`/api/student/examinations/${examId}/heartbeat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType, metadata }),
          keepalive: true,
        })
        if (response.ok) {
          const json = await response.json()
          if (typeof json.totalFlags === 'number') {
            setFlagCount(json.totalFlags)
            onFlagCountChange?.(json.totalFlags)
          }
        }
      } catch {
        // recorded locally; heartbeat continues
      }
    },
    [examId, onFlagCountChange, toast]
  )

  const reportCameraIssue = useCallback((issue: CameraIssue) => {
    void recordFlag('SUSPICIOUS_ACTIVITY', CAMERA_GUIDANCE[issue], 'RED')
  }, [recordFlag])
  const visibility = useCameraVisibility(videoRef, cameraOk, reportCameraIssue)

  const attachMediaStream = useCallback(
    async (media: MediaStream) => {
      if (streamRef.current && streamRef.current !== media) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
      streamRef.current = media
      const vTrack = media.getVideoTracks()[0]
      const aTrack = media.getAudioTracks()[0]

      if (videoRef.current) {
        videoRef.current.srcObject = media
        await videoRef.current.play().catch(() => {})
      }

      setCameraOk(Boolean(vTrack && vTrack.readyState === 'live'))
      setMicOk(Boolean(aTrack && aTrack.readyState === 'live'))
      setDeviceError(null)

      if (vTrack) {
        vTrack.onended = () => {
          if (!mountedRef.current) return
          setCameraOk(false)
          setDeviceError('Camera access was stopped or disconnected.')
          void recordFlag('SUSPICIOUS_ACTIVITY', 'Camera disconnected during exam', 'RED')
        }
        vTrack.onmute = () => {
          if (!mountedRef.current) return
          setCameraOk(false)
          void recordFlag('SUSPICIOUS_ACTIVITY', 'Camera muted during exam', 'RED')
        }
        vTrack.onunmute = () => {
          if (mountedRef.current) setCameraOk(true)
        }
      }

      if (aTrack) {
        aTrack.onended = () => {
          if (!mountedRef.current) return
          setMicOk(false)
          setDeviceError('Microphone access was stopped or disconnected.')
          void recordFlag('SUSPICIOUS_ACTIVITY', 'Microphone disconnected during exam', 'RED')
        }
        aTrack.onmute = () => {
          if (!mountedRef.current) return
          setMicOk(false)
          void recordFlag('SUSPICIOUS_ACTIVITY', 'Microphone muted during exam', 'RED')
        }
        aTrack.onunmute = () => {
          if (mountedRef.current) setMicOk(true)
        }
      }
    },
    [recordFlag]
  )

  const ensureCameraAndMic = useCallback(async () => {
    try {
      const existing = streamRef.current
      const existingVideoLive = existing?.getVideoTracks()[0]?.readyState === 'live'
      const existingAudioLive = existing?.getAudioTracks()[0]?.readyState === 'live'

      if (existing && existingVideoLive && existingAudioLive) {
        await attachMediaStream(existing)
        return
      }

      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: { ideal: 'user' } },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      if (!mountedRef.current) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      await attachMediaStream(media)
    } catch {
      setCameraOk(false)
      setMicOk(false)
      setDeviceError('Camera and Microphone access is mandatory throughout the exam.')
      void recordFlag('SUSPICIOUS_ACTIVITY', 'Camera or Microphone permission blocked', 'RED')
    }
  }, [attachMediaStream, recordFlag])

  useEffect(() => {
    mountedRef.current = true
    void ensureCameraAndMic()
    return () => {
      mountedRef.current = false
      streamRef.current?.getTracks().forEach((t) => t.stop())
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [ensureCameraAndMic])

  // Continuous microphone audio monitoring
  useEffect(() => {
    if (!micOk) return

    let analyser: AnalyserNode | null = null
    let audioData: Uint8Array<ArrayBuffer> | null = null
    if (streamRef.current && streamRef.current.getAudioTracks().length > 0) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx()
          audioCtxRef.current = ctx
          const source = ctx.createMediaStreamSource(streamRef.current)
          analyser = ctx.createAnalyser()
          analyser.fftSize = 256
          source.connect(analyser)
          audioData = new Uint8Array(analyser.frequencyBinCount)
        } catch {
          analyser = null
        }
      }
    }

    let loudSamples = 0

    const audioTimer = setInterval(() => {
      if (!analyser || !audioData) return
      analyser.getByteTimeDomainData(audioData)
      let sumSq = 0
      for (let i = 0; i < audioData.length; i++) {
        const norm = (audioData[i] - 128) / 128
        sumSq += norm * norm
      }
      const rms = Math.sqrt(sumSq / audioData.length)
      const pct = Math.min(100, Math.round(rms * 350))
      setMicLevel(pct)

      if (rms > 0.16) {
        loudSamples++
        if (loudSamples >= 3 && Date.now() - lastAudioFlagRef.current > 15000) {
          lastAudioFlagRef.current = Date.now()
          loudSamples = 0
          void recordFlag('SUSPICIOUS_ACTIVITY', 'Sustained speech or background audio detected', 'YELLOW')
        }
      } else {
        loudSamples = 0
      }
    }, 1000)

    return () => {
      clearInterval(audioTimer)
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [micOk, recordFlag])

  // Fullscreen, Tab Switch, Window Blur, DevTools Shortcuts, Copy/Paste listeners
  useEffect(() => {
    const checkInitialFs = Boolean(document.fullscreenElement)
    setFullscreen(checkInitialFs)

    const onFullscreen = () => {
      const isFs = Boolean(document.fullscreenElement)
      setFullscreen(isFs)
      if (!isFs) {
        void recordFlag('FULLSCREEN_EXIT', 'Candidate exited fullscreen', 'YELLOW')
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        void recordFlag('TAB_SWITCH', 'Switched browser tab or minimized window', 'YELLOW')
      }
    }

    let blurTimer: ReturnType<typeof setTimeout>
    const onBlur = () => {
      clearTimeout(blurTimer)
      blurTimer = setTimeout(() => {
        if (!document.hidden && !document.hasFocus()) {
          void recordFlag('WINDOW_BLUR', 'Exam window lost focus', 'YELLOW')
        }
      }, 350)
    }

    const onShortcut = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (
        !event.repeat &&
        (key === 'f12' ||
          (((event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey)) &&
            ['i', 'j', 'c'].includes(key)))
      ) {
        event.preventDefault()
        void recordFlag('DEVTOOLS_SHORTCUT', 'Developer tools keyboard shortcut pressed', 'YELLOW')
      }
    }

    const onCopyPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return
      event.preventDefault()
      void recordFlag('COPY_PASTE', `Attempted ${event.type} in exam`, 'YELLOW')
    }

    document.addEventListener('fullscreenchange', onFullscreen)
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('copy', onCopyPaste)
    document.addEventListener('paste', onCopyPaste)
    window.addEventListener('keydown', onShortcut)
    window.addEventListener('blur', onBlur)

    return () => {
      clearTimeout(blurTimer)
      document.removeEventListener('fullscreenchange', onFullscreen)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('copy', onCopyPaste)
      document.removeEventListener('paste', onCopyPaste)
      window.removeEventListener('keydown', onShortcut)
      window.removeEventListener('blur', onBlur)
    }
  }, [recordFlag])

  const showBlockingOverlay = !fullscreen || !cameraOk || !micOk

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {/* Mandatory Blocking Modal when Fullscreen exited OR Camera/Mic interrupted */}
      {showBlockingOverlay && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  {!fullscreen ? 'Return to Fullscreen Required' : 'Camera & Microphone Required'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The exam timer continues while this warning is open.
                </p>
              </div>
            </div>

            {flagCount > 0 && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Flag className="h-3.5 w-3.5 text-red-600" />
                  {lastFlag ? `${lastFlag.severity} Flag: ${lastFlag.text}` : 'Proctoring flag logged'}
                </span>
                <Badge className="bg-red-600 text-white">{flagCount} Flag(s)</Badge>
              </div>
            )}

            {deviceError && (
              <p className="text-xs text-red-600 dark:text-red-400">{deviceError}</p>
            )}

            <div className="flex flex-col gap-2">
              {(!cameraOk || !micOk) && (
                <Button
                  type="button"
                  onClick={ensureCameraAndMic}
                  className="w-full rounded-xl bg-blue-700 hover:bg-blue-800 text-white gap-2"
                >
                  <Camera className="h-4 w-4" />
                  Restore Camera & Microphone
                </Button>
              )}
              {!fullscreen && (
                <Button
                  type="button"
                  onClick={() =>
                    document.documentElement
                      .requestFullscreen()
                      .then(() => setFullscreen(true))
                      .catch(() => setDeviceError('Browser blocked fullscreen. Press F11 or allow fullscreen.'))
                  }
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                >
                  <Maximize2 className="h-4 w-4" />
                  Re-Enter Fullscreen Mode
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact Live Camera + Mic + Visible Flags Strip in Exam Header */}
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1">
        <video
          ref={videoRef}
          muted
          playsInline
          className={cameraOk ? 'w-10 h-7 rounded object-cover border border-emerald-500/70' : 'hidden'}
        />
        <span
          className={`inline-flex items-center gap-1 font-medium ${
            cameraOk ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          {cameraOk ? 'Cam' : 'Off'}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-medium ${
            micOk ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
          }`}
          title={`Mic level: ${micLevel}%`}
        >
          <Mic className="h-3.5 w-3.5" />
          {micOk ? `${micLevel}%` : 'Off'}
        </span>
      </div>

      {cameraOk && visibility !== 'clear' && visibility !== 'checking' && (
        <span role="status" className="max-w-64 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
          {CAMERA_GUIDANCE[visibility]}
        </span>
      )}

      {/* Prominent Visible Flags Badge */}
      <Badge
        variant="outline"
        className={
          flagCount > 0
            ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300 gap-1.5 font-semibold'
            : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 gap-1'
        }
        title={lastFlag ? `Latest: ${lastFlag.text}` : 'No proctoring flags'}
      >
        <Flag className="h-3.5 w-3.5" />
        {flagCount} {flagCount === 1 ? 'Flag' : 'Flags'}
      </Badge>
    </div>
  )
}
