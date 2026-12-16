import { describe, expect, it } from 'vitest'
import { createCameraVisibilityTracker, getFaceStatus, getFrameIssue } from './camera-visibility'

const frame = (light: (i: number) => number) =>
  Uint8ClampedArray.from({ length: 256 * 4 }, (_, i) => i % 4 === 3 ? 255 : light(i >> 2))

describe('camera visibility checks', () => {
  it('detects a dark lens, a light-colored cover, or a blown-out view', () => {
    expect(getFrameIssue(frame(() => 8))).toBe('dark')
    expect(getFrameIssue(frame((i) => i % 5 + 100))).toBe('obstructed')
    expect(getFrameIssue(frame(() => 255))).toBe('obstructed')
  })
  it('allows an adequately lit, textured frame through to face detection', () => {
    expect(getFrameIssue(frame((i) => i))).toBeNull()
  })
  it('separates no face, a tiny or clipped face, and a face clearly in the frame', () => {
    expect(getFaceStatus([], 320, 240)).toBe('no-face')
    expect(getFaceStatus([{ originX: 120, originY: 70, width: 25, height: 30 }], 320, 240)).toBe('face-framing')
    expect(getFaceStatus([{ originX: -35, originY: 60, width: 100, height: 100 }], 320, 240)).toBe('face-framing')
    expect(getFaceStatus([{ originX: 100, originY: 63, width: 100, height: 110 }], 320, 240)).toBe('clear')
  })
  it('reports one incident after three bad samples, then rearms only after recovery', () => {
    const sample = createCameraVisibilityTracker()
    expect(sample('dark').incident).toBeNull()
    expect(sample('dark').incident).toBeNull()
    expect(sample('no-face')).toEqual({status: 'no-face', incident: 'no-face'})
    expect(sample('obstructed').incident).toBeNull()
    expect(sample('clear').status).toBe('obstructed')
    expect(sample('clear').status).toBe('clear')
    sample('unavailable')
    sample('unavailable')
    expect(sample('unavailable').incident).toBe('unavailable')
  })
  it('does not record slow model loading, brief dips, or fallback mode as a violation', () => {
    const sample = createCameraVisibilityTracker()
    expect(sample('checking').incident).toBeNull()
    sample('dark')
    sample('limited')
    expect(sample('limited')).toEqual({status: 'limited', incident: null})
    expect(sample('dark').incident).toBeNull()
    expect(sample('clear').incident).toBeNull()
  })
})
