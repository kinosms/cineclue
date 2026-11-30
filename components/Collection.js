// Collection.js
'use client'

import { useEffect, useRef, useState } from 'react'
import { playSound } from '../library/audioManager'

export default function Collection(props) {

  const {

    authUser,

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

  const scrollRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [posters, setPosters] = useState([])
  const [collectionLayout, setCollectionLayout] = useState('stack')
  const [sortType, setSortType] = useState('recent')
  

async function preloadImages(urls = []) {
  await Promise.all(
    urls.map(src => {
      return new Promise(resolve => {
        const img = new Image()
        img.src = src
        img.onload = resolve
        img.onerror = resolve
      })
    })
  )
}

const loadCollections = async (nextSortType = sortType) => {
  const targetUserId = collectionTargetUserId || authUser?.id

  if (!targetUserId) {
    setPosters([])
    setReady(true)
    return
  }

  let query = supabase
    .from('collections')
    .select('*')
    .eq('user_id', targetUserId)

  if (nextSortType === 'name') {
    query = query.order('movie_title', { ascending: true })
  } else {
    query = query.order('viewed_at', { ascending: false })
  }

  const { data, error } = await query

  if (error) {
    console.error(error)
    setPosters([])
    setReady(true)
    return
  }

  const collectionRows = data || []

const movieIds = [...new Set(

  collectionRows

    .map(p => p.movie_data?.id)

    .filter(id => id != null)

)]

let movieMap = new Map()

if (movieIds.length > 0) {

  const { data: movieRows, error: movieError } = await supabase

    .from('movies')

    .select('id, poster_path')

    .in('id', movieIds)

  if (!movieError) {

    movieMap = new Map(

      (movieRows || []).map(m => [m.id, m])

    )

  } else {

    console.error('컬렉션 포스터 조회 실패', movieError)

  }

}

const postersData = collectionRows.map(p => {

  const latestMovie = movieMap.get(p.movie_data?.id)

  return {

    ...p,

    movie_data: {

      ...p.movie_data,

      poster_path:

        latestMovie?.poster_path?.trim() ||

        p.movie_data?.poster_path ||

        null

    }

  }

})



  const preloadTargets = postersData
    .slice(0, 12)
    .map(p =>
      p.movie_data?.poster_path
        ? `https://image.tmdb.org/t/p/w342${p.movie_data.poster_path}`
        : '/no_poster.webp'
    )

  setPosters(postersData)
  setReady(true)
  preloadImages(preloadTargets)
}

useEffect(() => {
  loadCollections('recent')
}, [supabase, authUser?.id, collectionTargetUserId])

 


  if (!ready) {

    return (

      <div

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

  const sortedPosters =

    [...posters].sort((a, b) => {

      if (sortType === 'name') {

        return (a.movie_title || a.movie_data?.title || '')

          .localeCompare(

            b.movie_title || b.movie_data?.title || '',

            'ko'

          )

      }

      return new Date(b.viewed_at)

        - new Date(a.viewed_at)

    })

    const visiblePosters =

    collectionLayout === 'stack'

      ? sortedPosters.slice(0, 80)

      : sortedPosters



  return (
    <div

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

          padding: '34px 28px 10px',

          zIndex: 10

        }}

      >
        {/* CLOSE */}

        <div

          onClick={() => {

            setScreen(collectionReturnScreen)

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

          MY COLLECTION

        </div>

        <div

          style={{

            fontSize: 34,

            fontWeight: 900,

            lineHeight: 1.05,

            marginBottom: 7,

            color: '#FFF5E8',

            textShadow: '0 2px 4px rgba(0,0,0,0.6)'

          }}

        >

          Collected Posters

        </div>

        <div style={{

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'space-between'

        }}>

          {/* LEFT */}
          <div

            style={{

              fontSize: 15,

              color: 'rgba(255,255,255,0.8)'

            }}

          >

            {posters.length} archived movies

          </div>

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
                setSortType(v =>
                    v === 'recent'
                      ? 'name'
                      : 'recent'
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

              {sortType === 'recent'

                ? '등록순'

                : '이름순'}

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

        {/* divider */}
        <div style={{
          marginTop: 10,
          height: 1,
          width: '100%',
          background: 'rgba(255,255,255,0.18)'
        }} />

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
      {sortedPosters.length === 0 ? (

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

      아직 수집된 포스터가 없습니다

    </div>

    <div

      style={{

        fontSize:'0.92rem',

        lineHeight:1.75,

        color:'rgba(255,255,255,0.38)'

      }}

    >

      결과 화면에서 포스터를 불러오면 <br />

      영화 포스터를 모을 수 있어요

    </div>

  </div>

) : collectionLayout === 'stack' ? (

        /* STACK VIEW */

        <div

          ref={scrollRef}

          style={{

            flex: 1,

            display: 'flex',

            alignItems: 'flex-start',

            paddingTop: 50,

            overflowX: 'auto',

            overflowY: 'hidden',

            gap: 0,

            scrollBehavior: 'smooth',

            msOverflowStyle: 'none',

            scrollbarWidth: 'none'

          }}

          className="hide-scroll"

        >

          {visiblePosters.map((poster, index) => {

            const rotate =

              index % 2 === 0

                ? -4

                : 4

            return (

              <div
                key={index}

                onClick={async() => {
                  const movie = poster.movie_data
                  const providers = await fetchWatchProviders(
                    movie.tmdb_id || movie.id,
                    movie.tmdb_media_type
                  )

                  setWatchProviders(providers)

                  setMovieCard(movie)

                  setMovieCardFlipped(false)

                  setShowMovieCard(true)

                }}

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
                  loading={index < 12 ? 'eager' : 'lazy'}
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
                    e.currentTarget.src = '/noposter.jpg'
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

        </div>

      ) : (

        /* GRID VIEW */

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '26px 14px 40px'
          }}
        >

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 3
            }}
          >

            {visiblePosters.map((poster, index) => (

              <div
                key={index}

                onClick={() => {

                  setMovieCard(poster.movie_data)

                  setMovieCardFlipped(false)

                  setShowMovieCard(true)

                }}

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
                      ? `https://image.tmdb.org/t/p/w342${poster.movie_data.poster_path}`
                      : '/no_poster.webp'
                  }

                  alt={poster.movie_data?.title}

                  loading={index < 12 ? 'eager' : 'lazy'}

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
                    e.currentTarget.src = '/noposter.jpg'
                  }}
                />

              </div>

            ))}

          </div>

        </div>

      )}

     

    </div>

  )

}