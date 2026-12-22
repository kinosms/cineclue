import { supabase } from './supabase'
import {
  networkFailed,
  markNetworkFailure
} from './networkManager'

async function withWishlistTimeout(request) {
  const controller = new AbortController()
  let timer

  try {
    return await Promise.race([
      Promise.resolve().then(() => request(controller.signal)),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort()
          markNetworkFailure()
          reject(new Error('네트워크 연결을 확인해 주세요.'))
        }, 5000)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

function validateMovieId(movieId) {
  const id = Number(movieId)

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('유효하지 않은 작품입니다.')
  }

  return id
}

async function getUserId() {
  const { data, error } = await withWishlistTimeout(
    () => supabase.auth.getSession()
  )

  if (error) throw error

  const userId = data?.session?.user?.id

  if (!userId) {
    throw new Error('계정 정보를 확인할 수 없습니다.')
  }

  const owner = localStorage.getItem('cineclue_auth_owner')

  if (owner && owner !== userId) {
    throw new Error('계정 연결을 확인해 주세요.')
  }

  return userId
}

async function checkWriteAccess() {
  if (networkFailed()) {
    throw new Error('네트워크 연결을 확인해 주세요.')
  }

  const userId = await getUserId()

  const { data, error } = await withWishlistTimeout(signal =>
    supabase.rpc('cineclue_check_session').abortSignal(signal)
  )

  if (error) throw error

  if (data !== true) {
    throw new Error('현재 기기에서 찜하기를 변경할 수 없습니다.')
  }

  return userId
}

export async function getWishlistCount(movieId) {
  const id = validateMovieId(movieId)

  const { data, error } = await withWishlistTimeout(signal =>
    supabase
      .from('cineclue_wishlist_stats')
      .select('wishlist_count')
      .eq('movie_id', id)
      .abortSignal(signal)
      .maybeSingle()
  )

  if (error) throw error

  return Number(data?.wishlist_count ?? 0)
}

export async function getWishlistStatus(movieId, expectedUserId = null) {
  const id = validateMovieId(movieId)
  const userId = await getUserId()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const result = await withWishlistTimeout(signal =>
    supabase
      .from('cineclue_wishlist')
      .select('movie_id')
      .eq('user_id', userId)
      .eq('movie_id', id)
      .abortSignal(signal)
      .maybeSingle()
  )

  if (result.error) throw result.error

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  return {
    wished: !!result.data,
    userId
  }
}

export async function addWishlist(movieId, expectedUserId = null) {
  const id = validateMovieId(movieId)
  const userId = await checkWriteAccess()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const { error } = await withWishlistTimeout(signal =>
    supabase
      .from('cineclue_wishlist')
      .insert({
        user_id: userId,
        movie_id: id
      })
      .abortSignal(signal)
  )

  if (error && error.code !== '23505') {
    throw error
  }

  const status = await getWishlistStatus(id, userId)

  if (!status.wished) {
    throw new Error('찜하기를 등록하지 못했습니다.')
  }

  // 찜하기 성공 후 해당 영화의 OTT 정보를 우선 갱신한다.
  // 저장 완료 및 게임 진행을 지연시키지 않는다.
  if (status.wished) {
    void getWishlistOtt([id], userId).catch(error => {
      console.warn('Wishlist priority OTT refresh failed', error)
    })
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cineclue:wishlist-changed', {
      detail: {
        userId,
        movieId: id,
        wished: status.wished
      }
    }))
  }

  return status
}

export async function removeWishlist(movieId, expectedUserId = null) {
  const id = validateMovieId(movieId)
  const userId = await checkWriteAccess()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const { error } = await withWishlistTimeout(signal =>
    supabase
      .from('cineclue_wishlist')
      .delete()
      .eq('user_id', userId)
      .eq('movie_id', id)
      .abortSignal(signal)
  )

  if (error) throw error

  const status = await getWishlistStatus(id, userId)

  if (status.wished) {
    throw new Error('찜하기를 해제하지 못했습니다.')
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cineclue:wishlist-changed', {
      detail: {
        userId,
        movieId: id,
        wished: status.wished
      }
    }))
  }

  return status
}

