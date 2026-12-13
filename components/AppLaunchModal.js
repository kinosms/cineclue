'use client'
import { createPortal } from 'react-dom'
import { useState } from 'react'
import { Capacitor } from '@capacitor/core'

const ANDROID_STORE = 'https://play.google.com/store/apps/details?id=com.cineclue.app'
// Set the exact App Store product URL after public release.
const IOS_STORE = process.env.NEXT_PUBLIC_CINECLUE_IOS_STORE_URL || ''
const STORAGE_KEY = 'cineclue_app_prompt_until'

export function getMobileWebPlatform() {
  if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return null
  const ua = navigator.userAgent || ''
  if (/Android/i.test(ua)) return 'android'
  if (/iPhone|iPod|iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  return null
}

export default function AppLaunchModal({ platform, onDismiss }) {
  const [hideSevenDays, setHideSevenDays] = useState(false)
  const [notice, setNotice] = useState('')
  const remember = () => {
    if (hideSevenDays) {
      try { localStorage.setItem(STORAGE_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000)) } catch {}
    }
  }
  const openApp = () => {
    const url = platform === 'android' ? ANDROID_STORE : IOS_STORE
    if (!url) { setNotice('iOS 앱은 출시 준비 중이에요. 웹으로 이용해 주세요.'); return }
    remember()
    window.location.assign(url)
  }
  const button = { width: '100%', minHeight: 46, borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer' }
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,.68)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, boxSizing: 'border-box', touchAction: 'none' }}>
      <section role="dialog" aria-modal="true" aria-labelledby="app-launch-title" style={{ width: '100%', maxWidth: 290, boxSizing: 'border-box', padding: '24px 20px 18px', borderRadius: 18, background: 'transparent', border: 'none', color: '#fff', textAlign: 'center' }}>
        <div style={{ fontSize: 25, fontWeight: 900, color: '#fff', marginBottom: 12 }}>CineClue</div>
        <div id="app-launch-title" style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>씨네클루를 어떻게 즐기시겠어요?</div>
        <button type="button" autoFocus onClick={openApp} style={{ ...button, background: 'transparent', border: '1.5px solid #fff', color: '#fff' }}>앱으로 이용하기</button>
        <button type="button" onClick={() => { remember(); onDismiss() }} style={{ ...button, marginTop: 9, background: 'transparent', border: '1.5px solid #fff', color: '#fff' }}>웹으로 이용하기</button>
        {notice && <div role="status" style={{ fontSize: 12, marginTop: 10, lineHeight: 1.5 }}>{notice}</div>}
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 16, minHeight: 32, fontSize: 13, color: '#fff', cursor: 'pointer' }}>
          <input type="checkbox" checked={hideSevenDays} onChange={e => setHideSevenDays(e.target.checked)} style={{ width: 17, height: 17, accentColor: '#fff' }} />7일간 보지 않기
        </label>
      </section>
    </div>
  )
}

export const APP_ONLY_MODES = ['horror','hk','sf','action','romance','comedy']
export function AppRequiredModal({ onDismiss }) {
  const platform = getMobileWebPlatform()
  if (typeof document === 'undefined' || Capacitor.isNativePlatform()) return null
  const url = platform === 'android' ? ANDROID_STORE : IOS_STORE
  const button = { width:'100%', minHeight:46, borderRadius:10, fontSize:15, fontWeight:700, cursor:'pointer', background:'transparent', border:'1.5px solid #fff', color:'#fff' }
  return createPortal(<div style={{position:'fixed',inset:0,zIndex:2147483646,background:'rgba(0,0,0,.78)',display:'flex',alignItems:'center',justifyContent:'center',padding:20,touchAction:'none'}}>
    <section role="dialog" aria-modal="true" aria-label="씨네클루 앱 이용 안내" style={{width:'100%',maxWidth:310,padding:20,color:'#fff',textAlign:'center',boxSizing:'border-box'}}>
      <div style={{fontSize:20,fontWeight:900,marginBottom:16}}>씨네클루 앱에서 이용해주세요</div>
      
      {platform && url ? <button type="button" style={button} onClick={()=>window.location.assign(url)}>앱 설치하기</button> : <p style={{fontSize:14,lineHeight:1.7}}>앱스토어와 플레이스토어에서 <br / >‘씨네클루’를 검색해주세요.</p>}
      <button type="button" style={{...button,marginTop:24}} onClick={onDismiss}>{platform && url ? '닫기' : '확인'}</button>
    </section>
  </div>,document.body)
}
