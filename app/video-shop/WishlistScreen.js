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

      {['failed', 'unknown', 'stale', 'waiting'].includes(row.ottStatus) && (
        <div style={{fontSize:10, opacity:0.7, marginTop:8}}>
          {ott.length
            ? 'OTT 최신 정보 확인 지연'
            : 'OTT 정보 확인 불가'}
        </div>
      )}

      {ott.length > 0 && (
        <div className="wl-ott">
          {ott.map(provider => (
            <button
              type="button"
              className="wl-provider"
              key={provider.provider}
              onClick={() => onOttClick(provider, movie)}
              aria-label={`${providerNames[provider.provider] || provider.provider} 앱 연결`}
            >
              {providerLogos[provider.provider] && (
                <img
                  src={providerLogos[provider.provider]}
                  alt=""
                />
              )}
              <span>
                {providerNames[provider.provider]
                  || provider.provider}
              </span>
            </button>
          ))}
        </div>
      )}
    </article>
  )
}

export default function WishlistScreen({ onClose, initialData, onRefresh }) {
  const dialog = useRef(null)

  const rows = initialData?.rows ?? []
  const total = initialData?.total ?? 0
  const [sort, setSort] = useState('recent')
  const [selectedProviders, setSelectedProviders] = useState([])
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



  const filteredRows = rows.filter(row =>
    selectedProviders.length === 0 ||
    (row.ott || []).some(provider =>
      selectedProviders.includes(provider.provider)
    )
  )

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
            className="wl-close"
            aria-label="닫기"
            onClick={close}
          >×</button>
        </div>

        <p>
          찜한 영화와 시청 가능한 OTT 정보를 제공합니다.
          <br />
          OTT 아이콘을 누르면 해당 앱으로 이동합니다.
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

        {selectedProviders.length > 0 && (
          <div className="wl-filter-result">
            검색 결과 {sortedRows.length}편
          </div>
        )}

        {refreshing && (
          <div className="wl-refresh-note">
            나머지 영화의 OTT 정보 확인 중...
          </div>
        )}

        {refreshError && !refreshing && (
          <div className="wl-refresh-note">
            일부 OTT 정보 확인 지연
            <button
              type="button"
              onClick={onRefresh}
            >다시 확인</button>
          </div>
        )}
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
