'use client'

import PosterImage from '../../components/PosterImage'
import { Capacitor } from '@capacitor/core'
import { useOttPopup, OttPopup } from '../../components/OttPopup'



import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import WishlistButton from '../../components/WishlistButton'
import { playSound } from '../../library/audioManager'
import './WishlistScreen.css'

const providerNames = {
  netflix: '넷플릭스',
  disneyplus: '디즈니+',
  tving: '티빙',
  watcha: '왓챠',
  wavve: '웨이브'
}

const providerOrder = [
  'netflix',
  'disneyplus',
  'tving',
  'wavve',
  'watcha'
]

const providerLogos = {
  netflix: '/ott/netflix.webp',
  disneyplus: '/ott/disneyplus.webp',
  tving: '/ott/tving.webp',
  wavve: '/ott/wavve.webp',
  watcha: '/ott/watcha.webp'
}

function WishlistRow({ row, onRemove, onOttClick }) {
  const movie = row.movies
  const [expanded, setExpanded] = useState(false)

  const ott = providerOrder
    .map(name => (row.ott || []).find(p => p.provider === name))
    .filter(Boolean)

  if (!movie) return null

  const director =
    movie.tmdb_credits?.crew
      ?.filter(p => p.job === 'Director' && p.name)
      ?.slice(0, 2)
      ?.map(p => p.name)
      ?.join(' · ')
    || (movie.director || '')
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(' · ')
    || '-'

  const cast =
    movie.tmdb_credits?.cast
      ?.filter(a => a.name)
      ?.slice(0, 3)
      ?.map(a => a.name)
      ?.join(' · ')
    || (movie.cast || '')
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' · ')
    || '-'

  const yearGenre = [
    movie.year,
    movie.final_genre
  ].filter(Boolean).join(' · ')

  const runtimeRating = [
    movie.runtime > 0 ? `${movie.runtime}분` : null,
    movie.vote_average > 0
      ? `★ ${Number(movie.vote_average).toFixed(1)}`
      : null
  ].filter(Boolean).join(' · ')

  return (
    <article className="wl-row">
      <div className="wl-movie">
        <PosterImage
          className="wl-poster"
          movie={movie} size="w185"
          alt={movie.title}
          loading="lazy"
          onError={e => {
            if (!e.currentTarget.src.endsWith('/no_poster.webp')) {
              e.currentTarget.src = '/no_poster.webp'
            }
          }}
        />

        <div className="wl-info">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 32px',
            alignItems: 'start',
            gap: 6
          }}>
            <h3
              title={movie.title}
              style={{
                minWidth: 0,
                whiteSpace: 'normal',
                overflowWrap: 'anywhere'
              }}
            >{movie.title}</h3>

            <WishlistButton
              movieId={row.movie_id}
              iconOnly
              color="#fff2dc"
              onChange={status => {
                if (!status.wished) onRemove(row.movie_id)
              }}
            />
          </div>

          <div className="wl-original">
            {movie.title_en || '-'}
          </div>

          <div className="wl-meta">
            <div>{yearGenre || '-'}</div>
            <div>{runtimeRating || '-'}</div>
          </div>

          <div className="wl-credit">
            <span>감독</span>
            <span>{director}</span>
          </div>

          <div className="wl-credit">
            <span>출연</span>
            <span>{cast}</span>
          </div>

          <div className="wl-actions">
            {movie.overview?.trim() && (
              <button
                type="button"
                className="wl-synopsis-button"
                aria-expanded={expanded}
                onClick={() => {
                  playSound('click')
                  setExpanded(v => !v)
                }}
              >
                줄거리 {expanded ? '▲' : '▼'}
              </button>
            )}


          </div>
        </div>
      </div>

      {expanded && movie.overview && (
        <div className="wl-synopsis">
          {movie.overview}
        </div>
      )}

      <div className="wl-ott-slot">
        <div className="wl-ott">
          {providerOrder.map(name => {
            const provider = ott.find(item => item.provider === name)
            return (
              <button
                type="button"
                className="wl-provider"
                key={name}
                disabled={!provider}
                onClick={() => provider && onOttClick(provider, movie)}
                aria-label={`${providerNames[name]} ${provider ? '앱 연결' : '시청 정보 없음'}`}
              >
                <img src={providerLogos[name]} alt="" />
                <span>{providerNames[name]}</span>
              </button>
            )
          })}
        </div>
      </div>
    </article>
  )
}

