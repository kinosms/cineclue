'use client'

import { Capacitor } from '@capacitor/core'
import { useState, useRef } from 'react'
import {
  canOpenOttTitle,
  openOttTitle,
  openOttStore
} from '../library/ottLauncher'
import { playSound } from '../library/audioManager'
import './OttPopup.css'

const detailProviders = new Set(['netflix', 'disneyplus'])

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


export function useOttPopup() {
  const [ottPopup, setOttPopup] = useState(null)
  const [ottBusy, setOttBusy] = useState(false)
  const ottLock = useRef(false)

  function requestOtt(provider, movie) {
    if (ottLock.current) return

    playSound('click')

    if (!Capacitor.isNativePlatform()) {
      setOttPopup({
        provider, movie, mode: 'error',
        message: '씨네클루 앱에서 이용할 수 있습니다.'
      })
      return
    }

    if (!canOpenOttTitle(
      provider.provider,
      provider.provider_content_id,
      movie?.tmdb_media_type
    )) {
      setOttPopup({
        provider, movie, mode: 'error',
        message: '작품 바로가기 기능을 준비 중입니다.'
      })
      return
    }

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
        message: detailProviders.has(provider.provider)
          ? '해당 작품을 열 수 없습니다.'
          : '해당 OTT 앱을 열 수 없습니다.'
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

  function resetOtt() {
    if (!ottLock.current) setOttPopup(null)
  }

  return { requestOtt, dismissOtt, resetOtt, ottPopup, ottBusy, confirmOtt }
}

export function OttPopup({ ottPopup, ottBusy, dismissOtt, confirmOtt, fullscreen = false }) {
  return (
    <>
{ottPopup && (
        <div
          className="wl-ott-popup-backdrop"
          style={fullscreen ? { position: 'fixed', zIndex: 10000 } : undefined}
          onClick={e => e.stopPropagation()}
        >
          <div
            className="wl-ott-popup"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="wl-ott-popup-title"
          >
            <img
              className="wl-ott-popup-logo"
              src={
                providerLogos[ottPopup.provider.provider]
              }
              alt=""
            />

            <div
              id="wl-ott-popup-title"
              className="wl-ott-popup-title"
            >
              {ottPopup.mode === 'confirm'
                ? `${providerNames[ottPopup.provider.provider]} ${detailProviders.has(ottPopup.provider.provider) ? '영화 상세 페이지' : '앱'}로 이동하시겠습니까?`
                : ottPopup.mode === 'store'
                  ? '앱스토어로 이동하시겠습니까?'
                  : ottPopup.message}
            </div>

            {ottPopup.mode === 'confirm' && (
              <div className="wl-ott-popup-message">
                {detailProviders.has(ottPopup.provider.provider)
                  ? '영화 보고 다시 오세요!'
                  : ottPopup.movie?.title
                    ? `앱에서 ‘${ottPopup.movie.title}’을 검색해 주세요.`
                    : '앱에서 영화 제목을 검색해 주세요.'}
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
    </>
  )
}