export async function getWishlistMovies({
  offset = 0,
  limit = 30,
  expectedUserId = null
} = {}) {
  const userId = await getUserId()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const { data, error, count } = await withWishlistTimeout(signal =>
    supabase
    .from('cineclue_wishlist')
    .select(`
      movie_id,
      created_at,
      movies (
        id,
        title,
        title_en,
        year,
        final_genre,
        poster_path,
        custom_poster_path,
        backdrop_path,
        runtime,
        overview,
        director,
        cast,
        tmdb_credits,
        vote_average,
        tmdb_id,
        tmdb_media_type
      )
    `, { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('movie_id', { ascending: false })
    .range(offset, offset + limit - 1)
    .abortSignal(signal)
  )

  if (error) throw error

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  return {
    rows: data ?? [],
    total: count ?? 0
  }
}

export async function getWishlistOtt(
  movieIds,
  expectedUserId = null
) {
  if (!movieIds.length) return []

  const userId = await getUserId()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const { data, error } = await supabase.functions.invoke(
    'refresh-wishlist-ott',
    {
      body: {
        movie_ids: movieIds
      }
    }
  )

  if (error) throw error

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  if (!Array.isArray(data?.movies)) {
    throw new Error('OTT 정보를 확인할 수 없습니다.')
  }

  return data.movies
}

export async function prepareWishlistPage({
  offset = 0,
  limit = 30
} = {}) {
  const userId = await getUserId()
  const result = await getWishlistMovies({ offset, limit, expectedUserId: userId })
  return refreshWishlistRows(result, userId)
}

export async function refreshWishlistRows(
  result,
  expectedUserId = null
) {
  const userId = await getUserId()

  if (expectedUserId && expectedUserId !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const ids = result.rows.map(row => row.movie_id)

  if (ids.length > 30) {
    throw new Error('OTT 조회는 최대 30편까지 가능합니다.')
  }

  if (!ids.length) return result

  let ott = []
  let timer

  try {
    ott = await Promise.race([
      getWishlistOtt(ids, userId),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('OTT_REQUEST_TIMEOUT')),
          15000
        )
      })
    ])
  } catch (err) {
    console.warn('Wishlist OTT refresh failed', err)

    const { data, error } = await withWishlistTimeout(signal =>
      supabase
        .from('cineclue_movie_ott')
        .select(`
          movie_id,
          provider,
          provider_content_id,
          logo_path,
          availability_checked_at
        `)
        .in('movie_id', ids)
        .eq('availability_status', 'available')
        .in('provider', [
          'netflix', 'disneyplus', 'tving', 'wavve', 'watcha'
        ])
        .abortSignal(signal)
    ).catch(() => ({ data: [], error: true }))

    ott = ids.map(id => ({
      movie_id: id,
      status: 'failed',
      providers: error
        ? []
        : (data ?? []).filter(row => row.movie_id === id)
    }))
  } finally {
    clearTimeout(timer)
  }

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const byMovie = new Map(
    ott.map(item => [item.movie_id, item])
  )

  return {
    total: result.total,
    rows: result.rows.map(row => ({
      ...row,
      ott: byMovie.get(row.movie_id)?.providers ?? [],
      ottStatus: byMovie.get(row.movie_id)?.status ?? 'unknown'
    }))
  }
}

export async function prepareWishlistList({ refresh = true } = {}) {
  const userId = await getUserId()

  const result = await getWishlistMovies({
    offset: 0,
    limit: 60,
    expectedUserId: userId
  })

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const ids = result.rows.map(row => row.movie_id)

  if (!ids.length) {
    return {
      rows: [],
      total: 0,
      userId
    }
  }

  const { data, error } = await withWishlistTimeout(signal =>
    supabase
      .from('cineclue_movie_ott')
      .select(`
        movie_id,
        provider,
        provider_content_id,
        logo_path,
        availability_checked_at
      `)
      .in('movie_id', ids)
      .eq('availability_status', 'available')
        .in('provider', [
          'netflix', 'disneyplus', 'tving', 'wavve', 'watcha'
        ])
      .abortSignal(signal)
  )

  if (error) throw error

  const cachedRows = result.rows.map(row => ({
    ...row,
    ott: (data ?? []).filter(
      item => item.movie_id === row.movie_id
    ),
    ottStatus: 'waiting'
  }))

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  if (!refresh) {
    return {
      total: result.total,
      userId,
      rows: cachedRows
    }
  }

  const first = await refreshWishlistRows({
    rows: cachedRows.slice(0, 30),
    total: result.total
  }, userId)

  if (await getUserId() !== userId) {
    throw new Error('계정이 변경되었습니다.')
  }

  return {
    total: result.total,
    userId,
    rows: [
      ...first.rows,
      ...cachedRows.slice(30)
    ]
  }
}


// 외부 API 호출 없이 수집 완료된 OTT 정보만 조회
export async function readWishlistOttCache(
  movieIds,
  expectedUserId,
  signal
) {
  const userId = await getUserId()

  if (!expectedUserId || userId !== expectedUserId) {
    throw new Error('계정이 변경되었습니다.')
  }

  const ids = [...new Set(movieIds)]

  if (!ids.length || signal?.aborted) return []

  if (ids.length > 60) {
    throw new Error('OTT 조회는 최대 60편까지 가능합니다.')
  }

  let query = supabase
    .from('cineclue_movie_ott')
    .select(`
      movie_id,
      provider,
      provider_content_id,
      source_url,
      logo_path,
      availability_checked_at
    `)
    .in('movie_id', ids)
    .eq('availability_status', 'available')
    .in('provider', [
      'netflix', 'disneyplus', 'tving', 'wavve', 'watcha'
    ])

  if (signal) query = query.abortSignal(signal)

  const { data, error } = await query

  if (error) throw error

  if (await getUserId() !== userId || signal?.aborted) {
    throw new Error('조회가 취소되었습니다.')
  }

  return data ?? []
}