export default function WishlistScreen({ onClose, initialData, onRefresh }) {
  const dialog = useRef(null)

  const rows = initialData?.rows ?? []
  const total = initialData?.total ?? 0
  const [sort, setSort] = useState('recent')
  const [selectedProviders, setSelectedProviders] = useState([...providerOrder])
  const [providerPreferenceLoaded, setProviderPreferenceLoaded] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cineclue_wishlist_ott_filters')

      if (saved !== null) {
        const parsed = JSON.parse(saved)

        if (Array.isArray(parsed)) {
          setSelectedProviders(
            providerOrder.filter(provider => parsed.includes(provider))
          )
        }
      }
    } catch {
      // 저장된 설정이 잘못된 경우 기본값 유지
    } finally {
      setProviderPreferenceLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!providerPreferenceLoaded) return

    try {
      localStorage.setItem(
        'cineclue_wishlist_ott_filters',
        JSON.stringify(selectedProviders)
      )
    } catch {
      // 저장 실패 시 현재 필터 상태 유지
    }
  }, [selectedProviders, providerPreferenceLoaded])
  const [visibleCount, setVisibleCount] = useState(30)
  const refreshing = rows.some(row =>
    row.ottStatus === 'waiting'
  )
  const refreshError = rows.some(row =>
    ['failed', 'unknown', 'stale', 'rate_limited'].includes(row.ottStatus)
  )

  const ott = useOttPopup()
  const { requestOtt, dismissOtt, ottPopup } = ott


  useEffect(() => {
    const el = dialog.current
    el.showModal()

    return () => {
      if (el.open) el.close()
    }
  }, [])



  const watchableRows = rows.filter(row =>
    (row.ott || []).some(provider =>
      (selectedProviders.length ? selectedProviders : providerOrder)
        .includes(provider.provider)
    )
  )
  const filteredRows = selectedProviders.length === 0 ? rows : watchableRows

  const sortedRows = [...filteredRows].sort((a, b) => {
    if (sort === 'name') {
      return (a.movies?.title || '').localeCompare(
        b.movies?.title || '',
        'ko',
        { numeric: true }
      ) || a.movie_id - b.movie_id
    }

    return new Date(b.created_at) - new Date(a.created_at)
      || b.movie_id - a.movie_id
  })

  function toggleProvider(provider) {
    playSound('click')

    setSelectedProviders(prev =>
      prev.includes(provider)
        ? prev.filter(item => item !== provider)
        : [...prev, provider]
    )

    setVisibleCount(30)
  }

  function removeRow() {
    // 찜 해제 이벤트를 통해 부모 화면에서 목록을 갱신한다.
  }

  function close() {
    playSound('click')
    onClose()
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="wl-dialog"
      aria-labelledby="wl-title"
      onCancel={e => {
        e.preventDefault()

        if (ottPopup) {
          dismissOtt()
          return
        }

        close()
      }}
    >
      <header className="wl-header">
        <div className="wl-heading">
          <h2 id="wl-title">허리우드비디오 대여목록</h2>
          <button
            type="button"
            className="wl-close ui-center-button"
            aria-label="닫기"
            onClick={close}
          ><span className="ui-button-label">×</span></button>
        </div>

        <p>
          찜한 영화와 시청 가능한 OTT 정보를 제공합니다.
        </p>

        <div className="wl-toolbar">
          <div className="wl-total">
            {total}/60편
          </div>

          <button
            type="button"
            className="wl-sort"
            aria-label="영화 정렬 방식 변경"
            onClick={() => {
              playSound('click')
              setSort(prev =>
                prev === 'recent' ? 'name' : 'recent'
              )
              setVisibleCount(30)
            }}
          >
            {sort === 'recent' ? '등록순' : '이름순'}
          </button>

          <div className="wl-filters">
            {providerOrder.map(provider => (
              <button
                type="button"
                key={provider}
                className={
                  'wl-filter' +
                  (selectedProviders.includes(provider)
                    ? ' is-selected' : '')
                }
                aria-label={providerNames[provider]}
                aria-pressed={selectedProviders.includes(provider)}
                title={providerNames[provider]}
                onClick={() => toggleProvider(provider)}
              >
                <img
                  src={
                    providerLogos[provider]
                  }
                  alt={providerNames[provider]}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="wl-refresh-note wl-refresh-slot">
          <span role="status">
            {refreshing
              ? '최신 OTT 정보 조회 중...'
              : refreshError ? 'OTT 정보 확인 지연' : `시청 가능 ${watchableRows.length}편`}
          </span>
          {refreshError && !refreshing && (
            <button type="button" onClick={onRefresh}>다시 확인</button>
          )}
        </div>
        <div className="wl-watch-guide">아이콘을 선택하여 영화를 감상하세요.</div>
      </header>

      <section className="wl-list">
        {sortedRows.slice(0, visibleCount).map(row => (
          <WishlistRow
            key={row.movie_id}
            row={row}
            onRemove={removeRow}
            onOttClick={requestOtt}
          />
        ))}

        {sortedRows.length === 0 && (
          <div className="wl-message">
            {rows.length === 0
              ? '아직 찜한 영화가 없습니다.'
              : refreshing
                ? 'OTT 정보를 확인하고 있습니다.'
                : '선택한 OTT의 영화가 없습니다.'}
          </div>
        )}

        {sortedRows.length > visibleCount && (
          <button
            type="button"
            className="wl-more"
            onClick={() => {
              playSound('click')
              setVisibleCount(v => v + 30)
            }}
          >
            더 보기 ({visibleCount}/{sortedRows.length}편)
          </button>
        )}
      </section>

      <OttPopup {...ott} />
    </dialog>,
    document.body
  )
}
