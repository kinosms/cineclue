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
  activeColor = '#ef4444',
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
            ? '찜하기 다시 시도'
            : wished
              ? '찜하기 해제'
              : '찜하기'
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
          width: 32,
          flexShrink: 0,
          minHeight: 32,
          padding: 0,
          border: 0,
          outlineOffset: 3,
          background: 'transparent',
          color,
          opacity: busy || disabled || !status ? 0.5 : 1,
          cursor: disabled || busy ? 'default' : 'pointer',
          fontSize: '0.78rem',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          WebkitTapHighlightColor: 'transparent'
        }}
      >
        <svg
          width="24"
          height="24"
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
              ? 'wishlistHeartPop 280ms ease-out'
              : 'none',
            transition: 'fill 150ms ease, stroke 150ms ease'
          }}
        >
          <path d="
            M12 21
            C10.8 20.2 2 14.5 2 8.8
            C2 5.1 4.5 3 7.4 3
            C9.5 3 11.1 4.1 12 5.8
            C12.9 4.1 14.5 3 16.6 3
            C19.5 3 22 5.1 22 8.8
            C22 14.5 13.2 20.2 12 21
            Z
          " />
        </svg>


      </button>

      {limitOpen && createPortal(
        <dialog
          ref={limitDialog}
          className="wishlist-limit-dialog"
          aria-label="비디오 대여목록 안내"
          onClick={e => e.stopPropagation()}
          onCancel={e => {
            e.preventDefault()
            closeLimit(e)
          }}
        >
          <div className="wishlist-limit-title">
            비디오 대여목록이 가득 찼습니다.
          </div>

          <div className="wishlist-limit-message">
            최대 60편까지 찜할 수 있습니다.
            <br />
            비디오 대여목록을 정리해 주세요.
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
        @keyframes wishlistHeartPop {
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
