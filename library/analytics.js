import { supabase } from './supabase'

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
        const { error } = await supabase.rpc('cineclue_track_event', {
          p_id: eventId, p_event_name: event, p_session_id: session, ...extra
        }).abortSignal(AbortSignal.timeout(8000))
        if (error) throw error
      }
      if (visitor !== user || visitorDay !== day) {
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
