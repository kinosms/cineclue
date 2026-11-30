'use client'
import { playSound } from '../library/audioManager'

export default function IntroScreen({ onEnter, progress = 0, ready = false }) {
  return (
    <div style={{position:'fixed', inset:0, background:'radial-gradient(ellipse at 50% 38%, #201344 0%, #090a20 48%, #05060e 85%)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'#fff', padding:24, boxSizing:'border-box', textAlign:'center'}}>
      <img

  src="/intro_icon.webp"

  alt="Cine Clue"

  fetchPriority="high"

  style={{

    width: 'min(48vw, 200px)',

    height: 'auto',

    aspectRatio: '1 / 1',

    objectFit: 'contain',

    borderRadius: '22%',

    background: 'transparent'

  }}

/>
      <div style={{fontSize:'clamp(30px, 9vw, 44px)', fontWeight:900, letterSpacing:2, color:'#FFD580', marginTop:22}}>Cine Clue</div>

<div style={{
  fontSize: 15,
  fontWeight: 400,
  color: '#B8B3CC',
  letterSpacing: '0.5px',
  marginTop: 4,
  lineHeight: 1.5,
  whiteSpace: 'nowrap'
}}>
  얼마나 많은 영화를 기억하고 있나요?
</div>

<div style={{width:'min(76vw, 300px)', height:84, marginTop:26, display:'flex', flexDirection:'column', justifyContent:'center'}}>{ready ? (
          <button onClick={() => { playSound('click'); onEnter() }} style={{height:48, width:'100%', border:'1px solid #ffe0a0', borderRadius:12, background:'linear-gradient(110deg,#f6cf76,#dba340)', color:'#241532', fontSize:17, fontWeight:800, cursor:'pointer', animation:'introEnter .35s ease both'}}>들어가기</button>
        ) : (
          <>
            <div role="progressbar" aria-label="게임 준비" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} style={{height:10, background:'#302744', borderRadius:10, overflow:'hidden'}}>
              <div style={{height:'100%', width:`${progress}%`, background:'linear-gradient(90deg,#8055ee,#ffd580)', borderRadius:10, transition:'width .2s ease'}} />
            </div>
            <div style={{fontSize:14, fontWeight:700, marginTop:10}}>{progress}%</div>
            <div style={{fontSize:12, color:'#b9aecb', marginTop:6}}>게임 준비 중입니다...</div>
          </>
        )}
      </div>
      <style jsx>{`@keyframes introEnter { from {opacity:0} to {opacity:1} }`}</style>
    </div>
  )
}
