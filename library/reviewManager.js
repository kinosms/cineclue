import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { InAppReview } from '@capacitor-community/in-app-review'

const COUNT_KEY = 'cineclue_review_completed_rounds'
const LAST_KEY = 'cineclue_review_last_request'
const MIN_ROUNDS = 5
const INTERVAL = 90 * 24 * 60 * 60 * 1000
let requesting = false

export function isReviewPlatform() {
  return Capacitor.isNativePlatform() && ['android', 'ios'].includes(Capacitor.getPlatform())
}

export function recordCompletedRound() {
  if (!isReviewPlatform()) return
  try {
    const count = Number(localStorage.getItem(COUNT_KEY)) || 0
    localStorage.setItem(COUNT_KEY, String(count + 1))
  } catch (error) { console.warn('[Review] count unavailable', error) }
}

export async function requestReviewIfEligible() {
  if (!isReviewPlatform() || requesting) return
  try {
    const count = Number(localStorage.getItem(COUNT_KEY)) || 0
    const last = Number(localStorage.getItem(LAST_KEY)) || 0
    if (count < MIN_ROUNDS || (last && Date.now() - last < INTERVAL)) return
    requesting = true
    // The native API does not report whether the dialog was actually shown.
    localStorage.setItem(LAST_KEY, String(Date.now()))
    await InAppReview.requestReview()
  } catch (error) { console.warn('[Review] request failed', error) }
  finally { requesting = false }
}

export async function openStoreReview() {
  if (!isReviewPlatform()) return
  const url = Capacitor.getPlatform() === 'ios'
    ? 'https://apps.apple.com/app/id6843188705?action=write-review'
    : 'https://play.google.com/store/apps/details?id=com.cineclue.app'
  try { await Browser.open({ url }) }
  catch (error) {
    console.warn('[Review] store open failed', error)
    window.alert('스토어를 열 수 없습니다. 다시 시도해 주세요.')
  }
}
