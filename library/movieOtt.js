import { supabase } from './supabase'
import { normalizeOttProviders } from './ottProviders'

const providerIds = {
  netflix: 8,
  disneyplus: 337,
  tving: 1883,
  wavve: 356,
  watcha: 97
}

const pending = new Map()

function normalizeRows(rows) {
  return normalizeOttProviders(
    (rows || [])
      .filter(row => providerIds[row.provider])
      .map(row => ({
        ...row,
        provider_id: providerIds[row.provider]
      }))
  )
}

export async function fetchMovieOtt(movieId) {
  const id = Number(movieId)

  if (!Number.isSafeInteger(id) || id <= 0) return []

  if (pending.has(id)) return pending.get(id)

  const job = (async () => {
    try {
      const { data, error } = await supabase.functions.invoke(
        'refresh-movie-ott',
        { body: { movie_ids: [id] } }
      )

      if (error) throw error

      const movie = data?.movies?.find(
        row => row.movie_id === id
      )

      if (!movie) throw new Error('OTT_RESULT_MISSING')

      return normalizeRows(movie.providers)
    } catch {
      // 서버 조회 실패 시 기존 DB 정보 사용
      try {
        const { data, error } = await supabase
          .from('cineclue_movie_ott')
          .select(`
            movie_id,
            provider,
            provider_content_id,
            source_url,
            logo_path,
            availability_checked_at
          `)
          .eq('movie_id', id)
          .eq('availability_status', 'available')
          .in('provider', Object.keys(providerIds))

        if (error) return []

        return normalizeRows(data)
      } catch {
        return []
      }
    }
  })()

  pending.set(id, job)

  try {
    return await job
  } finally {
    if (pending.get(id) === job) pending.delete(id)
  }
}
