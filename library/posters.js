export function posterSrc(movie, size = 'w500') {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const path = movie?.custom_poster_path
  if (base && path) return `${base.replace(/\/$/, '')}/storage/v1/object/public/movie-posters/${path.split('/').map(encodeURIComponent).join('/')}`
  return tmdbPoster(movie, size)
}
export function tmdbPoster(movie, size = 'w500') {
  const path = movie?.poster_path
  return path ? `https://image.tmdb.org/t/p/${size}/${path.replace(/^\/+/, '')}` : '/no_poster.webp'
}
export function fallbackPoster(img, movie, size = 'w500') {
  const fallback = tmdbPoster(movie, size)
  if (movie?.custom_poster_path && img.src === posterSrc(movie, size) && img.src !== fallback) {
    img.src = fallback
    return true
  }
  return false
}
export async function enrichPosters(client, movies, idKey = 'id') {
  const ids = [...new Set(movies.map(m => m[idKey]).filter(Boolean))]
  if (!ids.length) return movies
  try {
    const {data,error} = await client.from('movies').select('id,custom_poster_path,country').in('id', ids)
    if (error) return movies
    const paths = new Map((data || []).map(m => [String(m.id), {custom_poster_path: m.custom_poster_path, country: m.country}]))
    return movies.map(m => paths.has(String(m[idKey])) ? {...m, ...paths.get(String(m[idKey]))} : m)
  } catch { return movies }
}
