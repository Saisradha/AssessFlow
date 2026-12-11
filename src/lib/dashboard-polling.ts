type Visibility = Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>

export function startDashboardPolling(
  visibility: Visibility,
  refresh: (signal: AbortSignal) => Promise<void>,
  onError: () => void,
) {
  let stopped = false
  let pending: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const clearTimer = () => {
    clearTimeout(timer)
    timer = undefined
  }

  const refreshNow = async () => {
    if (stopped || visibility.hidden || pending) return

    const controller = new AbortController()
    pending = controller
    const deadline = setTimeout(() => controller.abort(), 15000)
    try {
      await refresh(controller.signal)
    } catch {
      if (!stopped) onError()
    } finally {
      clearTimeout(deadline)
      pending = undefined
      if (!stopped && !visibility.hidden) {
        // Stagger dashboard clients after a room signs in together.
        timer = setTimeout(() => void refreshNow(), 8000 + Math.random() * 4000)
      }
    }
  }

  const onVisibilityChange = () => {
    clearTimer()
    if (!visibility.hidden) void refreshNow()
  }

  visibility.addEventListener('visibilitychange', onVisibilityChange)
  void refreshNow()
  return () => {
    stopped = true
    clearTimer()
    pending?.abort()
    visibility.removeEventListener('visibilitychange', onVisibilityChange)
  }
}
