'use client'

import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { createPortal } from 'react-dom'
import { playSound } from '../library/audioManager'
import './WishlistButton.css'

import {
  networkFailed,
  subscribeNetworkStatus
} from '../library/networkManager'
import {
  getWishlistStatus,
  addWishlist,
  removeWishlist
} from '../library/wishlist'

export default function WishlistButton(props) {
  if (!Capacitor.isNativePlatform()) return null

  return (
    <WishlistButtonContent
      key={String(props.movieId)}
      {...props}
    />
  )
}

function WishlistButtonContent({
  movieId,
  color = '#ffffff',
  activeColor = '#d4af68',
  iconOnly = false,
  fontSize = 'inherit',
  compact = false,
  disabled = false,
  onChange
}) {
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [animate, setAnimate] = useState(false)
  const [retry, setRetry] = useState(0)

  const [limitOpen, setLimitOpen] = useState(false)
  const limitDialog = useRef(null)

  useEffect(() => {
    if (!limitOpen) return

    const el = limitDialog.current
    if (!el) return

    if (!el.open) el.showModal()

    return () => {
      if (el.open) el.close()
    }
  }, [limitOpen])

  function closeLimit(e) {
    e?.stopPropagation()
    playSound('click')
    setLimitOpen(false)
  }


  const refreshPending = useRef(false)
  const lock = useRef(false)
  const generation = useRef(0)

  useEffect(() => {
    const token = ++generation.current

    setStatus(null)
    setError(false)

    getWishlistStatus(movieId)
      .then(result => {
        if (generation.current === token) {
          setStatus(result)
        }
      })
      .catch(err => {
        console.warn('Wishlist load failed', err)

        if (generation.current === token) {
          setError(true)
        }
      })

    return () => {
      generation.current++
    }
  }, [movieId, retry])

  useEffect(() => {
    return subscribeNetworkStatus(failedAt => {
      if (failedAt !== null) return

      if (lock.current) {
        refreshPending.current = true
      } else {
        setRetry(v => v + 1)
      }
    })
  }, [])

  async function toggle(e) {
    e.stopPropagation()

    if (lock.current || disabled || limitOpen || networkFailed()) return

    if (!status) {
      if (error) setRetry(v => v + 1)
      return
    }

    lock.current = true
    setBusy(true)
    setError(false)

    const token = generation.current

    try {
      const result = status.wished
        ? await removeWishlist(movieId, status.userId)
        : await addWishlist(movieId, status.userId)

      if (generation.current !== token) return

      setStatus(result)

      if (!status.wished && result.wished) {
        setAnimate(true)
      }

      onChange?.(result)

    } catch (err) {
      if (err?.message === 'WISHLIST_LIMIT_REACHED') {
        if (generation.current === token) {
          setLimitOpen(true)
        }
        return
      }

      console.warn('Wishlist update failed', err)

      if (generation.current !== token) return

      try {
        const result = await getWishlistStatus(movieId, status.userId)

        if (generation.current !== token) return

        setStatus(result)
        onChange?.(result)

      } catch {
        if (generation.current !== token) return
        setStatus(null)
      }

      if (generation.current === token) {
        setError(true)
      }

    } finally {
      lock.current = false

      if (generation.current === token) {
        setBusy(false)

        if (refreshPending.current) {
          refreshPending.current = false
          setRetry(v => v + 1)
        }
      }
    }
  }

  const wished = status?.wished === true
  const iconColor = wished ? activeColor : color

  return (
    <span
      onClick={e => e.stopPropagation()}
      style={{ display: 'inline-flex', flexShrink: 0 }}
    >
      <button
        type="button"
        aria-label={
          error
            ? '위시리스트 다시 시도'
            : wished
              ? '위시리스트에서 제거'
              : '위시리스트에 추가'
        }
        aria-pressed={wished}
        aria-busy={busy}
        disabled={disabled || busy || (!status && !error)}
        onClick={toggle}
        title={error ? '다시 시도해 주세요' : undefined}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: iconOnly ? 32 : 'auto',
          gap: 4,
          flexShrink: 0,
          minHeight: compact ? 0 : 32,
          padding: iconOnly ? 0 : '0 2px',
          border: 0,
          outlineOffset: 3,
          background: 'transparent',
          color,
          opacity: busy || disabled || !status ? 0.5 : 1,
          cursor: disabled || busy ? 'default' : 'pointer',
          fontSize,
          fontWeight: 600,
          lineHeight: compact ? 1.5 : 1.2,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          WebkitTapHighlightColor: 'transparent'
        }}
      >
        <svg
          width={iconOnly ? 18 : '1em'}
          height={iconOnly ? 18 : '1em'}
          viewBox="0 0 24 24"
          fill={wished ? iconColor : 'none'}
          stroke={iconColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          onAnimationEnd={() => setAnimate(false)}
          style={{
            flexShrink: 0,
            animation: animate
              ? 'wishlistBookmarkPop 280ms ease-out'
              : 'none',
            transition: 'fill 150ms ease, stroke 150ms ease'
          }}
        >
          <path d="M6 3 H18 V21 L12 17 L6 21 Z" />
        </svg>
        {!iconOnly && <span>위시리스트</span>}


      </button>

      {limitOpen && createPortal(
        <dialog
          ref={limitDialog}
          className="wishlist-limit-dialog"
          aria-label="위시리스트 안내"
          onClick={e => e.stopPropagation()}
          onCancel={e => {
            e.preventDefault()
            closeLimit(e)
          }}
        >
          <div className="wishlist-limit-title">
            위시리스트가 가득 찼습니다.
          </div>

          <div className="wishlist-limit-message">
            최대 60편까지 등록할 수 있습니다.
            <br />
            위시리스트를 정리해 주세요.
          </div>

          <button
            type="button"
            className="wishlist-limit-confirm"
            onClick={closeLimit}
          >
            확인
          </button>
        </dialog>,
        document.body
      )}

      <style jsx>{`
        @keyframes wishlistBookmarkPop {
          0%   { transform: scale(1); }
          45%  { transform: scale(1.22); }
          75%  { transform: scale(0.95); }
          100% { transform: scale(1); }
        }

        @media (prefers-reduced-motion: reduce) {
          svg {
            animation: none !important;
          }
        }
      `}</style>
    </span>
  )
}
