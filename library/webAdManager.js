import { Capacitor } from '@capacitor/core'

const mode = process.env.NEXT_PUBLIC_WEB_AD_MODE || 'off'
export const webAdsEnabled = mode === 'test' || mode === 'live'
const publisher = 'ca-pub-9833499589161859'
let ready = false
let initialized = false
let busy = false
let pushConfig

export function initWebAds(soundOn = true) {
  if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return
  if (!initialized) {
    initialized = true
    window.adsbygoogle = window.adsbygoogle || []
    pushConfig = options => window.adsbygoogle.push(options)
    const script = document.createElement('script')
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisher}`
    script.setAttribute('data-ad-client', publisher)
    if (mode === 'test') script.setAttribute('data-adbreak-test', 'on')
    script.onerror = () => { ready = false }
    if (webAdsEnabled) pushConfig({ preloadAdBreaks: 'on', sound: soundOn ? 'on' : 'off', onReady: () => { ready = true } })
    document.head.appendChild(script)
  } else if (webAdsEnabled) {
    pushConfig({ sound: soundOn ? 'on' : 'off' })
  }
}

export function requestWebReward(name, rewardText, onBeforeAd) {
  if (!webAdsEnabled || !ready || busy || Capacitor.isNativePlatform()) return Promise.resolve('unavailable')
  busy = true
  return new Promise(resolve => {
    let done = false, viewed = false, started = false, offered = false, timer
    const finish = result => {
      if (done) return
      done = true
      clearTimeout(timer)
      busy = false
      resolve(result)
    }
    const watchdog = ms => { clearTimeout(timer); timer = setTimeout(() => finish('unavailable'), ms) }
    watchdog(15000)
    try {
      pushConfig({
        type: 'reward', name,
                beforeReward: showAdFn => {

          if (done || started) return

          offered = true

          started = true

          watchdog(20000)

          try {

            showAdFn()

          } catch {

            finish('unavailable')

          }

        },
        beforeAd: () => { if (!done) { watchdog(180000); onBeforeAd?.() } },
        adViewed: () => { if (!done) viewed = true },
        adDismissed: () => { viewed = false },
        afterAd: () => finish(viewed ? 'rewarded' : 'cancelled'),
        adBreakDone: info => {
          if (done) return
          console.info('[Web Ads]', name, info?.breakStatus)
          finish(viewed ? 'rewarded' : (offered ? 'cancelled' : 'unavailable'))
        }
      })
    } catch { finish('unavailable') }
  })
}
