// Shared iris overlay survives client-side route changes.
let overlay = null, fallback = null, phase = ''
const revealListeners = new Set()
export function afterIrisReveal(callback) {
  if (!overlay) { callback(); return () => {} }
  revealListeners.add(callback)
  return () => revealListeners.delete(callback)
}
export function irisNavigate(router, path) {
  irisSwitch(() => router.push(path))
}
export function irisSwitch(changeScreen) {
  if (overlay) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { changeScreen(); return }
  overlay = document.createElement('div')
  Object.assign(overlay.style, {position:'fixed', inset:'0', zIndex:'2147483647', pointerEvents:'auto', background:'radial-gradient(circle at center, transparent 0px, transparent 150vmax, #000 150vmax)', touchAction:'none'})
  document.body.appendChild(overlay)
  phase = 'closing'
  animate(150, 0, () => {
    phase = 'waiting'
    changeScreen()
    fallback = setTimeout(irisReveal, 3500)
  })
}
function animate(from, to, done) {
  const node = overlay, start = performance.now()
  function frame(now) {
    if (overlay !== node) return
    const t = Math.min(1, (now-start)/2200), r = from+(to-from)*(t*t*(3-2*t))
    node.style.background = `radial-gradient(circle at center, transparent ${r}vmax, #000 ${r}vmax)`
    if (t < 1) requestAnimationFrame(frame); else done()
  }
  requestAnimationFrame(frame)
}
export function irisReveal() {
  if (!overlay || phase !== 'waiting') return
  clearTimeout(fallback); phase = 'opening'
  setTimeout(() => animate(0, 150, () => {
    overlay?.remove(); overlay = null; phase = ''
    const listeners = [...revealListeners]; revealListeners.clear()
    listeners.forEach(callback => callback())
  }), 100)
}
