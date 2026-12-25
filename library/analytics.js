import { supabase } from './supabase'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

let metadataPromise
async function metadata() {
  const platform = Capacitor.getPlatform()
  if (!Capacitor.isNativePlatform()) return {p_platform: 'web'}
  if (!metadataPromise) metadataPromise = App.getInfo().then(info => ({p_platform: platform, p_app_version: info.version, p_build_number: info.build})).catch(() => { metadataPromise = null; return {p_platform: platform} })
  return metadataPromise
}

let queue = Promise.resolve()
let sessionId, visitor, visitorDay
export function analyticsId() { return globalThis.crypto.randomUUID() }
// Best effort only: never await telemetry in gameplay.
export function trackEvent(name, fields = {}) {
  try {
    sessionId ||= analyticsId()
    const id = analyticsId()
    const session = sessionId
    queue = queue.then(async () => {
      const { data } = await supabase.auth.getSession()
      const user = data?.session?.user?.id
      if (!user || (fields.userId && fields.userId !== user)) return
      const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' })
      const send = async (event, eventId, extra = {}) => {
        const meta = await metadata()
        const { data: accepted, error } = await supabase.rpc('cineclue_track_event_v2', {
          p_id: eventId, p_event_name: event, p_session_id: session, ...extra, ...meta
        }).abortSignal(AbortSignal.timeout(8000))
        if (error) throw error
        if (accepted !== true) throw new Error('Telemetry rejected')
      }
      if (fields.forceVisit || visitor !== user || visitorDay !== day) {
        await send('app_visit', analyticsId())
        visitor = user; visitorDay = day
      }
      if (name !== 'app_visit') await send(name, id, {
        p_round_id: fields.roundId ?? null, p_question_id: fields.questionId ?? null,
        p_game_mode: fields.mode ?? null, p_movie_id: fields.movieId ?? null,
        p_is_correct: fields.correct ?? null, p_source: fields.source ?? null
      })
    }).catch(() => {})
  } catch { /* telemetry must not interrupt the game */ }
}
