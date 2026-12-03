'use client'
import { createPortal } from 'react-dom'
export default function NetworkOverlay({ children }) {
  if (typeof document === 'undefined') return null
  return createPortal(<div role="alert" aria-live="assertive" style={{position:'fixed',inset:0,zIndex:2147483647,background:'rgba(0,0,0,.7)',display:'flex',alignItems:'center',justifyContent:'center',touchAction:'none',overscrollBehavior:'contain'}}>{children || <div style={{color:'#fff',fontSize:17,fontWeight:600,lineHeight:1.7,textAlign:'center',whiteSpace:'pre-line',textShadow:'0 1px 3px #000'}}>{'통신 상태가 불안정합니다.\n잠시만 기다려 주세요.'}</div>}</div>,document.body)
}
