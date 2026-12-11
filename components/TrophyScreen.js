'use client'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '../library/audioManager'

export function trophyCount(rows) {
  return rows.reduce((n,m) => n + (m.completed ? Number(m.trophy_reward || 0) : 0), 0)
}

const number = n => n.toLocaleString('ko-KR')
function Placeholder() {
  return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 13h22v14H5zM5 13 3 7l22-5 2 6zM9 6l5 5M17 4l5 5M5 18h22" /></svg>
}
export default function TrophyScreen({ onClose, rows = [], alertMissionIds = [], totalTrophies, status, onRetry,
  supabase, authUser, showMovieCard, setMovieCard, setMovieCardFlipped,
  setShowMovieCard, fetchWatchProviders, setWatchProviders, trailerKey }) {
  const closeRef = useRef(null)
  const requestRef = useRef(null)
  const [opening, setOpening] = useState(null)
  const [cardError, setCardError] = useState(false)
  useEffect(() => { closeRef.current?.focus(); return () => { requestRef.current?.abort(); requestRef.current = null } }, [])
  useEffect(() => {
    const key = e => { if (e.key === 'Escape' && !showMovieCard && !trailerKey) onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose, showMovieCard, trailerKey])

  useEffect(() => {
    if (!showMovieCard && opening === null && requestRef.current) {
      requestRef.current.abort()
      requestRef.current = null
    }
  }, [showMovieCard, opening])

  const movieCache = useRef(new Map())
  useEffect(() => {
    if (status !== 'ready' || !authUser?.id) return
    const controller = new AbortController()
    const ids = [...new Set(rows.flatMap(m => m.slots.filter(s => s.owned).map(s => s.movie_id)))]
    const seen = new Set()
    const cache = new Map()
    movieCache.current = cache
    const warm = async urls => {
      let cursor = 0
      const queue = urls.filter(url => url && !seen.has(url) && seen.add(url))
      await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
        while (!controller.signal.aborted && cursor < queue.length) {
          const url = queue[cursor++]
          await new Promise(resolve => {
            const img = new Image()
            const done = () => {
              clearTimeout(timer)
              controller.signal.removeEventListener('abort', done)
              img.onload = img.onerror = null
              resolve()
            }
            const timer = setTimeout(done, 8000)
            controller.signal.addEventListener('abort', done, { once: true })
            img.onload = img.onerror = done
            img.src = url
          })
        }
      }))
    }
    const timer = setTimeout(async () => {
      try {
        const movies = []
        for (let i = 0; i < ids.length && !controller.signal.aborted; i += 50) {
          const { data, error } = await supabase.from('collections')
            .select('movie_id,movie_data').eq('user_id', String(authUser.id))
            .in('movie_id', ids.slice(i, i + 50)).abortSignal(controller.signal)
          if (error || controller.signal.aborted) break
          for (const row of data || []) {
            if (!row.movie_data) continue
            cache.set(String(row.movie_id), row.movie_data)
            movies.push(row.movie_data)
          }
        }
        await warm(movies.map(m => m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : '/no_poster.webp'))
        await warm(movies.map(m => m.backdrop_path ? `https://image.tmdb.org/t/p/w780${m.backdrop_path}` : null))
      } catch { /* Optional preload; click still uses normal lookup. */ }
    }, 150)
    return () => { clearTimeout(timer); controller.abort(); movieCache.current = new Map() }
  }, [rows, status, authUser?.id, supabase])

  async function openPoster(slot) {
    if (!slot?.owned || !authUser?.id || requestRef.current) return
    playSound('click')
    const controller = new AbortController()
    requestRef.current = controller
    setOpening(slot.movie_id)
    setCardError(false)
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      let movie = movieCache.current.get(String(slot.movie_id))
      if (!movie) {
        const { data, error } = await supabase.from('collections')
          .select('movie_data').eq('user_id', String(authUser.id))
          .eq('movie_id', slot.movie_id).limit(1).maybeSingle().abortSignal(controller.signal)
        if (error || !data?.movie_data) throw error || new Error('Missing movie data')
        movie = data.movie_data
      }
      if (controller.signal.aborted) throw new Error('Card timeout')
      clearTimeout(timer)
      setWatchProviders([])
      setMovieCard(movie)
      setMovieCardFlipped(false)
      setShowMovieCard(true)
      setOpening(null)
      const providers = await fetchWatchProviders(movie.tmdb_id || movie.tmdbId,
        movie.tmdb_media_type || movie.media_type || 'movie', controller.signal)
      if (!controller.signal.aborted) setWatchProviders(providers)
    } catch (error) {
      if (requestRef.current === controller) setCardError(true)
    } finally {
      clearTimeout(timer)
      if (requestRef.current === controller) {
        requestRef.current = null
        setOpening(null)
      }
    }
  }
  // In-progress → completed movies → not started → completed attendance.
  const missionGroup = m => {
    if (m.completed === true) return m.mission_type === 'attendance' ? 3 : 1
    return Number(m.current_count || 0) > 0 || Number(m.progress_percent || 0) > 0 ? 0 : 2
  }
  const missionProgress = m => {
    const target = Number(m.required_count || 0)
    return target > 0 ? Number(m.current_count || 0) / target : Number(m.progress_percent || 0) / 100
  }
  const missions = rows
    .map((m, index) => ({...m, registrationIndex: index, posters: m.slots.map(s => s.owned ? (s.poster_path || '/no_poster.webp') : null)}))
    .sort((a, b) => {
      const group = missionGroup(a) - missionGroup(b)
      if (group !== 0) return group
      if (missionGroup(a) === 0) {
        const progress = missionProgress(b) - missionProgress(a)
        if (progress !== 0) return progress
      }
      if (a.sort_order != null && b.sort_order != null) {
        const order = Number(a.sort_order) - Number(b.sort_order)
        if (order !== 0) return order
      }
      return a.registrationIndex - b.registrationIndex
    })
  const earned = Number(totalTrophies ?? trophyCount(rows))
  const collected = missions.reduce((n,m)=>n+m.slots.filter(s=>s.owned).length,0)
  const total = missions.reduce((n,m)=>n+m.slots.length,0)
  return <div className="trophy-overlay" role="dialog" aria-modal="true" aria-label="트로피">
    <style>{`
      .trophy-overlay{position:fixed;inset:0;z-index:100;display:flex;justify-content:center;background:#151a24;color:#f1f2f5}
      .trophy-panel{width:100%;max-width:480px;height:100dvh;display:flex;flex-direction:column;box-sizing:border-box;background:linear-gradient(145deg,#1b202c,#111722);overflow:hidden}
      .trophy-top{padding: max(10px,env(safe-area-inset-top)) 16px 12px;flex-shrink:0;border-bottom:1px solid #ffffff26}
      .trophy-close{display:flex;justify-content:flex-end}
      .trophy-close button{display:flex;align-items:center;justify-content:center;padding:0;width:32px;height:32px;border-radius:50%;border:1px solid #aeb4c0;background:transparent;color:#e5e7ed;font-size:23px;line-height:1;cursor:pointer}
      .trophy-stats{display:grid;grid-template-columns:1fr 1fr;margin:12px 0 5px}
      .trophy-stat{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;font-weight:600}
      .trophy-stat+ .trophy-stat{border-left:1px solid #ffffff26}
      .trophy-stat img{width:32px;height:32px;object-fit:contain}
      .trophy-value{font-size:19px;font-weight:700;margin-top:3px}.trophy-value span{font-size:14px;color:#aeb5c3;font-weight:400}
      .trophy-preview{font-size:10px;color:#aeb5c3;text-align:center;margin-top:9px}
      .trophy-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 12px env(safe-area-inset-bottom)}
      .trophy-row{display:flex;flex-direction:column;gap:10px;align-items:stretch;padding:16px 3px;border-bottom:1px solid #ffffff20}
      .trophy-row.complete{background:#ffffff05}
      .trophy-mission-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
      .trophy-mission-copy{min-width:0;flex:1}
      .trophy-mission-status{flex:none;display:flex;flex-direction:column;align-items:flex-end}
      .trophy-title{font-size:13px;font-weight:700;line-height:1.35;word-break:keep-all}
      .trophy-new-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#FF3B30;margin-left:6px;vertical-align:middle;box-shadow:0 0 4px rgba(255,59,48,.5)}
      .trophy-description{font-size:10px;color:#b7bdc9;line-height:1.45;margin-top:5px;word-break:keep-all;white-space:pre-line}
      .trophy-progress{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:10px;color:#c3c8d4;white-space:nowrap}
      .trophy-track{width:45px;height:4px;background:#ffffff1c;border-radius:4px;overflow:hidden}.trophy-fill{height:100%;background:#a69bd4;border-radius:4px}
      .trophy-row.complete .trophy-fill{background:#69E89B}
      .trophy-done{font-size:10px;color:#69E89B;margin-top:5px;font-weight:600}
      .trophy-posters{display:flex;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 0;min-width:0}.trophy-posters::-webkit-scrollbar{display:none}
      .trophy-slot{width:clamp(72px,24vw,108px);aspect-ratio:2/3;flex:none;position:relative;background:#2b323e;border-radius:3px;overflow:hidden;display:grid;place-items:center;color:#626c7b}
      button.trophy-slot{padding:0;border:0;cursor:pointer}button.trophy-slot:disabled{cursor:wait}button.trophy-slot:focus-visible{outline:2px solid #a69bd4;outline-offset:-2px}
      .trophy-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#171c25}
    `}</style>
    <div className="trophy-panel">
      <header className="trophy-top">
        <div className="trophy-close">

          <button ref={closeRef} aria-label="닫기"

            onClick={()=>{playSound('click');onClose()}}>

            <svg

              width="16"

              height="16"

              viewBox="0 0 24 24"

              fill="none"

              stroke="currentColor"

              strokeWidth="2"

              strokeLinecap="round"

              style={{display:'block'}}

            >

              <path d="M6 6L18 18M18 6L6 18"/>

            </svg>

          </button>

        </div>
        <div className="trophy-stats">
          <div className="trophy-stat"><img src="/icons/trophy.webp" alt=""/><div>획득 트로피<div className="trophy-value">{status === 'ready' ? number(earned) : '–'}</div></div></div>
          <div className="trophy-stat"><img src="/icons/collection.webp" alt=""/><div>수집한 포스터<div className="trophy-value">{status === 'ready' ? number(collected) : '–'} <span>/ {total}</span></div></div></div>
        </div>
        
      </header>
      <div className="trophy-list">
        {cardError && <p role="alert" style={{fontSize:12,textAlign:"center"}}>포스터 정보를 불러오지 못했습니다. 다시 눌러 주세요.</p>}
        {status !== 'ready' ? <div style={{padding:24,textAlign:'center',fontSize:13}}>{status === 'error' ? <><p>수집 현황을 불러오지 못했습니다.</p><button onClick={onRetry}>다시 시도</button></> : '수집 현황을 불러오는 중...'}</div> : missions.map(m=>{const complete=m.completed === true; const target=Number(m.required_count || 0); const count=complete ? target : Number(m.current_count || 0);return <section key={m.id} className={'trophy-row'+(complete?' complete':'')}>
          <div className="trophy-mission-head"><div className="trophy-mission-copy"><div className="trophy-title">{m.title}{alertMissionIds.includes(String(m.id)) && <span className="trophy-new-dot" role="img" aria-label="새 미션 또는 진행 변경"/>}</div><div className="trophy-description">{m.description}</div></div><div className="trophy-mission-status"><div className="trophy-progress"><div className="trophy-track" role="progressbar" aria-label={m.title} aria-valuemin={0} aria-valuemax={target} aria-valuenow={count}><div className="trophy-fill" style={{width:`${complete ? 100 : Number(m.progress_percent || 0)}%`}}/></div>{count} / {target}</div><div style={{display:"flex",alignItems:"center",gap:0,marginTop:5,fontSize:12,color:"#f4d18a"}}><img src="/icons/trophy_score.webp" alt="트로피" style={{width:19,height:19,objectFit:"contain"}}/>× {m.trophy_reward}</div>{complete&&<div className="trophy-done">완료</div>}</div></div>
          {m.mission_type === "attendance" && <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{Array.from({length:target},(_,i)=><span key={i} style={{padding:"5px 8px",borderRadius:5,background:i<count?"#285b45":"#2b323e",color:i<count?"#a6f6c4":"#aeb5c3",fontSize:11}}>{i+1}일{i<count?" ✓":""}</span>)}</div>}
          {m.mission_type === "movie_set" && m.posters.some(Boolean) && (

            <div className="trophy-posters" tabIndex={0} aria-label={`${m.title} 포스터`}>

              {m.posters.map((path,i) => path ? (
                <button key={i} type="button" className="trophy-slot" aria-label={`${i+1}번 포스터 상세 보기`} disabled={opening !== null} onClick={() => openPoster(m.slots[i])}>
                  <Placeholder/><img src={path === '/no_poster.webp' ? path : `https://image.tmdb.org/t/p/w185${path}`} alt={`${m.title} ${i+1}번`} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>
                  {opening === m.slots[i].movie_id && <span style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#0009',color:'#fff',fontSize:11}}>불러오는 중</span>}
                </button>
              ) : <div key={i} className="trophy-slot" aria-label={`${i+1}번 포스터 미획득`}><Placeholder/></div>)}

            </div>

          )}
        </section>})}
      </div>
    </div>
  </div>
}
