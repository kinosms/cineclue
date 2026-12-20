// Collection.js
'use client'

import { useEffect, useRef, useState } from 'react'
import { playSound } from '../library/audioManager'

export default function Collection(props) {

  const {

    authUser,
    onClose,
    onLoadFailure,
    networkBlocked = false,
    collectionOwnerName,

    supabase,

    setScreen,

    selChar,

    collectionReturnScreen,

    trailerKey,

    setTrailerKey,

    movieCard,

    setMovieCard,

    showMovieCard,

    setShowMovieCard,

    movieCardFlipped,

    setMovieCardFlipped, 
    collectionTargetUserId, 
    fetchWatchProviders,
    setWatchProviders

  } = props

  const cardRequestRef = useRef(0)
  useEffect(() => () => { cardRequestRef.current++ }, [])
  async function openCollectionCard(poster) {
    const movie = poster.movie_data
    if (!movie) return
    const request = ++cardRequestRef.current
    setWatchProviders([])
    setMovieCard({ ...movie, id: poster.movie_id, cardPreviewSize: collectionLayout === 'stack' ? 'w342' : 'w185' })
    setMovieCardFlipped(false)
    setShowMovieCard(true)
    const providers = await fetchWatchProviders(movie.tmdb_id || movie.tmdbId, movie.tmdb_media_type || movie.media_type || 'movie')
    if (request === cardRequestRef.current) setWatchProviders(providers)
  }
  const scrollRef = useRef(null)
  const [loadError, setLoadError] = useState(false)
  const [ready, setReady] = useState(false)
  const [filterLoading, setFilterLoading] = useState(false)
  const [posters, setPosters] = useState([])
  const [collectionLayout, setCollectionLayout] = useState(() => {
    try { return localStorage.getItem('cineclue.collection.layout') === 'grid' ? 'grid' : 'stack' }
    catch { return 'stack' }
  })
  const [sortType, setSortType] = useState(() => {
    try {
      const saved = localStorage.getItem('cineclue.collection.sort')
      return saved === 'name' || saved === 'release' ? saved : 'recent'
    }
    catch { return 'recent' }
  })
  useEffect(() => {
    try { localStorage.setItem('cineclue.collection.layout', collectionLayout) } catch {}
  }, [collectionLayout])
  useEffect(() => {
    try { localStorage.setItem('cineclue.collection.sort', sortType) } catch {}
  }, [sortType])
  const [genreFilter, setGenreFilter] = useState('all')
  const [available, setAvailable] = useState(0)
  const [progress, setProgress] = useState(0)

  const GENRES = [
  { key: 'all', label: '전체' },
  { key: '드라마', label: '드라마' },
  { key: '액션', label: '액션' },
  { key: '코미디', label: '코미디' },
  { key: '로맨스', label: '로맨스' },
  { key: '공포', label: '공포' },
  { key: 'SF', label: 'SF' },
  { key: '판타지', label: '판타지' },
  { key: '애니', label: '애니' },
  { key: '스릴러', label: '스릴러' }
]
  

  const PAGE = 30
  const [total, setTotal] = useState(0)
  const [moreLoading, setMoreLoading] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const [viewport, setViewport] = useState({ pos: 0, width: 360, height: 600 })
  const requestRef = useRef(null)
  const offsetRef = useRef(0)
  const totalRef = useRef(0)
  const busyRef = useRef(false)
  const layoutRef = useRef(collectionLayout)
  layoutRef.current = collectionLayout
  const targetUserId = collectionTargetUserId || authUser?.id

  async function preloadImages(rows, signal) {
    const size = layoutRef.current === 'stack' ? 'w342' : 'w185'
    const urls = rows.slice(0, 10).map(p => p.movie_data?.poster_path
      ? `https://image.tmdb.org/t/p/${size}${p.movie_data.poster_path}` : '/no_poster.webp')
    const deadline = Date.now() + 2000
    let cursor = 0
    await Promise.all(Array.from({ length: Math.min(5, urls.length) }, async () => {
      while (!signal.aborted && cursor < urls.length && Date.now() < deadline) {
        const src = urls[cursor++]
        await new Promise(resolve => {
          const img = new Image()
          const done = () => {
            clearTimeout(timer)
            signal.removeEventListener('abort', done)
            img.onload = img.onerror = null
            resolve()
          }
          const timer = setTimeout(done, Math.max(0, deadline - Date.now()))
          signal.addEventListener('abort', done, { once: true })
          img.onload = img.onerror = done
          img.src = src
        })
      }
    }))
  }

  async function loadPage(controller, first = false) {
    if (busyRef.current || controller.signal.aborted) return
    if (!first && offsetRef.current >= totalRef.current) return
    busyRef.current = true
    if (first) setFilterLoading(true)
    setMoreLoading(!first)
    setMoreError(false)
    const signal = controller.signal
    let timeout
    const deadline = new Promise((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort()
        reject(new Error('Collection timeout'))
      }, 5000)
    })
    try {
      if (!targetUserId) { setReady(true); return }
      const { data, error } = await Promise.race([
        supabase.rpc('cineclue_collection_page_v2', {
          target_id: String(targetUserId),
          sort_mode: sortType,
          page_offset: offsetRef.current,
          page_size: PAGE,
          genre_filter: genreFilter
        }).abortSignal(signal),
        deadline
      ])
      clearTimeout(timeout)
      if (error) throw error
      if (requestRef.current !== controller) return
      if (signal.aborted) throw new Error('Collection timeout')
      const rows = data?.rows || []
      if (first) await preloadImages(rows, signal)
      if (requestRef.current !== controller) return
      if (signal.aborted) throw new Error('Collection timeout')
      offsetRef.current += rows.length
      totalRef.current = Number(data?.total || 0)
      if (!rows.length) totalRef.current = offsetRef.current
      setTotal(Number(data?.total || 0))
      setAvailable(Number(data?.available || 0))
      setProgress(Number(data?.progress || 0))
      setPosters(prev => first ? rows : [...prev, ...rows.filter(r => !prev.some(p => p.movie_id === r.movie_id))])
      setLoadError(false)
      setReady(true)
    } catch (error) {
      if (requestRef.current !== controller) return
      console.error('collection page', error)
      if (first) {
        setLoadError(true); setReady(true)
      }
      else setMoreError(true)
    } finally {
      clearTimeout(timeout)
      if (requestRef.current === controller) {
        busyRef.current = false
        setMoreLoading(false)
        if (first) setFilterLoading(false)
        if (signal.aborted) requestRef.current = new AbortController()
      }
    }
  }

  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    requestRef.current = controller
    busyRef.current = false
    offsetRef.current = totalRef.current = 0
    setFilterLoading(true)
    setPosters([]); setLoadError(false)
    setViewport(v => ({ ...v, pos: 0 }))
    loadPage(controller, true)
    return () => { requestRef.current?.abort(); requestRef.current = null }
  }, [supabase, authUser?.id, targetUserId, sortType, genreFilter, retry])

  function updateViewport() {
    const el = scrollRef.current
    if (!el) return
    const stack = collectionLayout === 'stack'
    setViewport({ pos: stack ? el.scrollLeft : el.scrollTop, width: el.clientWidth, height: el.clientHeight })
    const remaining = stack ? el.scrollWidth - el.scrollLeft - el.clientWidth : el.scrollHeight - el.scrollTop - el.clientHeight
    if (remaining < 650 && !moreError && requestRef.current) loadPage(requestRef.current)
  }

  useEffect(() => {
    const el = scrollRef.current
    if (!ready || filterLoading || !el) return
    updateViewport()
    const observer = new ResizeObserver(updateViewport)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ready, filterLoading, collectionLayout, posters.length, moreError])

  useEffect(() => {
    if (!networkBlocked && requestRef.current && (loadError || moreError)) {
      void loadPage(requestRef.current, loadError)
    }
  }, [networkBlocked])

  function retryMore() {
    if (requestRef.current) loadPage(requestRef.current)
  }

  if (!ready) {

    return (

      <div className={onClose ? undefined : "collection-loading-safe"}

        style={{

          width: '100%',

          height: '100dvh',

          background: '#111',

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'center',

          color: 'rgba(255,255,255,0.5)',

          fontSize: 14,

          letterSpacing: '0.08em'

        }}

      >

        LOADING COLLECTION...

      </div>

    )

  }

  const sortedPosters = posters
  const stack = collectionLayout === 'stack'
  const rowHeight = Math.max(1, (viewport.width - 34) / 3 * 1.5 + 3)
  const start = stack ? Math.max(0, Math.floor(viewport.pos / 130) - 5)
    : Math.max(0, Math.floor((viewport.pos - 6) / rowHeight) - 3) * 3
  const end = Math.min(posters.length, stack
    ? Math.ceil((viewport.pos + viewport.width) / 130) + 6
    : (Math.ceil((viewport.pos + viewport.height) / rowHeight) + 4) * 3)
  const visiblePosters = posters.slice(start, end)

  return (
    <div className={onClose ? "shared-collection-safe" : "collection-safe-background"}

      style={{

        width: '100%',

        height: '100dvh',

        backgroundColor: '#211913',

        backgroundImage: "url('/skins/collection/background.webp')",

        backgroundSize: '125% 125%',

        backgroundPosition: 'center',

        backgroundRepeat: 'no-repeat',

        animation: 'collectionBgFlow 14s ease-in-out infinite',

        overflow: 'hidden',

        position: 'relative',

        color: '#fff',

        display: 'flex',

        flexDirection: 'column',

              }}

            >

        <style>{`

        html.native-ios .shared-collection-safe {
          box-sizing: border-box;
          padding-top: env(safe-area-inset-top, 0px);
        }

        html.native-ios .shared-collection-safe .collection-close {
          top: calc(24px + env(safe-area-inset-top, 0px)) !important;
        }

        @keyframes collectionBgFlow {

          0%, 100% {

            background-position: 0% 0%;

          }

          50% {

            background-position: 100% 100%;

          }

        }

      `}</style>

     

      {/* TOP */}

      <div

        style={{

          padding: 'calc(28px + var(--android-top, 0px)) 28px 0',

          flexShrink: 0,

          zIndex: 10

        }}

      >
        {/* CLOSE */}

        <div className="collection-close"

          onClick={() => {

            if (onClose) onClose()
            else setScreen(collectionReturnScreen)

          }}

          style={{

            position: 'absolute',

            top: 24,

            right: 24,

            width: 42,

            height: 42,

            borderRadius: '50%',

            background: 'rgba(255,255,255,0.08)',

            border: '1px solid rgba(255,255,255,0.12)',

            backdropFilter: 'blur(10px)',

            display: 'flex',

            alignItems: 'center',

            justifyContent: 'center',

            cursor: 'pointer',

            zIndex: 20

          }}

        >

          <span style={{

            fontSize: 20,

            color: '#fff',

            fontWeight: 700,

            lineHeight: 1

          }}>

            ×

          </span>

        </div>

        <div

          style={{

            fontSize: 12,

            letterSpacing: '0.24em',

            color: '#E5CBA6',

            marginBottom: 10,

            fontWeight: 700

          }}

        >

          {collectionOwnerName ? `${collectionOwnerName} COLLECTION` : 'MY COLLECTION'}

        </div>

        <div

          style={{

            fontSize: 28,

            fontWeight: 900,

            lineHeight: 1.05,

            marginBottom: 4,

            color: '#FFF5E8',

            textShadow: '0 2px 4px rgba(0,0,0,0.6)'

          }}

        >

          Collected Posters

        </div>

        {/* 포스터 수집 현황 */}
        <div style={{
          marginTop: 10,
          marginBottom: 16
        }}>

          <div style={{
            fontSize: 12,
            color: 'rgba(255,255,255,0.65)',
            marginBottom: 6
          }}>
            {genreFilter === 'all'
              ? '전체 수집 현황'
              : `${genreFilter} 수집 현황`}
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between'
          }}>

            <div>
              <span style={{
                fontSize: 24,
                fontWeight: 900,
                color: '#D4B477'
              }}>
                {total.toLocaleString()}
              </span>

              <span style={{
                marginLeft: 5,
                fontSize: 12,
                color: 'rgba(255,255,255,0.55)'
              }}>
                / {available.toLocaleString()}편
              </span>
            </div>

            <span style={{
              fontSize: 18,
              fontWeight: 800,
              color: '#D4B477'
            }}>
              {progress.toFixed(1)}%
            </span>

          </div>

          {/* 프로그레스 바 */}
          <div style={{
            height: 4,
            marginTop: 6,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.12)',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
              height: '100%',
              borderRadius: 999,
              background: 'linear-gradient(90deg, #A9874B, #E5CBA6)',
              transition: 'width 0.4s ease'
            }} />
          </div>

        </div>

        {/* 장르 필터 */}
        <div style={{
          display: 'flex',
          gap: 5,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 3,
          marginBottom: 0
        }}>
          {GENRES.map(g => (
            <button
              key={g.key}
              aria-pressed={genreFilter === g.key}
              onClick={() => {
                if (genreFilter === g.key) return
                playSound('click')
                setFilterLoading(true)
                setGenreFilter(g.key)
              }}
              style={{
                flexShrink: 0,
                padding: '4px 11px',
                borderRadius: 999,
                border: genreFilter === g.key
                  ? '1px solid #D4B477'
                  : '1px solid rgba(255,255,255,0.2)',
                background: genreFilter === g.key
                  ? '#D4B477'
                  : 'rgba(255,255,255,0.06)',
                color: genreFilter === g.key
                  ? '#211913'
                  : 'rgba(255,255,255,0.8)',
                fontSize: 11,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div style={{

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'flex-end'

        }}>

          

          {/* RIGHT CONTROLS */}
          <div

            style={{

              display: 'flex',

              alignItems: 'center',

              gap: 10

            }}

          >

            {/* SORT */}
            <button
              onClick={() => {
                playSound('arrange')
                setFilterLoading(true)
                setSortType(v =>
                    v === 'recent' ? 'name' : v === 'name' ? 'release' : 'recent'
                  )
              }}
              style={{
                appearance: 'none',
                WebkitAppearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'rgba(255,255,255,0.85)',
                fontSize: '0.82rem',
                fontWeight: 500,
                letterSpacing: '-0.01em',
                cursor: 'pointer',
                padding: 0
              }}
            >

              {sortType === 'recent' ? '등록순' : sortType === 'name' ? '이름순' : '개봉순'}

            </button>

            {/* LAYOUT */}
            <button

              onClick={() => {

                playSound('click')

                setCollectionLayout(v =>

                  v === 'stack'

                    ? 'grid'

                    : 'stack'

                )

              }}

              style={{

                appearance: 'none',

                WebkitAppearance: 'none',

                width: 28,

                height: 28,

                border: 'none',

                background: 'transparent',

                padding: 0,

                color: 'rgba(255,255,255,0.85)',

                display: 'flex',

                alignItems: 'center',

                justifyContent: 'center',

                fontSize: '0.95rem',

                cursor: 'pointer'

              }}

            >

              {collectionLayout === 'stack'

                ? '☷'

                : '⧉'}

            </button>

          </div>

        </div>

        {sortType === 'release' && (
          <div style={{
            fontSize: 10,
            color: 'rgba(255,255,255,0.55)',
            textAlign: 'right',
            lineHeight: 1.5,
            marginBottom: 4
          }}>
            ※ TMDB 개봉일 기준으로 정렬되며, 실제 개봉일과 차이가 있을 수 있습니다.
          </div>
        )}

      </div>

      {/* GLOW */}

      <div

        style={{

          position: 'absolute',

          top: 120,

          left: '50%',

          transform: 'translateX(-50%)',

          width: 500,

          height: 500,

          borderRadius: '50%',

          background: 'rgba(255,180,90,0.12)',

          filter: 'blur(120px)',

          pointerEvents: 'none'

        }}

      />



      {/* SCROLL AREA */}
      {filterLoading ? (
        <div style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'rgba(255,255,255,0.62)',
          fontSize: 14,
          position: 'relative',
          zIndex: 5
        }}>
          Loading...
        </div>
      ) : sortedPosters.length === 0 ? (

  <div

    style={{

      flex:1,

      display:'flex',

      flexDirection:'column',

      alignItems:'center',

      justifyContent:'flex-start',

      paddingTop:'22vh',

      textAlign:'center',

      color:'rgba(255,255,255,0.62)',

      position:'relative',

      zIndex:5

    }}

  >

    <div

      style={{

        fontSize:'1.08rem',

        fontWeight:600,

        marginBottom:14,

        letterSpacing:'-0.02em'

      }}

    >

      {loadError ? '컬렉션을 열람할 수 없습니다' : '아직 수집된 포스터가 없습니다'}

    </div>

    <div

      style={{

        fontSize:'0.92rem',

        lineHeight:1.75,

        color:'rgba(255,255,255,0.38)'

      }}

    >

      {loadError ? <button onClick={() => setRetry(v => v + 1)}>다시 시도</button> : <>퀴즈를 맞추면 영화 포스터를 모을 수 있어요.</>}

    </div>

  </div>

) : collectionLayout === 'stack' ? (

        /* STACK VIEW */

        <div

          ref={scrollRef}
          onScroll={updateViewport}
          key="stack"

          style={{

            flex: 1,

            display: 'flex',

            alignItems: 'flex-start',

            paddingTop: 30,

            overflowX: 'auto',

            overflowY: 'hidden',

            gap: 0,

            scrollBehavior: 'smooth',

            msOverflowStyle: 'none',

            scrollbarWidth: 'none'

          }}

          className="hide-scroll"

        >

          {start > 0 && <div style={{flexShrink:0,width: start * 130 + 125}} />}
          {visiblePosters.map((poster, localIndex) => {
            const index = start + localIndex

            const rotate =

              index % 2 === 0

                ? -4

                : 4

            return (

              <div
                key={poster.movie_id}

                onClick={() => openCollectionCard(poster)}

                style={{

                  width: 255,

                  height: 382,

                  borderRadius: 22,

                  flexShrink: 0,

                  background: `

              linear-gradient(

                145deg,

                #2f2f2f,

                #191919

              )

            `,

                  marginLeft: index === 0 ? 0 : -125,

                  transform: `rotate(${rotate}deg)`,

                  transformOrigin: 'bottom center',

                  boxShadow: `

              0 30px 60px rgba(0,0,0,0.45),

              inset 0 1px 0 rgba(255,255,255,0.05)

            `,

                  position: 'relative',

                  transition: '0.28s ease',

                  cursor: 'pointer',

                  overflow: 'hidden'

                }}

              >

                <img
                  src={

                    poster.movie_data?.poster_path

                      ? `https://image.tmdb.org/t/p/w342${poster.movie_data.poster_path}`

                      : '/no_poster.webp'

                  }
                  alt={poster.movie_data?.title}
                  loading={localIndex < 10 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    userSelect: 'none',
                    pointerEvents: 'none'
                  }}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    if (!e.currentTarget.src.endsWith('/no_poster.webp')) e.currentTarget.src = '/no_poster.webp'
                  }}
                />

                <div

                  style={{

                    position: 'absolute',

                    bottom: 24,

                    left: 20

                  }}

                >

                  <div

                    style={{

                      width: 110,

                      height: 10,

                      borderRadius: 999,

                      background: 'rgba(255,255,255,0.14)',

                      marginBottom: 10

                    }}

                  />

                  <div

                    style={{

                      width: 70,

                      height: 8,

                      borderRadius: 999,

                      background: 'rgba(255,255,255,0.08)'

                    }}

                  />

                </div>

              </div>

            )

          })}
          {end < posters.length && <div style={{flexShrink:0,width:(posters.length-end)*130}} />}
          {(moreLoading || moreError) && <button style={{flexShrink:0,alignSelf:"center"}} onClick={retryMore} disabled={moreLoading}>{moreLoading ? "Loading…" : "다시 시도"}</button>}

        </div>

      ) : (

        /* GRID VIEW */

        <div ref={scrollRef} onScroll={updateViewport} key="grid"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '6px 14px 40px'
          }}
        >

          <div style={{height: Math.floor(start / 3) * rowHeight}} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 3
            }}
          >

            {visiblePosters.map((poster, localIndex) => (

              <div
                key={poster.movie_id}

                onClick={() => openCollectionCard(poster)}

                style={{
                  aspectRatio: '2 / 3',
                  borderRadius: 6,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  position: 'relative'
                }}
              >

                <img
                  src={
                    poster.movie_data?.poster_path
                      ? `https://image.tmdb.org/t/p/w185${poster.movie_data.poster_path}`
                      : '/no_poster.webp'
                  }

                  alt={poster.movie_data?.title}

                  loading={localIndex < 10 ? 'eager' : 'lazy'}

                  decoding="async"

                  draggable={false}
                
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    userSelect: 'none',
                    pointerEvents: 'none'
                  }}

                  onError={(e) => {
                    e.currentTarget.onerror = null
                    if (!e.currentTarget.src.endsWith('/no_poster.webp')) e.currentTarget.src = '/no_poster.webp'
                  }}
                />

              </div>

            ))}

          </div>
          <div style={{height: (Math.ceil(posters.length / 3) - Math.ceil(end / 3)) * rowHeight}} />
          {(moreLoading || moreError) && <button onClick={retryMore} disabled={moreLoading}>{moreLoading ? "Loading…" : "다시 시도"}</button>}

        </div>

      )}

     

    </div>

  )

}