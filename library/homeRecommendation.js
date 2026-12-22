const genres = [
  'action',
  'sf_fantasy',
  'horror',
  'thriller',
  'comedy',
  'drama_romance',
  'all'
]

export async function fetchHomeRecommendation(client, userId) {
  const { data: recommendation, error } = await client
    .from('home_movie_recommendations')
    .select('id,movie_id,comment')
    .eq('is_active', true)
    .maybeSingle()

  if (error) throw error
  if (!recommendation) return null

  const { data: read, error: readError } = await client
    .from('home_movie_recommendation_reads')
    .select('recommendation_id')
    .eq('user_id', userId)
    .eq('recommendation_id', recommendation.id)
    .maybeSingle()

  if (readError) throw readError
  if (read) return null

  const [movieResult, ottResult, worldcupResult, trialResult] = await Promise.all([
    client.from('movies')
      .select('id,title,title_en,year,genre,final_genre,runtime,poster_path,custom_poster_path,tmdb_id,tmdb_media_type,kr_certification,vote_count,vote_average')
      .eq('id', recommendation.movie_id)
      .single(),

    client.from('cineclue_movie_ott')
      .select('provider,provider_content_id,availability_status,source_url,logo_path,availability_checked_at')
      .eq('movie_id', recommendation.movie_id),

    client.from('worldcup_candidates')
      .select('genre_key,period_key,is_manual')
      .eq('movie_id', recommendation.movie_id)
      .eq('is_active', true),

    client.from('home_movie_recommendation_trials')
      .select('recommendation_id')
      .eq('user_id', userId)
      .eq('recommendation_id', recommendation.id)
      .maybeSingle()
  ])

  if (movieResult.error) throw movieResult.error

  const movie = movieResult.data

  const worldcup = (worldcupResult.data || [])
    .filter(row =>
      genres.includes(row.genre_key) &&
      ['1970-1999', '2000+'].includes(row.period_key) &&
      movie.poster_path?.trim() &&
      (row.is_manual ||
        (Number(movie.vote_count) >= 100 &&
         Number(movie.vote_average) >= 5))
    )
    .sort((a, b) =>
      genres.indexOf(a.genre_key) - genres.indexOf(b.genre_key)
    )[0] || null

  return {
    ...recommendation,
    movie,
    ott: ottResult.data || [],
    trialUsed: !!trialResult.data,
    trialCheckFailed: !!trialResult.error,
    worldcup
  }
}

export async function markRecommendationRead(
  client, userId, recommendationId
) {
  const { error } = await client
    .from('home_movie_recommendation_reads')
    .insert({
      user_id: userId,
      recommendation_id: recommendationId
    })

  if (error && error.code !== '23505') throw error
}
