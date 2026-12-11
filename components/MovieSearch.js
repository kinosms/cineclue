'use client'
import { useEffect, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { trackEvent } from '../library/analytics'
import { playSound } from '../library/audioManager'

const Keyboard = registerPlugin('Keyboard')
const isIOS = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios'

function Magnifier() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
}
export default function MovieSearch({ supabase, normalize, onOpenMovie, active }) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [highlight, setHighlight] = useState(-1)
  const [retryCatalog, setRetryCatalog] = useState(0)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef(null)
  const input = useRef(null)
  const root = useRef(null)
  const suggestionList = useRef(null)
  useEffect(() => {
    const el = suggestionList.current
    if (!el) return
    let lastY = 0
    const start = e => { lastY = e.touches[0].clientY }
    const move = e => {
      if (e.touches.length !== 1) return
      const y = e.touches[0].clientY
      const dy = y - lastY
      lastY = y
      const atTop = el.scrollTop <= 0
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1
      if ((dy > 0 && atTop) || (dy < 0 && atBottom)) {
        if (e.cancelable) e.preventDefault()
      }
      e.stopPropagation()
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
    }
  })
  const request = useRef(null)
  const nativeUnlock = useRef(null)
  const nativeLocked = useRef(false)
  function lockNativeScroll() {
    if (!isIOS()) return
    clearTimeout(nativeUnlock.current)
    nativeLocked.current = true
    void Keyboard.setScroll({ isDisabled: true }).catch(() => {})
  }
  function dismissKeyboard() {
    input.current?.blur()
    if (!isIOS() || !nativeLocked.current) return
    void Keyboard.hide().catch(() => {})
    clearTimeout(nativeUnlock.current)
    nativeUnlock.current = setTimeout(() => {
      nativeLocked.current = false
      void Keyboard.setScroll({ isDisabled: false }).catch(() => {})
    }, 500)
  }
  const reset = () => { dismissKeyboard(); clearTimeout(noticeTimer.current); setNotice(''); request.current?.abort(); request.current = null; setExpanded(false); setQuery(''); setSelected(null); setBusy(false); setError(''); setHighlight(-1) }
  const openSearch = () => {
    lockNativeScroll()
    clearTimeout(noticeTimer.current)
    setNotice(''); setQuery(''); setSelected(null); setHighlight(-1); setError('')
    setExpanded(true)
    if (!catalog) setRetryCatalog(v => v + 1)
  }
  useEffect(() => { if (!active) reset() }, [active])
  useEffect(() => () => { request.current?.abort(); clearTimeout(noticeTimer.current); dismissKeyboard() }, [])
  useEffect(() => {
    if (!expanded || !active) return
    const html = document.documentElement
    html.classList.add('movie-search-open')
    const inModes = target => target instanceof Element && !!target.closest('[data-movie-mode-area]')
    const outside = e => {
      if (!root.current?.contains(e.target) && !inModes(e.target) && !busy) reset()
    }
    // Keep search open until the mode click is consumed, not just pointerdown.
    const modeClick = e => {
      if (!inModes(e.target)) return
      e.preventDefault(); e.stopPropagation(); reset()
    }
    const stopPageScroll = e => {
      if (!suggestionList.current?.contains(e.target) && e.cancelable) e.preventDefault()
    }
    // Consume the entire first touch on a mode, including a swipe.
    const modeTouch = e => {
      if (!inModes(e.target)) return
      if (e.cancelable) e.preventDefault()
      e.stopPropagation()
      reset()
    }
    document.addEventListener('touchstart', modeTouch, { capture: true, passive: false })
    document.addEventListener('pointerdown', outside)
    document.addEventListener('click', modeClick, true)
    document.addEventListener('touchmove', stopPageScroll, { passive: false })
    document.addEventListener('wheel', stopPageScroll, { passive: false })
    return () => {
      html.classList.remove('movie-search-open')
      document.removeEventListener('touchstart', modeTouch, true)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('click', modeClick, true)
      document.removeEventListener('touchmove', stopPageScroll)
      document.removeEventListener('wheel', stopPageScroll)
    }
  }, [expanded, busy, active])
  useEffect(() => {
    if (!active || catalog || !supabase) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const rows = []
        for (let offset = 0; ; offset += 1000) {
          const {data, error} = await supabase.from('movies').select('id,title').order('id').range(offset, offset+999).abortSignal(controller.signal)
          if (error) throw error
          if (controller.signal.aborted) return
          rows.push(...data)
          if (data.length < 1000) break
        }
        setCatalog(rows)
      } catch { if (!controller.signal.aborted) setError('영화 목록을 불러오지 못했어요. 다시 열어 주세요.') }
    }
    load()
    return () => controller.abort()
  }, [active, catalog, supabase, retryCatalog])
  const keyword = normalize(query)
  const starts = [], includes = []
  if (expanded && !selected && keyword && catalog) {
    for (const movie of catalog) {
      const titles = [normalize(movie.title)]
      if (titles.some(t => t.startsWith(keyword))) starts.push(movie)
      else if (titles.some(t => t.includes(keyword))) includes.push(movie)
    }
  }
  const sort = (a,b) => String(a.title || '').localeCompare(String(b.title || ''))
  const suggestions = [...starts.sort(sort), ...includes.sort(sort)].slice(0, 100)
  useEffect(() => {
    if (suggestionList.current) suggestionList.current.scrollTop = 0
  }, [query])
  useEffect(() => {
    if (highlight < 0) return
    const el = suggestionList.current
    const row = el?.children[highlight]
    if (!row) return
    if (row.offsetTop < el.scrollTop) el.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = row.offsetTop + row.offsetHeight - el.clientHeight
  }, [highlight])
  function choose(movie) { setSelected(movie); setQuery(movie.title); setHighlight(-1); input.current?.focus() }
  async function search() {
    if (request.current) return
    if (!query.trim()) { input.current?.blur(); reset(); return }
    if (notice) return
    trackEvent('movie_search', {source:'home'})
    const movie = selected || catalog?.find(m => normalize(m.title) === keyword)
    if (!movie) {
      setNotice(catalog ? '포스터가 없습니다' : '영화 목록을 준비 중입니다')
      clearTimeout(noticeTimer.current)
      noticeTimer.current = setTimeout(() => { setNotice(''); setQuery(''); setSelected(null); setHighlight(-1); input.current?.focus() }, 1500)
      return
    }
    playSound('click'); input.current?.blur(); setBusy(true); setError('')
    const controller = new AbortController(); request.current = controller
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      await onOpenMovie(movie.id, controller.signal)
      if (controller.signal.aborted) throw new Error('timeout')
      if (request.current === controller) reset()
    } catch { if (request.current === controller) { setQuery(''); setSelected(null); setHighlight(-1); setError('영화 정보를 불러오지 못했어요. 다시 시도해 주세요.') } }
    finally { clearTimeout(timer); if (request.current === controller) { request.current = null; setBusy(false) } }
  }
  return <div ref={root} onClick={()=>{if(!expanded){openSearch();input.current?.focus()}}} style={{position:'relative',minWidth:0,width:expanded?'calc(100% - 78px)':34,transition:'width .22s ease',flexShrink:0}}>
    <style>{`
      html.movie-search-open, html.movie-search-open body,
      html.movie-search-open .app-inner {
        overflow: hidden !important;
        overscroll-behavior: none !important;
      }
      html.movie-search-open [data-movie-mode-area] { overflow: hidden !important; }
      html.native-ios input.movie-search-input { font-size: 16px !important; }
    `}</style>
    <div style={{height:34,boxSizing:'border-box',borderRadius:999,border:'1px solid #22262C',background:'#fff',boxShadow:'0 2px 4px #0004',display:'flex',alignItems:'center',overflow:'hidden',padding:expanded?'0 8px':'0 1px',gap:expanded?4:0}}>
      <input ref={input} value={notice || query} readOnly={!expanded || !!notice} disabled={busy} placeholder={expanded?'영화 제목을 입력하세요.':''} className="movie-search-input"

