'use client'

import { useState, useEffect } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import IntroScreen from './IntroScreen'
import ForceUpdateModal from './ForceUpdateModal'
import { checkAppUpdatePolicy } from '../library/appUpdatePolicy'

export default function AppVersionGate({ children }) {
  const [status, setStatus] = useState('checking')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let disposed = false

    async function check() {
      setStatus('checking')

      try {
        const result = await checkAppUpdatePolicy()

        if (disposed) return

        console.log('[AppUpdatePolicy]', result)

        setStatus(result.required ? 'required' : 'allowed')
      } catch (error) {
        if (disposed) return

        console.warn('[AppUpdatePolicy]', error)
        setStatus('error')
      }
    }

    void check()

    return () => {
      disposed = true
    }
  }, [attempt])

  useEffect(() => {
    if (
      Capacitor.getPlatform() !== 'android' ||
      status === 'allowed'
    ) return

    let disposed = false
    let listener

    App.addListener('backButton', () => {}).then(handle => {
      if (disposed) {
        void handle.remove()
      } else {
        listener = handle
      }
    }).catch(console.warn)

    return () => {
      disposed = true
      if (listener) void listener.remove()
    }
  }, [status])

  if (status === 'allowed') return children

  return (
    <>
      <div inert="" aria-hidden="true">
        <IntroScreen
          onEnter={() => {}}
          enableSocialLogin={false}
          authUser={null}
          authChecked={false}
          progress={0}
          ready={false}
          onStart={() => {}}
          onLogin={() => {}}
          isAuthLoading={false}
          isEntering={false}
        />
      </div>

      {status === 'required' && <ForceUpdateModal />}

      {status === 'error' && (
        <div role="alertdialog" aria-modal="true" style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2147483647,
          background: 'rgba(0,0,0,.78)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24
        }}>
          <div style={{
            width: '100%',
            maxWidth: 320,
            background: '#f8f1e3',
            color: '#33271b',
            border: '2px solid #c6a15d',
            borderRadius: 18,
            padding: 22,
            textAlign: 'center',
            boxSizing: 'border-box'
          }}>
            <h2 style={{fontSize: 18}}>
              연결을 확인해 주세요.
            </h2>
            <p style={{fontSize: 13, lineHeight: 1.8}}>
              앱 버전 정보를 확인할 수 없습니다.<br/>
              잠시 후 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => setAttempt(prev => prev + 1)}
              style={{
                width: '100%',
                minHeight: 46,
                border: 0,
                borderRadius: 8,
                background: '#a77920',
                color: '#fff',
                fontWeight: 700
              }}
            >
              다시 시도
            </button>
          </div>
        </div>
      )}
    </>
  )
}
