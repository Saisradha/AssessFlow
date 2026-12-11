import { afterEach, describe, expect, it, vi } from 'vitest'
import { startDashboardPolling } from './dashboard-polling'

class Visibility extends EventTarget {
  hidden = false

  setHidden(hidden: boolean) {
    this.hidden = hidden
    this.dispatchEvent(new Event('visibilitychange'))
  }
}

afterEach(() => vi.useRealTimers())

describe('student dashboard polling', () => {
  it('never overlaps slow requests and waits before refreshing again', async () => {
    vi.useFakeTimers()
    const visibility = new Visibility()
    let finish!: () => void
    const refresh = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))
    const stop = startDashboardPolling(visibility, refresh, vi.fn())

    visibility.setHidden(true)
    visibility.setHidden(false)
    await vi.advanceTimersByTimeAsync(7000)
    expect(refresh).toHaveBeenCalledTimes(1)
    finish()
    await vi.advanceTimersByTimeAsync(7999)
    expect(refresh).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(4001)
    expect(refresh).toHaveBeenCalledTimes(2)
    stop()
    finish()
  })

  it('pauses hidden tabs and refreshes immediately on return', async () => {
    vi.useFakeTimers()
    const visibility = new Visibility()
    visibility.setHidden(true)
    const refresh = vi.fn(async () => {})
    const stop = startDashboardPolling(visibility, refresh, vi.fn())
    await vi.advanceTimersByTimeAsync(30000)
    expect(refresh).not.toHaveBeenCalled()
    visibility.setHidden(false)
    expect(refresh).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(0)
    visibility.setHidden(true)
    await vi.advanceTimersByTimeAsync(30000)
    expect(refresh).toHaveBeenCalledTimes(1)
    visibility.setHidden(false)
    expect(refresh).toHaveBeenCalledTimes(2)
    stop()
  })

  it('recovers from a timed-out request and aborts on cleanup', async () => {
    vi.useFakeTimers()
    const visibility = new Visibility()
    const onError = vi.fn()
    const refresh = vi.fn((signal: AbortSignal) => new Promise<void>((_, reject) => {
      signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
    }))
    const stop = startDashboardPolling(visibility, refresh, onError)
    await vi.advanceTimersByTimeAsync(15000)
    expect(onError).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(12000)
    expect(refresh).toHaveBeenCalledTimes(2)
    stop()
    expect(refresh.mock.calls[1][0].aborted).toBe(true)
    await vi.advanceTimersByTimeAsync(30000)
    expect(refresh).toHaveBeenCalledTimes(2)
    expect(onError).toHaveBeenCalledTimes(1)
  })
})
