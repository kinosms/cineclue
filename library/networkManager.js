// Shared transport status. Never retry mutations automatically here.
let failedAt = null
let listeners = new Set()
export function networkFailed() { return failedAt !== null }
export function subscribeNetworkStatus(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function markNetworkFailure() {
  if (failedAt !== null) return
  failedAt = Date.now(); listeners.forEach(fn => fn(failedAt))
}
function recovered() { failedAt = null; listeners.forEach(fn => fn(null)) }
export async function monitoredFetch(input, init) {
  const url = typeof input === 'string'
    ? input
    : input?.url || String(input)

  const optionalOtt =
    /\/functions\/v1\/refresh-(movie|wishlist)-ott(?:[/?#]|$)/.test(url) ||
    /\/rest\/v1\/cineclue_movie_ott(?:[/?#]|$)/.test(url)

  try {
    const response = await fetch(input, init)
    if (!optionalOtt && [502,503,504].includes(response.status)) {
      markNetworkFailure()
    }
    return response
  } catch (error) {
    if (!optionalOtt && error?.name !== 'AbortError') {
      markNetworkFailure()
    }
    throw error
  }
}
export function watchNetwork({ url, key, onChange }) {
  let disposed = false, busy = false, controller, lastProbe = 0
  listeners.add(onChange); onChange(failedAt)
  const offline = () => markNetworkFailure()
  async function probe() {
    if (disposed || busy || document.hidden) return false
    if (!navigator.onLine) { offline(); return false }
    lastProbe = Date.now(); busy = true; controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 4500)
    try {
      const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/health`, { headers: { apikey: key }, cache: 'no-store', signal: controller.signal })
      if (disposed) return false
      if (!response.ok) { markNetworkFailure(); return false }
      if (failedAt !== null) recovered()
      return true
    } catch { if (!disposed) markNetworkFailure(); return false }
    finally { clearTimeout(timeout); busy = false }
  }
  const online = () => { void probe() }
  window.addEventListener('offline', offline); window.addEventListener('online', online)
  document.addEventListener('visibilitychange', online)
  const interval = setInterval(() => { if (networkFailed() || Date.now() - lastProbe >= 10000) void probe() }, 2000)
  void probe()
  return { probe, dispose() { disposed = true; controller?.abort(); clearInterval(interval); listeners.delete(onChange); window.removeEventListener('offline', offline); window.removeEventListener('online', online); document.removeEventListener('visibilitychange', online) } }
}
