'use client'

import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { createPortal } from 'react-dom'
import PosterImage from './PosterImage'
import WishlistButton from './WishlistButton'
import { useOttPopup, OttPopup } from './OttPopup'
import { playSound } from '../library/audioManager'
import './HomeMovieRecommendation.css'

const providers = [
  ['netflix', '넷플릭스'],
  ['disneyplus', '디즈니+'],
  ['tving', '티빙'],
  ['wavve', '웨이브'],
  ['watcha', '왓챠']
]

const genres = {
  all: '전체',
  action: '액션',
  drama_romance: '드라마·로맨스',
  comedy: '코미디',
  horror: '공포',
  sf_fantasy: 'SF·판타지',
  thriller: '스릴러'
}

function certification(value) {
  const labels = {
    ALL: '전체 관람가',
    '12': '12세 이상 관람가',
    '15': '15세 이상 관람가',
    '18': '청소년 관람불가',
    '19': '청소년 관람불가'
  }

  return labels[value] || value || '관람등급 미확인'
}

export function recommendationMode(year) {
  const y = Number(year)

  if (y >= 2020) return '2020s'
  if (y >= 2010) return '2010s'
  if (y >= 2000) return '2000s'
  if (y >= 1990) return '1990s'
  if (y > 0) return 'old'
  return 'all'
}

export default function HomeMovieRecommendation({
  recommendation,
  worldcupLocked,
  onClose,
  onPlay,
  onWorldcup
}) {
  const { movie, comment, ott, worldcup } = recommendation

  const {
    requestOtt,
    dismissOtt,
    ottPopup,
    ottBusy,
    confirmOtt
  } = useOttPopup()

  const mode = recommendationMode(movie.year)
  const webOnly = !Capacitor.isNativePlatform()
  const previewOnly = webOnly || worldcupLocked
  const trialUsed = previewOnly && recommendation.trialUsed
  const trialCheckFailed = previewOnly && recommendation.trialCheckFailed
  const trialDisabled = trialUsed || trialCheckFailed

  useEffect(() => {
    const previous = document.activeElement
    document.getElementById('hmr-close')?.focus()
    return () => previous?.focus?.()
  }, [])

  function close() {
    playSound('click')
    onClose()
  }

  return createPortal(
    <div className="hmr-overlay"
      onClick={e => e.stopPropagation()}>
      <section
        className="hmr-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hmr-heading"
      >
        <header className="hmr-header">
          <h2 id="hmr-heading">
            <img
              src="/video-shop/keeper_found01.webp"
              className="hmr-heading-keeper"
              alt=""
            />
            영맨의 추천 영화
          </h2>
          <button
            id="hmr-close"
            type="button"
            className="hmr-close"
            aria-label="닫기"
            onClick={close}
          >×</button>
        </header>

        <div className="hmr-movie">
          <PosterImage
            movie={movie}
            size="w342"
            alt={movie.title}
            className="hmr-poster"
          />

          <div className="hmr-info">
            <h3>{movie.title}</h3>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}>
              <span style={{
                flex: 1,
                minWidth: 0,
                overflowWrap: 'anywhere'
              }}>
                {[movie.year, movie.final_genre || movie.genre]
                  .filter(Boolean).join(' · ')}
              </span>

              <WishlistButton
                movieId={movie.id}
                color="#eee5d5"
                fontSize="12px"
              />
            </div>

            {!!movie.runtime &&
              <div>{movie.runtime}분</div>}

            <div>
              {certification(movie.kr_certification)}
            </div>


          </div>
        </div>

        <div className="hmr-comment">{comment}</div>

        <div className="hmr-ott">
          {providers.map(([key, name]) => {
            const provider = ott.find(row =>
              row.provider === key &&
              row.availability_status === 'available'
            )

            return (
              <div
                key={key}
                className={
                  'hmr-provider' +
                  (!provider ? ' is-unavailable' : '')
                }
              >
                <img
                  src={`/ott/${key}.webp`}
                  alt=""
                />
                <span>{name}</span>

                <button
                  type="button"
                  disabled={webOnly || !provider}
                  aria-label={`${name} 시청하기`}
                  onClick={() => { if (!webOnly && provider) requestOtt(provider, movie) }}
                >시청하기</button>
              </div>
            )
          })}
        </div>

        {worldcup && (
          <div className="hmr-action">
            <strong>씨네월드컵</strong>
            <span>
              {genres[worldcup.genre_key]}
              {' · '}
              {worldcup.period_key}
            </span>

            <button
              type="button"
              disabled={trialDisabled}
              style={trialDisabled ? {
                opacity: 0.45,
                cursor: 'not-allowed',
                filter: 'grayscale(1)'
              } : undefined}
              onClick={() => {
                if (!trialDisabled) onWorldcup(recommendation)
              }}
            >
              {trialUsed ? '이용 완료'
                : trialCheckFailed ? '확인 불가'
                : previewOnly ? '맛보기' : '바로가기'}
            </button>
          </div>
        )}

        <div className="hmr-action">
          <strong>출제 모드</strong>

          <span>
            {mode === 'old' ? 'CLASSIC MOVIES'
              : mode === 'all' ? 'ALL MOVIES'
              : mode}
          </span>

          <button
            type="button"
            onClick={() => onPlay(mode)}
          >게임하기</button>
        </div>
      </section>

      <OttPopup
        ottPopup={ottPopup}
        ottBusy={ottBusy}
        dismissOtt={dismissOtt}
        confirmOtt={confirmOtt}
        fullscreen
      />
    </div>,
    document.body
  )
}