aria-label="영화 제목" enterKeyHint="search" autoComplete="off" onFocus={()=>{lockNativeScroll();if(!expanded)openSearch()}} onChange={e=>{setQuery(e.target.value);setSelected(null);setHighlight(-1);setError('')}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){input.current?.blur();reset()}else if(e.key==='ArrowDown'){e.preventDefault();setHighlight(v=>Math.min(v+1,suggestions.length-1))}else if(e.key==='ArrowUp'){e.preventDefault();setHighlight(v=>Math.max(0,v-1))}else if(e.key==='Enter'){e.preventDefault();if(suggestions[highlight])choose(suggestions[highlight]);else search()}}} style={{minWidth:0,width:0,flex:expanded?1:0,height:32,boxSizing:'border-box',border:0,borderRadius:999,outline:0,padding:expanded?'0 2px':0,fontSize:12,color:notice?'#a33':'#222',background:'transparent',transition:'padding .22s ease',cursor:expanded?'text':'pointer'}}/>
      <button type="button" aria-label={expanded?(query.trim()?'검색':'검색창 닫기'):'영화 검색 열기'} disabled={busy} onClick={e=>{e.stopPropagation();if(expanded){search();return}playSound('click');openSearch();input.current?.focus()}} style={{width:30,height:32,flexShrink:0,border:0,background:'transparent',color:'#22262C',display:'grid',placeItems:'center',padding:0,cursor:'pointer'}}><Magnifier/></button>
    </div>
    {expanded && !busy && !notice && (suggestions.length>0 || error) && <div ref={suggestionList} style={{position:'absolute',top:38,left:0,right:0,background:'#fff',border:'1px solid #ddd',borderRadius:10,boxShadow:'0 6px 18px #0003',maxHeight:182,overflowY:'auto',overflowX:'hidden',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch',touchAction:'pan-y',zIndex:60}}>{error ? <div style={{padding:10,fontSize:12,color:'#555'}}>{error}</div> : suggestions.length ? suggestions.map((movie,i)=><button key={movie.id} onClick={()=>choose(movie)} style={{display:'block',width:'100%',textAlign:'left',height:36,boxSizing:'border-box',padding:'0 12px',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',fontSize:13,border:0,borderBottom:'1px solid #eee',background:highlight===i?'#e8e4ef':'#fff',color:'#222'}}>{movie.title}{movie.year ? ` (${movie.year})` : ''}</button>) : <div style={{padding:10,fontSize:12,color:'#555'}}>검색 결과가 없어요.</div>}</div>}
    {busy && <div role="status" style={{position:'fixed',inset:0,zIndex:1000,background:'#0008',display:'grid',placeItems:'center',color:'#fff',fontSize:16,fontWeight:600}}>Loading...</div>}
  </div>
}
