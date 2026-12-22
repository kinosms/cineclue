'use client'

import {posterSrc,fallbackPoster} from '../library/posters'
import {

  playSound,

  pauseBgmForVideo

} from '../library/audioManager'
import { useState } from 'react'
import WishlistButton from './WishlistButton'

export default function MovieFlipCard(props) {
  if (!props.showMovieCard || !props.movieCard) return null
  return <MovieFlipCardContent key={props.movieCard.custom_poster_path || props.movieCard.poster_path || props.movieCard.id || props.movieCard.title} {...props} />
}

function MovieFlipCardContent(props) {

  const {
    movieCard,
    watchProviders,
    showMovieCard,
    setShowMovieCard,
    movieCardFlipped,
    setMovieCardFlipped,
    setTrailerKey
  } = props

  const [activeProviderId, setActiveProviderId] = useState(null)
  const [posterRatio, setPosterRatio] = useState(2 / 3)
  const [sharpReady, setSharpReady] = useState(false)
  const posterPath = movieCard?.poster_path
  const sharpSrc = posterSrc(movieCard)
  const previewSize = movieCard?.cardPreviewSize
  const previewSrc = !movieCard?.custom_poster_path && posterPath && ['w185', 'w342'].includes(previewSize)
    ? `https://image.tmdb.org/t/p/${previewSize}${posterPath}` : null
  const visibleProviders = watchProviders?.slice(0, 3) || []

  const providerWidth =
    visibleProviders.length === 0 ? 0 :
    visibleProviders.length === 1 ? 40 :
    visibleProviders.length === 2 ? 78 :
    116

  if (!showMovieCard || !movieCard) return null
  return (
    <>
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.72)',
        zIndex: 300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>

        {/* 바깥 터치 닫기 */}
        <div
          onClick={() => setShowMovieCard(false)}
          style={{
            position: 'absolute',
            inset: 0
          }}
        />

        {/* 카드 */}
        <div
          style={{
            width: 'min(92vw, 350px, 52dvh)',
            maxWidth: 350,
            aspectRatio: posterRatio,
            maxHeight: '78vh',
            perspective: '1200px',
            position: 'relative',
            zIndex: 2,
            animation: 'cardIntro 1.4s ease'
          }}
        >

          <div
            onClick={() => {
              playSound('flip', 0.25)
              setMovieCardFlipped(v => !v)
            }}
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              transformStyle: 'preserve-3d',
              transition: 'transform 0.7s cubic-bezier(.22,.61,.36,1)',
              transform: movieCardFlipped
                ? 'rotateY(180deg)'
                : 'rotateY(0deg)',
              cursor: 'pointer'
            }}
          >

            {/* 앞면 */}
            <div style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 12,
              overflow: 'hidden',
              background: '#000',
              backfaceVisibility: 'hidden',
              boxShadow: '0 25px 60px rgba(0,0,0,0.45)'
            }}>

              {/* Keep the already displayed poster underneath until w500 is decoded. */}
              {previewSrc && (
                <img
                  src={previewSrc}
                  alt=""
                  onLoad={e => {
                    const { naturalWidth, naturalHeight } = e.currentTarget
                    if (!sharpReady && naturalWidth && naturalHeight) setPosterRatio(naturalWidth / naturalHeight)
                  }}
                  onError={e => { e.currentTarget.style.visibility = 'hidden' }}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
              <img
                src={sharpSrc}
                onError={e=>{if (!fallbackPoster(e.currentTarget,movieCard) && !e.currentTarget.src.endsWith('/no_poster.webp')) e.currentTarget.src='/no_poster.webp'}}
                alt="poster"
                onLoad={async e => {
                  const img = e.currentTarget
                  try { await img.decode() } catch { if (!img.naturalWidth) return }
                  if (!img.isConnected) return
                  if (img.naturalWidth && img.naturalHeight) {
                    setPosterRatio(img.naturalWidth / img.naturalHeight)
                    setSharpReady(true)
                  }
                }}
                style={{
                  position: 'absolute', inset: 0,
                  width: '100%', height: '100%', objectFit: 'contain',
                  opacity: !previewSrc || sharpReady ? 1 : 0,
                  transition: previewSrc ? 'opacity 120ms ease-out' : undefined
                }}
              />
            </div>


            {/* 뒷면 */}
            <div style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 12,
              overflow: 'hidden',
              background: '#141414',
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              boxShadow: '0 25px 60px rgba(0,0,0,0.45)'
            }}>

              {/* 배경 blur */}
              {movieCard.backdrop_path && (
                <img
                  src={`https://image.tmdb.org/t/p/w780${movieCard.backdrop_path}`}
                  alt=""
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'blur(24px)',
                    opacity: 0.22,
                    transform: 'scale(1.15)'
                  }}
                />
              )}

              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(10,10,10,0.82)'
              }} />

              {/* 내용 */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                height: '100%',
                overflowY: 'auto',
                padding: '40px 22px 64px',
                boxSizing: 'border-box'
              }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    marginBottom: 20
                  }}
                >
                  <div 
                  style={{
                    flex: 1,
                    minWidth: 0
                    }}
                    >
                    <div
                      style={{
                        fontSize: '1.35rem',
                        fontWeight: 900,
                        color: '#fff',
                        lineHeight: 1.2, 
                        wordBreak: 'keep-all'
                      }}
                    >
                      {movieCard.title}
                    </div>

                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'rgba(255,255,255,0.62)',
                        marginTop: 6
                      }}
                    >
                      {movieCard.original_title}
                    </div>
                  </div>

                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 4,
                    flexShrink: 0
                  }}>
                  {visibleProviders.length > 0 && (
                    <div
                      style={{
                        width: providerWidth,
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 6,
                        flexShrink: 0
                      }}
                    >
                      {visibleProviders.map(provider => (
                        <div
                          key={provider.provider_id}
                          onClick={(e) => {
                              e.stopPropagation()
                              setActiveProviderId(provider.provider_id)
                              setTimeout(() => {
                                setActiveProviderId(null)
                              }, 1000)
                          }}
                          style={{
                            position: 'relative',
                            cursor: 'pointer'
                          }}
                        >
                          {activeProviderId === provider.provider_id && (
                            <div
                              style={{
                                position: 'absolute',
                                bottom: 50,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                background: 'rgba(255,255,255,0.95)',
                                color: '#111',
                                fontSize: 10,
                                fontWeight: 800,
                                padding: '4px 7px',
                                borderRadius: 8,
                                whiteSpace: 'nowrap',
                                boxShadow: '0 6px 18px rgba(0,0,0,0.25)',
                                zIndex: 5
                              }}
                            >
                              {provider.provider_name}
                            </div>
                          )}
                          <img
                            src={`/ott/${provider.provider}.webp`}
                            alt={provider.provider_name}
                            title={provider.provider_name}
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 6,
                              objectFit: 'cover'
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}


                  </div>
                </div>
                {[

                  [

                    '개봉',

                    movieCard.release_date ||

                    movieCard.year ||

                    movieCard.releaseYear

                  ],

                  [

                    '국가',

                    movieCard.country ||

                    movieCard.nationality ||

                    movieCard.origin_country?.join(', ') ||

                    movieCard.production_countries?.map(c => c.name).join(', ')

                  ],

                  [

                    '평점',

                    movieCard.vote_average?.toFixed

                      ? movieCard.vote_average.toFixed(1)

                      : movieCard.vote_average

                  ],

                  [

                    '장르',

                    movieCard.genres?.map(g => g.name).join(', ') ||

                    movieCard.genre

                  ],

                  [

                  '감독',

                  movieCard.credits?.crew

                    ?.find(p => p.job === 'Director')

                    ?.name

                ],

                [

                  '출연',

                  movieCard.credits?.cast

                    ?.slice(0, 10)

                    ?.map(a => a.name)

                    ?.join(' · ')

                ],
                  ['영상', movieCard.youtubeKey]

                ].map(([k, v], i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      marginBottom: 10
                    }}
                  >
                    <div style={{
                      width: 54,
                      color: 'rgba(255,255,255,0.45)',
                      fontSize: '0.76rem',
                      fontWeight: 700
                    }}>
                      {k}
                    </div>

                    <div style={{
                      flex: 1,
                      color: '#fff',
                      fontSize: '0.82rem',
                      lineHeight: 1.5
                    }}>

                      {k === '영상' ? (
                        v ? (
                          <span
                            onClick={(e) => {
                              e.stopPropagation()
                              pauseBgmForVideo()
                              setTrailerKey(movieCard.youtubeKey)
                            }}
                            style={{
                              color: '#ff7b8d',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            🎬 영상 보기
                          </span>
                        ) : '-'
                      ) : (
                        v || '-'
                      )}
                    </div>

                    {k === '개봉' && movieCardFlipped && (
                      <div style={{
                        flexShrink: 0,
                        alignSelf: 'flex-start',
                        display: 'flex',
                        marginLeft: 4
                      }}>
                        <WishlistButton
                          movieId={movieCard.id}
                          color="rgba(255,255,255,0.85)"
                          fontSize="0.82rem"
                          compact
                        />
                      </div>
                    )}
                  </div>
                ))}

                {/* 시놉시스 */}
                <div style={{
                  marginTop: 24
                }}>

                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: 'rgba(255,255,255,0.55)',
                    marginBottom: 10
                  }}>
                    SYNOPSIS
                  </div>

                  <div style={{
                    fontSize: '0.86rem',
                    lineHeight: 1.72,
                    color: 'rgba(255,255,255,0.9)',
                    wordBreak: 'keep-all'
                  }}>
                    {movieCard.overview || '시놉시스 정보 없음'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`

@keyframes cardIntro {

  0%{

    opacity:0;

    transform:

      translateY(12px)

      perspective(1200px)

      rotateY(0deg);

  }

  18%{

    opacity:1;

    transform:

      translateY(0)

      perspective(1200px)

      rotateY(-10deg);

  }

  34%{

    transform:

      perspective(1200px)

      rotateY(8deg);

  }

  48%{

    transform:

      perspective(1200px)

      rotateY(0deg);

  }

  100%{

    transform:

      perspective(1200px)

      rotateY(0deg);

  }

}

`}</style>
    </>
  )
}