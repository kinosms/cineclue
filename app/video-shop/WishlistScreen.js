'use client'

import { Capacitor } from '@capacitor/core'
import {
  canOpenOttTitle,
  openOttTitle,
  openOttStore
} from '../../library/ottLauncher'



import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import WishlistButton from '../../components/WishlistButton'
import { refreshWishlistRows } from '../../library/wishlist'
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
  netflix: '/rK1KljqmbvO9HQa1PBFLILWah72.png',
  disneyplus: '/5eZ872CghnHFLB1j8grszbrx0dx.png',
  tving: '/w4ov8Zx73eu2TjHsDs5EmiuYKA4.png',
  wavve: '/mh1vBeclG7Eq15TjRnmyustqp3v.png',
  watcha: '/ppQIS7UMtBwJSspSoGqDR8wO1Gr.png'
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
        <img
          className="wl-poster"
          src={movie.poster_path
            ? `https://image.tmdb.org/t/p/w185${movie.poster_path}`
            : '/no_poster.webp'}
          alt={movie.title}
          loading="lazy"
          onError={e => {
            if (!e.currentTarget.src.endsWith('/no_poster.webp')) {
              e.currentTarget.src = '/no_poster.webp'
            }
          }}
        />

        <div className="wl-info">
          <h3 title={movie.title}>{movie.title}</h3>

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

            <div className="wl-heart">
              <WishlistButton
                movieId={row.movie_id}
                color="#fff2dc"
                onChange={status => {
                  if (!status.wished) onRemove(row.movie_id)
                }}
              />
            </div>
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
              disabled={!canOpenOttTitle(
                provider.provider,
                provider.provider_content_id,
                movie.tmdb_media_type
              )}
              onClick={() => onOttClick(provider, movie)}
              aria-label={`${providerNames[provider.provider] || provider.provider} 앱 연결`}
            >
              {provider.logo_path && (
                <img
                  src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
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

export default function WishlistScreen({ onClose, initialData }) {
  const dialog = useRef(null)
  const generation = useRef(0)

  const [rows, setRows] = useState(initialData?.rows ?? [])
  const [total, setTotal] = useState(initialData?.total ?? 0)
  const [sort, setSort] = useState('recent')
  const [selectedProviders, setSelectedProviders] = useState([])
  const [visibleCount, setVisibleCount] = useState(30)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState(false)
  const [refreshRetry, setRefreshRetry] = useState(0)

  const [ottPopup, setOttPopup] = useState(null)
  const [ottBusy, setOttBusy] = useState(false)
  const ottLock = useRef(false)

  function requestOtt(provider, movie) {
    if (ottLock.current) return

    if (!canOpenOttTitle(
      provider.provider,
      provider.provider_content_id,
      movie.tmdb_media_type
    )) return

    playSound('click')
    setOttPopup({ provider, movie, mode: 'confirm' })
  }

  function dismissOtt() {
    if (ottLock.current) return
    playSound('click')
    setOttPopup(null)
  }

  async function confirmOtt() {
    if (!ottPopup || ottLock.current) return

    playSound('click')

    const current = ottPopup
    const { provider, movie, mode } = current

    if (mode === 'error') {
      setOttPopup(null)
      return
    }

    ottLock.current = true
    setOttBusy(true)

    try {
      if (mode === 'store') {
        await openOttStore(provider.provider)
        setOttPopup(null)
        return
      }

      const result = await openOttTitle(
        provider.provider,
        provider.provider_content_id,
        movie.tmdb_media_type
      )

      if (result.completed) {
        setOttPopup(null)
        return
      }

      if (result.installed === false) {
        await openOttStore(provider.provider)
        setOttPopup(null)
        return
      }

      if (Capacitor.getPlatform() === 'ios') {
        setOttPopup({ ...current, mode: 'store' })
        return
      }

      setOttPopup({
        ...current,
        mode: 'error',
        message: '해당 작품을 열 수 없습니다.'
      })

    } catch (err) {
      console.warn('OTT launch failed', err)

      setOttPopup({
        ...current,
        mode: 'error',
        message: 'OTT 앱 연결에 실패했습니다.'
      })
    } finally {
      ottLock.current = false
      setOttBusy(false)
    }
  }


  useEffect(() => {
    const el = dialog.current
    el.showModal()

    return () => {
      if (el.open) el.close()
    }
  }, [])

  useEffect(() => {
    const token = ++generation.current

    const pending = (initialData?.rows ?? [])
      .filter(row => row.ottStatus === 'waiting')

    if (!pending.length) return

    setRefreshing(true)
    setRefreshError(false)

    async function refresh() {
      try {
        const result = await refreshWishlistRows({
          rows: pending,
          total: initialData.total
        }, initialData.userId)

        if (generation.current !== token) return

        const updated = new Map(
          result.rows.map(row => [row.movie_id, row])
        )

        setRows(prev => prev.map(row =>
          updated.has(row.movie_id)
            ? {
                ...row,
                ott: updated.get(row.movie_id).ott,
                ottStatus: updated.get(row.movie_id).ottStatus
              }
            : row
        ))

        setRefreshError(result.rows.some(row =>
          ['failed', 'unknown', 'stale', 'waiting']
            .includes(row.ottStatus)
        ))

      } catch (err) {
        console.warn('Wishlist background refresh failed', err)

        if (generation.current === token) {
          setRefreshError(true)
        }
      } finally {
        if (generation.current === token) {
          setRefreshing(false)
        }
      }
    }

    refresh()

    return () => {
      generation.current++
    }
  }, [initialData, refreshRetry])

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

  function removeRow(movieId) {
    setRows(prev =>
      prev.filter(row => row.movie_id !== movieId)
    )

    setTotal(prev => Math.max(0, prev - 1))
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
                    'https://image.tmdb.org/t/p/w92' +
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
              onClick={() => setRefreshRetry(v => v + 1)}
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

      {ottPopup && (
        <div className="wl-ott-popup-backdrop">
          <div
            className="wl-ott-popup"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="wl-ott-popup-title"
          >
            <img
              className="wl-ott-popup-logo"
              src={
                'https://image.tmdb.org/t/p/w92' +
                providerLogos[ottPopup.provider.provider]
              }
              alt=""
            />

            <div
              id="wl-ott-popup-title"
              className="wl-ott-popup-title"
            >
              {ottPopup.mode === 'confirm'
                ? `${providerNames[ottPopup.provider.provider]} 앱으로 이동하시겠습니까?`
                : ottPopup.mode === 'store'
                  ? '앱스토어로 이동하시겠습니까?'
                  : ottPopup.message}
            </div>

            {ottPopup.mode === 'confirm' && (
              <div className="wl-ott-popup-message">
                영화 보고 다시 오세요!
              </div>
            )}

            {ottPopup.mode === 'store' && (
              <div className="wl-ott-popup-message">
                해당 OTT 앱을 열 수 없습니다.
              </div>
            )}

            <div className="wl-ott-popup-buttons">
              {ottPopup.mode !== 'error' && (
                <button
                  type="button"
                  disabled={ottBusy}
                  onClick={dismissOtt}
                >
                  취소
                </button>
              )}

              <button
                type="button"
                className="is-primary"
                disabled={ottBusy}
                onClick={confirmOtt}
              >
                {ottBusy
                  ? '이동 중...'
                  : ottPopup.mode === 'error'
                    ? '확인'
                    : '이동'}
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>,
    document.body
  )
}
