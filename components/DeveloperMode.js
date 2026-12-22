'use client'
import { useState, useRef, useEffect } from 'react'
import QuizScreen from './QuizScreen'
import { playSound } from '../library/audioManager'
const noop = () => {}
export default function DeveloperMode({supabase, MODES, normalize, AppLayout, CharacterSpinner, CharAvatar, selChar, users, lives, currentUser, onClose}) {
  const [query,setQuery] = useState(''), [results,setResults] = useState([]), [movie,setMovie] = useState(null)
  const [grade,setGrade] = useState('all'), [entry,setEntry] = useState('question'), [test,setTest] = useState(null)
  const [busy,setBusy] = useState(false), [error,setError] = useState('')
  const [answered,setAnswered] = useState(false), [sh,setSh] = useState(1), [choice,setChoice] = useState(null)
  const [progress,setProgress] = useState(0), [showSynopsis,setShowSynopsis] = useState(false)
  const scrollRef = useRef(null), inputRef = useRef(null), alive = useRef(true)
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  useEffect(()=>{if(!test || answered) return; const start=Date.now(); const t=setInterval(()=>setProgress(Math.min(100,(Date.now()-start)/150)),100); return()=>clearInterval(t)},[test,answered,sh])
  async function search(e) {
    e.preventDefault(); if(busy || !query.trim()) return; setBusy(true);setError('');setMovie(null);setResults([])
    try {const {data,error}=await supabase.rpc('cineclue_developer_search',{p_query:query.trim()});if(error)throw error;if(alive.current){setResults(data||[]);if(!data?.length)setError('검색 결과가 없습니다.')}}catch(e){if(alive.current)setError(e.message)}finally{if(alive.current)setBusy(false)}
  }
  async function start(){
    if(!movie||busy)return;setBusy(true);setError('')
    try {
      const {data:m,error}=await supabase.from('movies').select('*,hints(*)').eq('id',movie.id).single();if(error)throw error
      const hints=(m.hints||[]).filter(h=>h.is_active!==false).sort((a,b)=>a.hint_level-b.hint_level);if(hints.length!==5||hints.some((h,i)=>h.hint_level!==i+1))throw Error('활성 힌트 1~5단계를 확인해주세요.')
      const {data:others,error:err}=await supabase.from('movies').select('title').neq('id',m.id).eq('final_genre',m.final_genre||'드라마').limit(60);if(err)throw err
      const accepted=new Set([m.title,...(m.answers||[])].map(normalize)); const wrong=[...new Set((others||[]).map(x=>x.title))].filter(x=>x&&!accepted.has(normalize(x))).sort(()=>Math.random()-.5).slice(0,3);if(wrong.length<3)throw Error('객관식 후보가 부족합니다.')
      const choices=[m.title,...wrong].sort(()=>Math.random()-.5)
      const credits=m.tmdb_credits||{crew:[{job:'Director',name:m.director||'-'}],cast:(m.cast||'').split(/\s*[·,]\s*/).filter(Boolean).map(name=>({name}))}
      if(!alive.current)return;setSh(1);setChoice(null);setProgress(0);setShowSynopsis(false);setAnswered(entry==='answer');setTest({...m,credits,hintsArr:hints.map(h=>h.hint_text),choices,youtubeKey:null})
    }catch(e){if(alive.current)setError(e.message)}finally{if(alive.current)setBusy(false)}
  }
  const closeTest=()=>{setTest(null);setAnswered(false)}
  const box={position:'fixed',inset:0,zIndex:100000,background:'#f8f1e3',overflow:'auto',color:'#33271b'}
  if(test)return <div style={box}><QuizScreen developerMode onDeveloperClose={closeTest} loading={false} pool={[test]} qi={0} MODES={MODES} selGrade={grade} getPts={()=>Math.round(100*(1-(sh-1)*.2))} mode="normal" comboStreak={0} isFlashing={false} setIsFlashing={noop} CharacterSpinner={CharacterSpinner} AppLayout={AppLayout} CharAvatar={CharAvatar} selChar={selChar} users={users||[]} lives={lives??20} lifeDelta={null} quizMode="objective" sh={sh} fb="" fbt={answered?'ok':''} scrollRef={scrollRef} inputRef={inputRef} currentUser={currentUser} answered={answered} wrongCount={0} input="" setInput={noop} suggestions={[]} setSuggestions={noop} selectedSuggestion={-1} setSelectedSuggestion={noop} allMovies={[]} submit={c=>{if(!answered&&normalize(c)===normalize(test.title)){setChoice(c);setAnswered(true);playSound('correct')}}} nextH={()=>{setProgress(0);setSh(v=>Math.min(5,v+1))}} nextQ={closeTest} doSkip={noop} choices={test.choices} selectedChoice={choice} setSelectedChoice={noop} lockChoice={false} progress={progress} buttonActive={false} showSynopsis={showSynopsis} setShowSynopsis={setShowSynopsis} setTrailerKey={noop} showSpinner={false} normalize={normalize} questionReady={true} /></div>
  return <div style={box}><div style={{maxWidth:480,
margin:'auto',
padding:20,
paddingTop:'calc(20px + env(safe-area-inset-top, 0px))',
paddingBottom:'calc(20px + env(safe-area-inset-bottom, 0px))',
boxSizing:'border-box',
display:'grid',
gap:16}}><header style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><strong>개발자 모드</strong><button
type="button"
onClick={onClose}
aria-label="닫기"
style={{
minWidth:44,
minHeight:44,
fontSize:28,
lineHeight:1,
background:'transparent',
border:0,
color:'#33271b',
cursor:'pointer'
}}>×</button></header><form onSubmit={search} style={{display:'flex',gap:8}}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="영화 제목 또는 Movie ID" style={{flex:1,minWidth:0,padding:10}}/><button disabled={busy}>검색</button></form><div style={{maxHeight:220,overflow:'auto'}}>{results.map(m=><button key={m.id} onClick={()=>setMovie(m)} style={{display:'block',width:'100%',padding:10,background:movie?.id===m.id?'#efc775':'#fff',border:'1px solid #d9c7a4'}}>{m.title} ({m.year}) · {m.id}</button>)}</div><label>게임 모드 <select value={grade} onChange={e=>setGrade(e.target.value)}>{MODES.map(m=><option key={m.key} value={m.key}>{m.label}</option>)}</select></label><div>진입 화면<br/><label><input type="radio" checked={entry==='question'} onChange={()=>setEntry('question')}/> 문제 화면</label><br/><label><input type="radio" checked={entry==='answer'} onChange={()=>setEntry('answer')}/> 정답 화면</label></div>{error&&<div role="alert">{error}</div>}<button disabled={!movie||busy} onClick={start} style={{padding:14,background:'#a77920',color:'#fff',border:0,borderRadius:8,opacity:(!movie||busy) ? .5 : 1}}>{busy?'불러오는 중…':'테스트 시작'}</button></div></div>
}
