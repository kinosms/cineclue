'use client'

import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { AppLauncher } from '@capacitor/app-launcher'

export default function ForceUpdateModal() {
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')

  async function openStore() {
    if (opening) return

    setOpening(true)
    setError('')

    try {
      const platform = Capacitor.getPlatform()

      const url = platform === 'ios'
        ? 'itms-apps://itunes.apple.com/app/id6843188705'
        : 'market://details?id=com.cineclue.app'

      const result = await AppLauncher.openUrl({ url })

      if (!result.completed) {
        throw new Error('Store unavailable')
      }
    } catch {
      setError('스토어를 열 수 없습니다. 다시 시도해 주세요.')
    } finally {
      setOpening(false)
    }
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="force-update-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0,0,0,.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        boxSizing: 'border-box',
        touchAction: 'none'
      }}
    >
      <div style={{
        width: '100%',
        maxWidth: 320,
        background: '#f8f1e3',
        color: '#33271b',
        border: '2px solid #c6a15d',
        borderRadius: 18,
        padding: '26px 22px 22px',
        textAlign: 'center',
        wordBreak: 'keep-all',
        boxSizing: 'border-box'
      }}>
        <h2
          id="force-update-title"
          style={{
            fontSize: 18,
            lineHeight: 1.5,
            margin: '0 0 16px'
          }}
        >
          새로운 버전이 출시되었습니다.
        </h2>

        <p style={{
          fontSize: 13,
          lineHeight: 1.8,
          margin: '0 0 22px'
        }}>
          원활한 게임 이용을 위해<br />
          최신 버전으로 업데이트해 주세요.
        </p>

        <button
          type="button"
          disabled={opening}
          onClick={openStore}
          style={{
            width: '100%',
            minHeight: 46,
            padding: 12,
            fontSize: 14,
            border: 0,
            borderRadius: 8,
            background: '#a77920',
            color: '#fff',
            fontWeight: 700
          }}
        >
          {opening ? '스토어 연결 중...' : '업데이트하기'}
        </button>

        {error && (
          <p role="status" style={{
            fontSize: 12,
            lineHeight: 1.5,
            color: '#a33',
            marginBottom: 0
          }}>
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
