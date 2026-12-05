'use client'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '../library/audioManager'

function Magnifier() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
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
  const request = useRef(null)
  const reset = () => { clearTimeout(noticeTimer.current); setNotice(''); request.current?.abort(); request.current = null; setExpanded(false); setQuery(''); setSelected(null); setBusy(false); setError(''); setHighlight(-1) }
  useEffect(() => { if (!active) reset() }, [active])
  useEffect(() => () => { request.current?.abort(); clearTimeout(noticeTimer.current) }, [])
  useEffect(() => {
    if (!expanded) return
    const outside = e => { if (!root.current?.contains(e.target) && !busy) reset() }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [expanded, busy])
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
  const suggestions = [...starts.sort(sort), ...includes.sort(sort)].slice(0,5)
  function choose(movie) { setSelected(movie); setQuery(movie.title); setHighlight(-1); input.current?.focus() }
  async function search() {
    if (request.current) return
    if (!query.trim()) { input.current?.blur(); reset(); return }
    if (notice) return
    const movie = selected || catalog?.find(m => normalize(m.title) === keyword)
    if (!movie) {
      setNotice(catalog ? '포스터가 없습니다' : '영화 목록을 준비 중입니다')
      clearTimeout(noticeTimer.current)
      noticeTimer.current = setTimeout(() => { setNotice(''); input.current?.focus() }, 1500)
      return
    }
    playSound('click'); input.current?.blur(); setBusy(true); setError('')
    const controller = new AbortController(); request.current = controller
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      await onOpenMovie(movie.id, controller.signal)
      if (controller.signal.aborted) throw new Error('timeout')
      if (request.current === controller) reset()
    } catch { if (request.current === controller) setError('영화 정보를 불러오지 못했어요. 다시 시도해 주세요.') }
    finally { clearTimeout(timer); if (request.current === controller) { request.current = null; setBusy(false) } }
  }
  return <div ref={root} onClick={()=>{if(!expanded){setExpanded(true);input.current?.focus()}}} style={{position:'relative',minWidth:0,width:expanded?'calc(100% - 62px)':24,transition:'width .22s ease',flexShrink:0}}>
    <div style={{height:22,boxSizing:'border-box',borderRadius:999,border:'1px solid #22262C',background:'#fff',boxShadow:'0 2px 4px #0004',display:'flex',alignItems:'center',overflow:'hidden',padding:expanded?'0 8px':'0 1px',gap:expanded?4:0}}>
      <input ref={input} value={notice || query} readOnly={!expanded || !!notice} disabled={busy} placeholder={expanded?'영화를 검색하면 포스터를 볼 수 있어요':''} aria-label="영화 제목" enterKeyHint="search" autoComplete="off" onFocus={()=>{if(!expanded){setExpanded(true);if(!catalog)setRetryCatalog(v=>v+1)}}} onChange={e=>{setQuery(e.target.value);setSelected(null);setHighlight(-1);setError('')}} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Escape'){input.current?.blur();reset()}else if(e.key==='ArrowDown'){e.preventDefault();setHighlight(v=>Math.min(v+1,suggestions.length-1))}else if(e.key==='ArrowUp'){e.preventDefault();setHighlight(v=>Math.max(0,v-1))}else if(e.key==='Enter'){e.preventDefault();if(suggestions[highlight])choose(suggestions[highlight]);else search()}}} style={{minWidth:0,width:0,flex:expanded?1:0,height:20,boxSizing:'border-box',border:0,borderRadius:999,outline:0,padding:expanded?'0 2px':0,fontSize:10,color:notice?'#a33':'#222',background:'transparent',transition:'padding .22s ease',cursor:expanded?'text':'pointer'}}/>
      <button type="button" aria-label={expanded?(query.trim()?'검색':'검색창 닫기'):'영화 검색 열기'} disabled={busy} onClick={()=>{if(expanded){search();return}playSound('click');setExpanded(true);if(!catalog)setRetryCatalog(v=>v+1);input.current?.focus()}} style={{width:20,height:20,flexShrink:0,border:0,background:'transparent',color:'#22262C',display:'grid',placeItems:'center',padding:0,cursor:'pointer'}}><Magnifier/></button>
    </div>
    {expanded && !busy && !notice && (suggestions.length>0 || error) && <div style={{position:'absolute',top:26,left:0,right:0,background:'#fff',border:'1px solid #ddd',borderRadius:10,boxShadow:'0 6px 18px #0003',overflow:'hidden',zIndex:60}}>{error ? <div style={{padding:10,fontSize:12,color:'#555'}}>{error}</div> : suggestions.length ? suggestions.map((movie,i)=><button key={movie.id} onClick={()=>choose(movie)} style={{display:'block',width:'100%',textAlign:'left',padding:'10px 12px',fontSize:13,border:0,borderBottom:'1px solid #eee',background:highlight===i?'#e8e4ef':'#fff',color:'#222'}}>{movie.title}{movie.year ? ` (${movie.year})` : ''}</button>) : <div style={{padding:10,fontSize:12,color:'#555'}}>검색 결과가 없어요.</div>}</div>}
    {busy && <div role="status" style={{position:'fixed',inset:0,zIndex:1000,background:'#0008',display:'grid',placeItems:'center',color:'#fff',fontSize:16,fontWeight:600}}>Loading...</div>}
  </div>
}
