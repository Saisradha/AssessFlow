export type CameraVisibility =
  | 'checking' | 'clear' | 'limited' | 'unavailable' | 'dark' | 'obstructed' | 'no-face' | 'face-framing'

export type CameraIssue = Exclude<CameraVisibility, 'checking' | 'clear' | 'limited'>

export const CAMERA_GUIDANCE: Record<CameraVisibility, string> = {
  checking: 'Checking your camera. Look toward it with your face centered.',
  clear: 'Face visible',
  limited: 'Face detection is unavailable. Keep your face centered and clearly visible.',
  unavailable: 'The camera is not showing live video. Check that it is connected and enabled.',
  dark: 'The camera is too dark. Uncover the lens and add light in front of your face.',
  obstructed: 'The view looks blocked or washed out. Uncover the lens and adjust the lighting.',
  'no-face': 'No face clearly visible. Look toward the camera and keep your face unobstructed.',
  'face-framing': 'Move closer and center your face so it fits fully in the camera view.',
}

export function isCameraIssue(status: CameraVisibility): status is CameraIssue {
  return status !== 'checking' && status !== 'clear' && status !== 'limited'
}

export function getFrameIssue(pixels: Uint8ClampedArray): 'dark' | 'obstructed' | null {
  let total = 0
  let sumSquares = 0
  let samples = 0
  for (let i = 0; i < pixels.length; i += 16) {
    const luma = pixels[i] * 0.2126 + pixels[i + 1] * 0.7152 + pixels[i + 2] * 0.0722
    total += luma
    sumSquares += luma * luma
    samples++
  }
  if (!samples) return 'obstructed'
  const mean = total / samples
  const variance = Math.max(0, sumSquares / samples - mean * mean)
  if (mean < 24) return 'dark'
  if (mean > 246 || variance < 36) return 'obstructed'
  return null
}

type FaceBox = { originX: number; originY: number; width: number; height: number }

export function getFaceStatus(boxes: FaceBox[], width: number, height: number): 'clear' | 'no-face' | 'face-framing' {
  if (!boxes.length) return 'no-face'
  const visible = boxes.some(({ originX: x, originY: y, width: w, height: h }) =>
    w >= width * 0.16 && h >= height * 0.20 &&
    x >= -0.02 * width && y >= -0.02 * height &&
    x + w <= width * 1.02 && y + h <= height * 1.02 &&
    Math.abs(x + w / 2 - width / 2) <= width * 0.34 &&
    Math.abs(y + h / 2 - height / 2) <= height * 0.36
  )
  return visible ? 'clear' : 'face-framing'
}

// Require a sustained bad view and a short stable recovery. Changing the reason
// while a warning is active does not create another proctoring incident.
export function createCameraVisibilityTracker() {
  let status: CameraVisibility = 'checking'
  let bad = 0
  let good = 0
  return (sample: CameraVisibility) => {
    if (sample === 'checking') return { status, incident: null }
    if (isCameraIssue(sample)) {
      good = 0
      if (++bad < 3) return { status, incident: null }
      const incident = isCameraIssue(status) ? null : sample
      status = sample
      return { status, incident }
    }
    bad = 0
    if (++good >= 2) status = sample
    return { status, incident: null }
  }
}
