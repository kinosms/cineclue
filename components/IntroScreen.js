'use client'
import { useEffect } from 'react'

export default function IntroScreen({ onEnter, progress = 0, ready = false }) {

  useEffect(() => {

    if (ready) {

      onEnter()

    }

  }, [ready, onEnter])

  return (
    <div style={{position:'fixed', inset:0, background:'#FFFFFF', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'#241532', padding:24, boxSizing:'border-box', textAlign:'center'}}>
      <img

  src="/intro_icon.webp"

  alt="Cine Clue"

  fetchPriority="high"

  style={{

    width: 'min(36vw, 150px)',

    height: 'auto',

    aspectRatio: '1 / 1',

    objectFit: 'contain',

    borderRadius: '22%',

    background: 'transparent'

  }}

/>
      <div style={{fontSize:'clamp(30px, 9vw, 44px)', fontWeight:900, letterSpacing:2, color:'#241532', marginTop:22}}>Cine Clue</div>

<div style={{
  fontSize: 15,
  fontWeight: 400,
  color: '#777777',
  letterSpacing: '0.5px',
  marginTop: 4,
  lineHeight: 1.5,
  whiteSpace: 'nowrap'
}}>
  얼마나 많은 영화를 기억하고 있나요?
</div>

<div style={{width:'min(76vw, 300px)', height:84, marginTop:26, display:'flex', flexDirection:'column', justifyContent:'center'}}>
  <div style={{
  width: 'min(76vw, 300px)',
  height: 84,
  marginTop: 26,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center'
}}>
  <div
    role="progressbar"
    aria-label="게임 준비"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={progress}
    style={{
      height: 10,
      background: '#EAEAEA',
      borderRadius: 10,
      overflow: 'hidden'
    }}
  >
    <div style={{
      height: '100%',
      width: `${progress}%`,
      background: 'linear-gradient(90deg,#8055ee,#ffd580)',
      borderRadius: 10,
      transition: 'width .2s ease'
    }} />
  </div>

  <div style={{
    fontSize: 14,
    fontWeight: 700,
    color: '#333333',
    marginTop: 10
  }}>
    {progress}%
  </div>

  <div style={{
    fontSize: 12,
    color: '#666666',
    marginTop: 6
  }}>
    게임 준비 중입니다...
  </div>
</div>
      </div>
      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <span style={{ fontSize: 11, color: '#666666' }}>Movie data from</span>
        <img src="/tmdb.webp" alt="TMDB (The Movie Database)" style={{ width: 90, maxWidth: '30vw', height: 'auto', objectFit: 'contain', display: 'block' }} />
      </div>
    </div>
  )
}
