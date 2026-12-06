'use client'
import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { playSound } from '../library/audioManager'

export default function ReportConfirmModal({ message, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  const confirm = async () => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    playSound('click')
    try { await onConfirm() }
    catch (e) {
      setError(e?.message?.includes('REPORT_TARGET_NOT_FOUND') ? '닉네임이 변경되었거나 사용자가 없습니다.' : '신고에 실패했습니다. 다시 시도해 주세요.')
    } finally { lock.current = false; setBusy(false) }
  }
  const cancel = () => { if (!lock.current) { playSound('click'); onCancel() } }
  const button = {flex:1,minWidth:0,height:34,borderRadius:6,fontSize:13,fontWeight:700,cursor:busy?'default':'pointer'}
  if (typeof document === 'undefined') return null
  return createPortal(
    <div onClick={cancel} style={{position:'fixed',inset:0,zIndex:2147483000,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(0,0,0,.48)',padding:16,boxSizing:'border-box'}}>
      <div role="alertdialog" aria-modal="true" aria-label={message} onClick={e=>e.stopPropagation()} style={{width:250,maxWidth:'100%',boxSizing:'border-box',padding:16,border:'1px solid #a58a60',borderRadius:12,background:'#fff5df',color:'#3d3021',boxShadow:'0 5px 20px #0005',textAlign:'center'}}>
        <div style={{fontSize:13,fontWeight:700,lineHeight:1.5,wordBreak:'keep-all'}}>{message}</div>
        {error && <div role="alert" style={{fontSize:11,color:'#a52b20',marginTop:8}}>{error}</div>}
        <div style={{display:'flex',gap:8,marginTop:14}}>
          <button type="button" disabled={busy} onClick={cancel} style={{...button,border:'1px solid #bca783',background:'#f4e7cf',color:'#604a31'}}>취소</button>
          <button type="button" disabled={busy} onClick={confirm} style={{...button,border:'1px solid #80551f',background:'#80551f',color:'#fff5df'}}>{busy?'처리 중…':'확인'}</button>
        </div>
      </div>
    </div>, document.body)
}
