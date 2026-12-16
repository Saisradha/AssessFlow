'use client'

import { useEffect, useState, type RefObject } from 'react'
import type { FaceDetector } from '@mediapipe/tasks-vision'
import { createCameraVisibilityTracker, getFaceStatus, getFrameIssue, type CameraIssue, type CameraVisibility } from '@/lib/camera-visibility'

async function loadDetector() {
  const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision')
  const wasm = await FilesetResolver.forVisionTasks('/proctor-vision')
  return FaceDetector.createFromOptions(wasm, {
    baseOptions: { modelAssetPath: '/proctor-vision/blaze-face-v1.tflite', delegate: 'CPU' },
    runningMode: 'IMAGE',
    minDetectionConfidence: 0.55,
  })
}

export function useCameraVisibility(
  videoRef: RefObject<HTMLVideoElement>,
  active: boolean,
  onIncident?: (issue: CameraIssue) => void
) {
  const [status, setStatus] = useState<CameraVisibility>('checking')

  useEffect(() => {
    setStatus('checking')
    if (!active) return
    let stopped = false
    let detector: FaceDetector | undefined
    let modelState: 'loading' | 'ready' | 'unavailable' = 'loading'
    let previousTime: number | undefined
    const track = createCameraVisibilityTracker()
    const frame = document.createElement('canvas')
    const ctx = frame.getContext('2d', { willReadFrequently: true })
    const deadline = window.setTimeout(() => { modelState = 'unavailable' }, 8000)
    loadDetector().then((loaded) => {
      if (stopped) {
        loaded.close()
        return
      }
      detector = loaded
      modelState = 'ready'
    }).catch(() => {
      modelState = 'unavailable'
    }).finally(() => window.clearTimeout(deadline))

    const poll = () => {
      if (document.hidden) {
        previousTime = undefined
        return
      }
      const video = videoRef.current
      let sample: CameraVisibility = 'unavailable'
      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 &&
          video.currentTime !== previousTime) {
        previousTime = video.currentTime
        if (!ctx) {
          sample = 'limited'
        } else {
          const height = Math.min(640, Math.max(1, Math.round(320 * video.videoHeight / video.videoWidth)))
          if (frame.width !== 320 || frame.height !== height) {
            frame.width = 320
            frame.height = height
          }
          try {
            ctx.drawImage(video, 0, 0, frame.width, frame.height)
            const issue = getFrameIssue(ctx.getImageData(0, 0, frame.width, frame.height).data)
            sample = issue ?? (modelState === 'loading' ? 'checking' : 'limited')
            if (!issue && detector) {
              try {
                const boxes = detector.detect(frame).detections.flatMap(({ boundingBox }) =>
                  boundingBox ? [boundingBox] : []
                )
                sample = getFaceStatus(boxes, frame.width, frame.height)
              } catch {
                detector.close()
                detector = undefined
                modelState = 'unavailable'
                sample = 'limited'
              }
            }
          } catch {
            sample = 'unavailable'
          }
        }
      }
      const result = track(sample)
      setStatus(result.status)
      if (result.incident) onIncident?.(result.incident)
    }
    const timer = window.setInterval(poll, 1250)

    return () => {
      stopped = true
      window.clearInterval(timer)
      window.clearTimeout(deadline)
      detector?.close()
    }
  }, [videoRef, active, onIncident])

  return active ? status : 'checking'
}
