'use client'
import {posterSrc,fallbackPoster,enrichPosters} from '../../library/posters'
import PosterImage from '../../components/PosterImage'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { irisNavigate, irisReveal } from '../../library/videoShopTransition'
import { playSound, playBgm, stopBgm, setBgmEnabled, setSfxEnabled, pauseAudioForBackground, preloadWorldcupAudio, stopSound } from '../../library/audioManager'
import { supabase } from '../../library/supabase'
import { GENRES, PERIODS, TOURNAMENT_SIZE, posterUrl, newRound, advance } from './worldcupUtils'
import { trackEvent } from '../../library/analytics'
import './CineWorldCup.css'
import { AppRequiredModal } from '../../components/AppLaunchModal'

const GENRE_DETAILS = {
  drama_romance: '드라마 · 로맨스',
  action: 'SF액션 · 판타지액션 · 액션코미디 포함',
  comedy: '액션코미디 포함',
  horror: 'SF공포 · 판타지공포 포함',
  sf_fantasy: 'SF·판타지의 액션·공포 등 포함',
  thriller: '미스터리 · 스릴러',
}

const ROUND_DESCRIPTIONS=['64편 중 32편을 선정합니다','32편 중 16편을 선정합니다','16편 중 8편을 선정합니다','준결승에 진출할 4편을 선정합니다','결승에 진출할 2편을 선정합니다','당신의 최고의 영화를 선정합니다']
const ROUND_LABELS = ['64강','32강','16강','8강','4강','결승']

function preload(movie, cache) {
  const url=posterSrc(movie)
  if(cache.has(url)) return cache.get(url)
  const promise=new Promise((resolve,reject)=>{
    const img=new Image()
    const timer=setTimeout(()=>reject(new Error('포스터 응답 시간이 초과되었습니다.')),12000)
    img.onload=async()=>{try { if(img.decode) await img.decode(); resolve(img) } catch(e){reject(e)} finally{clearTimeout(timer)}}
    img.onerror=()=>{if(fallbackPoster(img,movie))return;clearTimeout(timer);reject(new Error('포스터를 불러오지 못했습니다.'))}
    img.src=url
  }).catch(e=>{cache.delete(url);throw e})
  cache.set(url,promise)
  return promise
}
function Poster({movie, side, disabled, onClick, onImpact}) {
  return <button type="button" className={`cw-movie cw-${side}`} disabled={disabled} onClick={onClick} onAnimationEnd={e=>{if(e.target===e.currentTarget&&e.animationName==='cw-hard-slam')onImpact?.()}}>
    <div className="cw-poster"><PosterImage movie={movie} alt={`${movie.title} 포스터`} draggable={false}/></div>
    <strong>{movie.title}</strong>
    <small>{[
      movie.year,
      movie.country?.split(/[,，/·;|]+/)[0]?.trim()
    ].filter(Boolean).join(' · ')}</small>
  </button>
}
export default function CineWorldCup(){
  const router=useRouter()
  const [access,setAccess]=useState('checking')
  const [recommendation,setRecommendation]=useState(null)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    let cancelled=false
    irisReveal()
    const webOnly=!Capacitor.isNativePlatform()
    if(webOnly&&!sessionStorage.getItem('cineclue:worldcup:recommendation')){
      setAccess('app-required')
      return
    }
    async function check(){
      try{
        const {data:auth,error:authError}=await supabase.auth.getSession()
        if(authError)throw authError
        if(!auth?.session){if(!cancelled)setAccess('locked');return}
        const {data,error}=await supabase.rpc('cineclue_trophy_missions_v2')
        if(error)throw error
        if(!Array.isArray(data?.unlocked_modes))throw new Error('Invalid mission data')
        if(cancelled)return

        let entry=null
        try{
          const raw=sessionStorage.getItem('cineclue:worldcup:recommendation')
          if(raw)entry=JSON.parse(raw)
          sessionStorage.removeItem('cineclue:worldcup:recommendation')
        }catch{}

        if(entry?.id &&
           GENRES.some(g=>g.key===entry.genre) &&
           PERIODS.some(p=>p.key===entry.period)){
          setRecommendation(entry)
          setAccess('allowed')
        }else{
          setAccess(webOnly?'app-required':data.unlocked_modes.includes('worldcup')?'allowed':'locked')
        }
      }catch{if(!cancelled)setAccess('error')}
    }
    check()
    return()=>{cancelled=true}
  },[retry])
  if(access==='app-required') return <AppRequiredModal onDismiss={()=>irisNavigate(router,'/')} />
   if(access==='allowed')return <WorldCupGame recommendation={recommendation}/>
  return <div className="cw-shop-frame"><main className="cw-shell cw-selection-shell"><section className="cw-stage" style={{display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center',gap:16,padding:24,textAlign:'center'}}>
    <h1>씨네월드컵</h1>
    <p role="status">{access==='checking'?'미션 정보를 확인 중입니다.':access==='error'?'미션 정보를 불러오지 못했습니다.':'영화 포스터 50장을 수집하면 씨네월드컵이 열립니다.'}</p>
    {access==='error'&&<button className="cw-start" onClick={()=>{setAccess('checking');setRetry(x=>x+1)}}>다시 시도</button>}
    <button className="cw-start" onClick={()=>{playSound('click');irisNavigate(router,'/')}}>메인 화면으로</button>
  </section></main></div>
}

const TASTE_TITLES = [
  '영화 팬들의 대변인',
  '명작의 동반자',
  '취향의 공감자',
  '영화 이야기꾼',
  '대중 명작 애호가',
  '믿고 보는 영화 친구',
  '명작 속 탐험가',
  '열린 취향의 시네필',
  '취향의 조율자',
  '균형의 시네필',
  '개성 있는 영화 팬',
  '감각적인 선택가',
  '뜻밖의 발견자',
  '마음으로 보는 시네필',
  '숨은 매력 발굴가',
  '나만의 영화 큐레이터',
  '영화 보물 사냥꾼',
  '비밀의 영화 수집가',
  '미지의 영화 여행자',
  '독보적인 시네필'
]

const tasteBand=value=>
  19-Math.min(19,Math.max(0,Math.floor(value/5)))

const TASTE_MESSAGES = [
  '영화 팬들의 마음을 그대로 읽으셨군요!',
  '모두가 사랑하는 영화에는 역시 이유가 있죠.',
  '영화 팬들과 놀라울 만큼 취향이 통하시네요.',
  '많은 사람과 영화 이야기가 잘 통하겠어요.',
  '영화 팬들이 사랑하는 작품을 제대로 즐기시는군요.',
  '함께 영화를 고르면 실패할 일이 별로 없겠어요.',
  '대중적인 명작 속에서 자신만의 취향을 찾으셨네요.',
  '익숙한 명작도, 새로운 발견도 좋아하시는군요.',
  '공감과 개성 사이에서 멋진 선택을 하셨어요.',
  '모두의 명작과 나만의 명작을 고루 즐기시네요.',
  '익숙한 영화들 사이로 당신만의 취향이 보이네요.',
  '남들의 추천보다 자신의 감각을 조금 더 믿으시는군요.',
  '당신의 영화 목록에는 뜻밖의 발견이 숨어 있네요.',
  '유명한 영화보다 마음에 남는 영화를 고르시는군요.',
  '남들이 지나친 영화의 매력을 발견하는 분이군요.',
  '당신만의 영화 세계가 꽤 뚜렷하네요.',
  '비디오 가게 구석에서도 보물을 찾아낼 분이군요.',
  '당신의 영화 추천 목록이 무척 궁금해지네요.',
  '남들과는 전혀 다른 영화 여행을 즐기시는군요.',
  '주인장도 감탄할 만큼 독보적인 영화 취향이네요!'
]

function TasteResult({sessionId,ceremony,summary}){
  const [taste,setTaste]=useState(null)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  const [ready,setReady]=useState(false)

  useEffect(()=>{
    let cancelled=false
    setTaste(null);setFailed(false)
    async function load(){
      try{
        const {data,error}=await supabase.rpc(
          'cineclue_worldcup_taste',
          {p_session_id:sessionId}
        )
        if(error)throw error
        if(!Number.isInteger(data?.taste_index)
          ||data.taste_index<0||data.taste_index>100
          ||data.popular_movie_id==null
          ||data.unique_movie_id==null
          ||data.popular_movie_id===data.unique_movie_id)
          throw new Error('Invalid taste result')
        if(!cancelled)setTaste(data)
      }catch{
        if(!cancelled)setFailed(true)
      }
    }
    load()
    return()=>{cancelled=true}
  },[sessionId,retry])

  useEffect(()=>{
    setReady(false)
    if(!taste)return
    const reduced=window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    const timer=setTimeout(
      ()=>setReady(true),
      ceremony&&!reduced?5700:100
    )
    return()=>clearTimeout(timer)
  },[taste,ceremony])

  useEffect(()=>{
    const stage=document.querySelector('.cw-personal-result-shell .cw-result-stage')
    if(!stage)return
    const popular=stage.querySelector('.cw-rank[data-movie-id="'+taste?.popular_movie_id+'"]')
    const unique=stage.querySelector('.cw-rank[data-movie-id="'+taste?.unique_movie_id+'"]')
    if(ready&&taste){
      popular?.classList.add('cw-popular-pick')
      unique?.classList.add('cw-unique-pick')
    }
    return()=>{
      popular?.classList.remove('cw-popular-pick')
      unique?.classList.remove('cw-unique-pick')
    }
  },[ready,taste])

  const message=taste
    ?TASTE_MESSAGES[19-Math.min(19,Math.floor(taste.taste_index/5))]
    :''

  return <>
    <section className="cw-taste-slot cw-taste-header">
      {!ready?<div className="cw-taste-intro">
        <h1 className="cw-brand">씨네월드컵</h1>
        <p className="cw-topic">{summary}</p>
        {failed&&<button type="button" className="cw-taste-retry"
          onClick={()=>setRetry(x=>x+1)}>
          취향 분석 다시 시도
        </button>}
      </div>:<div className="cw-taste-reveal">
        <h2 className="cw-taste-question">
          당신의 영화 취향은?
        </h2>
        <strong className="cw-taste-title">
          {TASTE_TITLES[tasteBand(taste.taste_index)]}
        </strong>
        <p className="cw-taste-message cw-taste-ready">
          {message}
        </p>
      </div>}
    </section>

  </>
}

function WorldCupGame({recommendation=null}){
  const [directEntry,setDirectEntry]=useState(recommendation)
  const [trial,setTrial]=useState(false)
  const autoStarted=useRef(false)
  const analyticsVisited = useRef(false)
  useEffect(()=>{if(!analyticsVisited.current){analyticsVisited.current=true;trackEvent('worldcup_visit')}},[])
  const router=useRouter()
  const inactive=useRef(false), pausedAt=useRef(null), exiting=useRef(false)
  const gameAudio=useRef(null)
  const stopWorldcupSfx=()=>['posterImpact','roundStart','winnerReveal'].forEach(stopSound)
  const phaseRef=useRef('waiting')
  function exit(e, destination = '/'){
    e.preventDefault()
    if(exiting.current)return
    e.currentTarget.closest('.cw-stage')?.setAttribute('inert','')
    exiting.current=true;gameAudio.current=null;stopBgm();stopWorldcupSfx();run.current++;lock.current=true;clearTimeout(transition.current)
    playSound('click')
    try{if(Capacitor.isNativePlatform()&&localStorage.getItem('cineclue_vibration')!=='off')Haptics.impact({style:(Capacitor.getPlatform() === 'ios' ? ImpactStyle.Medium : ImpactStyle.Light)}).catch(()=>{})}catch{}
    document.activeElement?.blur()
    irisNavigate(router,destination)
  }
  useEffect(()=>{
    irisReveal();stopBgm();gameAudio.current='worldcupIntro';preloadWorldcupAudio()
    let disposed=false,nativeInactive=false,pageHidden=false,listener,stateChanged=false
    const sync=()=>{
      if(disposed)return
      const hidden=nativeInactive||pageHidden||document.hidden
      inactive.current=hidden
      if(hidden){
        pauseAudioForBackground()
        if(phaseRef.current==='play'&&pausedAt.current===null)pausedAt.current=performance.now()
      }else{
        if(pausedAt.current!==null){deadline.current+=performance.now()-pausedAt.current;pausedAt.current=null}
        if(gameAudio.current&&!exiting.current)playBgm(gameAudio.current,0.25)
      }
    }
    const hide=()=>{pageHidden=true;sync()},show=()=>{pageHidden=false;sync()}
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show)
    if(Capacitor.isNativePlatform()){
      nativeInactive=true
      App.addListener('appStateChange',({isActive})=>{stateChanged=true;nativeInactive=!isActive;sync()}).then(h=>{if(disposed)h.remove();else listener=h}).catch(()=>{if(!disposed){nativeInactive=false;sync()}})
      App.getState().then(({isActive})=>{if(!disposed&&!stateChanged){nativeInactive=!isActive;sync()}}).catch(()=>{if(!disposed&&!stateChanged){nativeInactive=false;sync()}})
    }
    const syncSettings=()=>{try{setBgmEnabled(localStorage.getItem('cineclue_bgm')!=='off');setSfxEnabled(localStorage.getItem('cineclue_sfx')!=='off')}catch{};sync()}
    window.addEventListener('storage',syncSettings)
    syncSettings()
    return()=>{disposed=true;gameAudio.current=null;window.removeEventListener('storage',syncSettings);listener?.remove();document.removeEventListener('visibilitychange',sync);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show);stopBgm();stopWorldcupSfx()}
  },[])
  const [genre,setGenre]=useState(recommendation?.genre||'all'), [period,setPeriod]=useState(recommendation?.period||'all')
  const [game,setGame]=useState(null), [loading,setLoading]=useState(false), [error,setError]=useState('')
  const [phase,setPhase]=useState('waiting'), [remaining,setRemaining]=useState(5000), [attempt,setAttempt]=useState(0)
  const [aggregate,setAggregate]=useState(null), [spinning,setSpinning]=useState(false), [saveAttempt,setSaveAttempt]=useState(0), [saveError,setSaveError]=useState('')
  const [ceremony,setCeremony]=useState(false)
  const [posterRatio,setPosterRatio]=useState(2/3)
  const [ranking,setRanking]=useState(null), [rankingOpen,setRankingOpen]=useState(false)
  const [rankingLoading,setRankingLoading]=useState(false)
  const [showPoints,setShowPoints]=useState(false), [scoreHelp,setScoreHelp]=useState(false)
  useEffect(()=>{
    setShowPoints(false)
    if(!rankingOpen||scoreHelp)return
    const timer=setInterval(()=>setShowPoints(v=>!v),3000)
    return()=>clearInterval(timer)
  },[rankingOpen,scoreHelp])
  const rankingReady=ranking?.genre===genre&&ranking?.period===period&&ranking.movies?.length>0
  useEffect(()=>{
    if(game)return
    let cancelled=false
    setRanking(null)
    async function fetchRanking(){
      try{
        const {data,error}=await supabase.rpc('cineclue_worldcup_ranking_v2',{p_genre:genre,p_period:period})
        if(error)throw error
        if(!cancelled&&data?.genre===genre&&data?.period===period&&Array.isArray(data.movies))setRanking(data)
      }catch{if(!cancelled)setRanking(null)}
    }
    fetchRanking()
    return()=>{cancelled=true}
  },[genre,period,game])
  const lastRound=useRef(null)
  const cache=useRef(new Map()), busy=useRef(false), lock=useRef(true), deadline=useRef(0), transition=useRef(null), run=useRef(0)
  const roundKey=game?`${game.sessionId}-${game.round}-${game.placementRank||0}`:''
  const roundLabel=game?.round===6?`${game.placementRank}${game.placementEnd===game.placementRank+1?'·':'~'}${game.placementEnd}위 결정전`:ROUND_LABELS[game?.round]
  const roundDescription=game?.round===6?`${game.placementRank}~${game.placementEnd}위 영화를 선정합니다`:ROUND_DESCRIPTIONS[game?.round]
  const summary=`나만의 ${period==='all'?'역대':PERIODS.find(p=>p.key===period).label}${genre==='all'?'':' '+GENRES.find(g=>g.key===genre).label} 영화 베스트`
  useEffect(()=>()=>{run.current++;clearTimeout(transition.current)},[])
  const rankingSummary=summary.replace(/^나만의 /,'')
  async function openRanking(){
    if(busy.current||exiting.current||!rankingReady)return
    busy.current=true;setRankingLoading(true);setError('')
    const token=++run.current
    try{
      await Promise.all(ranking.movies.slice(0,10).map(m=>preload(m,cache.current)))
      if(token===run.current&&!exiting.current)setRankingOpen(true)
    }catch(e){
      if(token===run.current&&!exiting.current)setError('랭킹 포스터를 불러오지 못했습니다. 다시 시도해 주세요.')
    }finally{
      if(token===run.current&&!exiting.current){busy.current=false;setRankingLoading(false)}
    }
  }
  async function start(){
    if(busy.current)return
    playSound('click')
    busy.current=true;setLoading(true);setError('');cache.current.clear()
    const token=++run.current
    try{
      const {data:auth,error:authError}=await supabase.auth.getSession()
      if(authError)throw authError
      if(!auth?.session)throw new Error('씨네클루 메인 화면에서 먼저 접속해 주세요.')
      const {data:mission,error:missionError}=await supabase.rpc('cineclue_trophy_missions_v2')
      if(missionError)throw missionError
      let data, sessionId

      if(directEntry){
        const {data:entry,error:entryError}=await supabase.rpc(
          'cineclue_recommendation_worldcup_start',{
            p_recommendation_id:directEntry.id,
            p_genre:genre,
            p_period:period,
            p_preview_only:!Capacitor.isNativePlatform()
          }
        )

        if(entryError){
          const messages={
            TRIAL_ALREADY_USED:'이미 이 추천영화의 맛보기를 이용했습니다.',
            RECOMMENDATION_NOT_ACTIVE:'추천영화가 변경되었습니다.',
            INSUFFICIENT_CANDIDATES:'월드컵 후보 영화가 부족합니다.',
            SESSION_NOT_ACTIVE:'활성 계정을 확인해 주세요.'
          }
          throw new Error(messages[entryError.message]||entryError.message)
        }

        data=entry.candidates
        sessionId=entry.session_id
        setTrial(entry.trial===true)

      }else{
        if(!Capacitor.isNativePlatform())
          throw new Error('앱에서 이용해 주세요.')
        if(!mission?.unlocked_modes?.includes('worldcup'))
          throw new Error('영화 포스터 50장을 수집하면 씨네월드컵이 열립니다.')

        const result=await supabase.rpc(
          'cineclue_worldcup_candidates_v2',{
            p_genre:genre,p_period:period
          }
        )
        if(result.error)throw result.error
        data=result.data
        sessionId=crypto.randomUUID()
        setTrial(false)
      }
      if(!Array.isArray(data)||data.length!==TOURNAMENT_SIZE||new Set(data.map(m=>m.movie_id)).size!==TOURNAMENT_SIZE||data.some(m=>!m.poster_path?.trim()))throw new Error('유효한 후보 영화 64편을 가져오지 못했습니다.')
      const enriched=await enrichPosters(supabase,data,'movie_id')
      const first=newRound(enriched,0,{original:enriched,sessionId,matches:[],eliminated:{}})
      await Promise.all(first.queue.slice(0,2).map(m=>preload(m,cache.current)))
      if(token!==run.current)return
      stopWorldcupSfx();gameAudio.current='worldcupBgm';if(!inactive.current)playBgm(gameAudio.current,0.25)
      trackEvent('worldcup_start',{roundId:first.sessionId,mode:genre,source:period,userId:auth.session.user.id})
      setAggregate(null);setCeremony(false);setSaveAttempt(0);setSaveError('');setPhase('waiting');setGame(first)
      setDirectEntry(null)
    }catch(e){if(token===run.current)setError(e.message||'영화를 불러오지 못했습니다.')}
    finally{if(token===run.current){busy.current=false;setLoading(false)}}
  }
  useEffect(()=>{
    if(!directEntry||autoStarted.current)return

    const timer=setTimeout(()=>{
      if(autoStarted.current||exiting.current)return
      autoStarted.current=true
      void start()
    },0)

    return()=>clearTimeout(timer)
  },[directEntry])

  useEffect(()=>{
    if(!game||game.champion)return
    let cancelled=false, intro, reveal
    lock.current=true;const announce=lastRound.current!==roundKey;setPhase(announce?'round':'waiting');setRemaining(5000);setError('')
    if(announce&&!inactive.current&&!exiting.current)playSound('roundStart',0.5)
    const token=run.current
    const announcement=announce?new Promise(resolve=>{reveal=setTimeout(resolve,1700)}):Promise.resolve()
    Promise.all([announcement,...game.queue.slice(0,2).map(m=>preload(m,cache.current))]).then(([,left,right])=>{
      if(cancelled||token!==run.current||exiting.current)return
      // Equal widths: crop vertically to the shorter width-scaled poster.
      setPosterRatio(Math.max(2/3,left.naturalWidth/left.naturalHeight,right.naturalWidth/right.naturalHeight))
      lastRound.current=roundKey;setPhase('intro')
      intro=setTimeout(()=>{if(cancelled||token!==run.current||exiting.current)return;deadline.current=performance.now()+5000;pausedAt.current=inactive.current?performance.now():null;phaseRef.current='play';lock.current=false;setPhase('play')},1100)
      game.queue.slice(2,8).forEach(m=>preload(m,cache.current).catch(()=>{}))
    }).catch(e=>{if(!cancelled&&token===run.current&&!exiting.current)setError(e.message)})
    return()=>{cancelled=true;clearTimeout(intro);clearTimeout(reveal)}
  },[game,attempt])
  function finish(choice){
    if(lock.current||!game||inactive.current||exiting.current)return
    lock.current=true;phaseRef.current='waiting';pausedAt.current=null
    const now=performance.now()
    const timedOut=choice===null||now>=deadline.current
    const elapsedMs=timedOut?5000:Math.max(0,Math.min(4999,Math.floor(5000-(deadline.current-now))))
    const winner=timedOut?(Math.random()<0.5?0:1):choice
    const token=run.current
    const valid=()=>token===run.current&&!exiting.current
    const showWinner=()=>{
      if(!valid())return
      setPhase(timedOut?(winner===0?'left-auto':'right-auto'):(winner===0?'left-win':'right-win'))
      transition.current=setTimeout(()=>{if(!valid())return;setPhase('waiting');setGame(g=>g?advance(g,winner,{elapsed_ms:elapsedMs,auto_selected:timedOut}):null)},850)
    }
    if(timedOut){setRemaining(0);setPhase('timeout');transition.current=setTimeout(showWinner,500)}
    else{playSound('click');showWinner()}
  }
  useEffect(()=>{
    if(phase!=='play')return
    const tick=()=>{if(inactive.current||exiting.current)return;const left=Math.max(0,deadline.current-performance.now());setRemaining(left);if(left<=0)finish(null)}
    const timer=setInterval(tick,50);tick()
    return()=>clearInterval(timer)
  },[phase,game])
  useEffect(()=>{
    if(!game?.champion)return
    gameAudio.current=null;stopBgm()
    let cancelled=false
    setSpinning(true);setCeremony(false);setSaveError('')
    const delay=new Promise(resolve=>setTimeout(resolve,2200))
    const save=async()=>{
      try{
        const {data,error}=await supabase.rpc('cineclue_worldcup_save',{p_id:game.sessionId,p_genre:genre,p_period:period,p_candidates:game.original.map(m=>m.movie_id),p_ranks:game.ranks.map(m=>m.movie_id),p_matches:game.matches})
        if(error)throw error
        trackEvent('worldcup_complete',{roundId:game.sessionId,mode:genre,source:period})
        if(!cancelled)setAggregate(data)
      }catch(e){if(!cancelled)setSaveError(e.message||'결과 저장 실패')}
      finally{await delay;if(!cancelled&&!exiting.current){setCeremony(saveAttempt===0);setSpinning(false)}}
    };save();return()=>{cancelled=true}
  },[game,saveAttempt])
  useEffect(()=>{
    if(!game?.champion||spinning||(!aggregate&&!saveError))return
    gameAudio.current='worldcupResult'
    if(!inactive.current&&!exiting.current)playBgm(gameAudio.current,0.25)
  },[game,spinning,aggregate,saveError])
  function reset(){gameAudio.current='worldcupIntro';stopBgm();stopWorldcupSfx();playSound('click');if(!inactive.current&&!exiting.current)playBgm(gameAudio.current,0.25);phaseRef.current='waiting';pausedAt.current=null;run.current++;clearTimeout(transition.current);lock.current=true;busy.current=false;lastRound.current=null;deadline.current=0;setGame(null);setLoading(false);setError('');setPhase('waiting');setRemaining(5000);setAttempt(0);setAggregate(null);setSpinning(false);setCeremony(false);setSaveAttempt(0);setSaveError('');cache.current.clear()}
  return <div className="cw-shop-frame"><main className={`cw-shell ${!game?(rankingOpen?'cw-result-shell cw-ranking-shell':'cw-selection-shell'):''} ${game?.champion?'cw-result-shell'+(!spinning&&(aggregate||saveError)?' cw-personal-result-shell':''):''} ${game&&!game.champion?`cw-game-shell ${game.round===5?'cw-final-shell':''}`:''}`}><section className={`cw-stage ${!game&&rankingOpen?`cw-result-stage cw-ranking-stage ${scoreHelp?'cw-help-open':''}`:game && !game.champion ? 'cw-playing cw-state-'+phase.replace('-auto','-win') : game?.champion?`cw-result-stage ${(spinning||(!aggregate&&!saveError))?'cw-spinning-stage':''} ${ceremony?'cw-ceremony':''}`:''}`}>
    {game?<>
      {game.champion?<>

        {(spinning||(!aggregate&&!saveError))?<div className="cw-spinner" role="status" aria-label="결과 집계 중"><div className="cw-spinner-wall">{Array.from({length:4},(_,row)=><div className="cw-spinner-lane" key={row} style={{"--lane":row}}>{game.original.filter((_,i)=>i%4===row).map(m=><PosterImage key={m.movie_id} movie={m} alt=""/>)}</div>)}</div></div>:<>

        <div className="cw-personal-toolbar">
          <button type="button"
            className="cw-personal-exit"
            disabled={loading}
            onClick={trial?e=>exit(e):reset}>
            나가기
          </button>
        </div>
        {!aggregate&&<header className="cw-result-header"><h1 className="cw-brand">씨네월드컵</h1><p className="cw-topic">{summary}</p></header>}
        {aggregate&&<TasteResult key={game.sessionId}
          sessionId={game.sessionId} ceremony={ceremony} summary={summary}/>}
        <div className="cw-results">{[[1,0,2],[3,4,5],[6,7,8,9]].map((row,i)=><div className={`cw-result-row ${i===0?'cw-podium':i===1?'cw-row-2':'cw-row-3'}`} key={i}>{row.map(n=>{const m=game.ranks[n];return m&&<article key={m.movie_id} data-movie-id={m.movie_id} className={`cw-rank cw-rank-${n+1}`} onAnimationEnd={e=>{if(n===0&&e.target===e.currentTarget&&e.animationName==='cw-champion-impact'&&!inactive.current&&!exiting.current)playSound('winnerReveal',0.65)}}><b className="cw-taste-rank-line">
          <span className="cw-original-rank">{n+1}위</span>
          <span className="cw-choice-label" aria-hidden="true"/>
        </b><div className="cw-result-poster"><PosterImage movie={m} alt={m.title}/></div><small>{m.title}</small></article>})}</div>)}</div>
        {saveError&&<><p className="cw-error">{saveError}</p><button className="cw-start" onClick={()=>setSaveAttempt(x=>x+1)}>저장 다시 시도</button></>}
        {error&&<p className="cw-error">{error}</p>}
</>}
      </>:<>
      <button type="button" className="cw-back cw-back-button" onClick={trial?e=>exit(e):reset}>{trial?'나가기':'선택 화면으로'}</button>
      <header className="cw-game-header"><small className="cw-brand">씨네월드컵</small><h1 className="cw-topic">{summary}</h1><p className="cw-match-number">{roundLabel} · {game.done+1}/{game.total}</p></header>
      <div className={`cw-clock ${remaining<=2000?'cw-urgent':''}`} style={{visibility:['waiting','round','intro'].includes(phase)?'hidden':'visible'}}><strong>{Math.ceil(remaining/1000)}</strong><div className="cw-track"><div style={{width:`${remaining/50}%`}}/></div></div>
      <div key={`${game.round}-${game.done}-${game.queue[0].movie_id}-${game.queue[1].movie_id}-${attempt}`} className={`cw-match cw-phase-${phase.replace('-auto','-win')}`} style={{"--cw-pair-ratio":posterRatio}}>
        {phase==='round'&&<div className={`cw-round-card cw-round-color-${game.round}`} role="status"><h2>{roundLabel}</h2><p>{roundDescription}</p></div>}
        {phase!=='waiting'&&phase!=='round'&&<><Poster movie={game.queue[0]} side="left" onImpact={()=>{if(!inactive.current&&!exiting.current)playSound('posterImpact',0.35)}} disabled={phase!=='play'} onClick={()=>finish(0)}/><span className="cw-vs">VS</span><Poster movie={game.queue[1]} side="right" onImpact={()=>{if(!inactive.current&&!exiting.current)playSound('posterImpact',0.35)}} disabled={phase!=='play'} onClick={()=>finish(1)}/></>}
        {phase.endsWith('-auto')&&<strong className="cw-auto-label">자동 선택</strong>}
        {phase==='timeout'&&<strong className="cw-timeout">TIME OVER</strong>}
      </div>
      {error&&<><p className="cw-error" role="alert">{error}</p><button className="cw-start" onClick={()=>setAttempt(a=>a+1)}>다시 시도</button></>}
      </>}
    </>:directEntry?<>
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',gap:16,padding:24,textAlign:'center'}}>
        <h1>씨네월드컵</h1>
        <div>
          <p style={{margin:'0 0 8px'}}>
            {error||'월드컵 준비 중…'}
          </p>

        </div>
        <button className="cw-start" onClick={e=>exit(e)}>메인 화면으로</button>
      </div>
    </>:rankingOpen? <>
      <div className="cw-ranking-toolbar"><button type="button" className="cw-back cw-back-button cw-ranking-back" onClick={()=>setRankingOpen(false)}>닫기</button><div className="cw-ranking-meta">
        <p className="cw-ranking-count">참여유저 : {ranking?.user_count??0}명</p>
        <button type="button" className="cw-ranking-info" aria-label="누적점수랭킹 점수 산정 기준" onClick={()=>setScoreHelp(true)}>
          <span>누적점수랭킹</span>
          <span className="cw-ranking-info-icon" aria-hidden="true">i</span>
        </button>
      </div></div><header className="cw-result-header"><h1 className="cw-brand">통합 랭킹 TOP 10</h1><p className="cw-topic">{rankingSummary}</p></header>
      <div className="cw-results">{[[1,0,2],[3,4,5],[6,7,8,9]].map((row,i)=><div className={`cw-result-row ${i===0?'cw-podium':i===1?'cw-row-2':'cw-row-3'}`} key={i}>{row.map(n=>{const m=ranking?.movies?.[n];return m&&<article key={m.movie_id} className={`cw-rank cw-rank-${m.ranking}`}><b className="cw-ranking-line">{m.rank_label}</b><div className="cw-result-poster"><PosterImage movie={m} alt={m.title}/></div><small className="cw-ranking-caption" title={m.title} key={showPoints?'points':'title'}>{showPoints?`${Number(m.points??0).toLocaleString('ko-KR')} P`:m.title}</small></article>})}</div>)}</div>
      {scoreHelp&&<div className="cw-score-overlay" onClick={()=>setScoreHelp(false)}>
        <div className="cw-score-wrap" role="dialog" aria-modal="true" aria-labelledby="cw-score-heading" onClick={e=>e.stopPropagation()}>
          <div className="cw-score-close-row">
            <button type="button" className="cw-score-close" aria-label="닫기" onClick={()=>setScoreHelp(false)}>×</button>
          </div>
          <section className="cw-score-dialog">
            <h2 id="cw-score-heading">점수 산정 기준</h2>
            <h3>순위 점수</h3>
            <div className="cw-score-grid">{[30,24,20,17,14,12,10,9,8,7].map((v,i)=><span key={i}>{i+1}위 <b>{v}P</b></span>)}</div>
            <h3>대결 상대 가산점</h3>
            <p>64강·32강 탈락 영화에 지급<br/>나를 이긴 영화의 최종 성적 기준</p>
            <div className="cw-score-grid">{[['우승',5],['준우승',4],['4강',3],['8강',2],['16강',1]].map(([label,v])=><span key={label}>{label} <b>+{v}P</b></span>)}</div>
            <h3>고민 시간 가산점</h3>
            <p>64강부터 결승까지 탈락 영화에 지급</p>
            <div className="cw-score-grid cw-score-time"><span>3초 미만 <b>0P</b></span><span>3~4초 미만 <b>+1P</b></span><span>4~5초 미만 <b>+2P</b></span></div>
            <p className="cw-score-footnote">순위 결정전은 가산점 지급 제외.<br/>자동 선택·시간 미기록은 시간 가산점 제외.</p>
          </section>
        </div>
      </div>}
    </>:<>
      <button type="button" className="cw-selection-exit cw-selection-shop" disabled={loading} aria-disabled={rankingLoading||undefined} onClick={e=>{if(!busy.current)exit(e,'/video-shop')}}>허리우드 비디오</button>
      <a className="cw-selection-exit" href="/" onClick={e=>{if(rankingLoading){e.preventDefault();return}exit(e)}} aria-disabled={rankingLoading||undefined} aria-label="월드컵 나가기">나가기</a>
      <header className="cw-selection-header"><h1>씨네월드컵</h1><p className="cw-selection-summary">{summary}</p><p className="cw-selection-question">당신의 인생 영화는?</p></header>
      <section aria-label="장르 선택"><h2>장르 선택</h2><div className="cw-grid cw-genre-grid">{GENRES.map(g=><button type="button" key={g.key} disabled={loading} aria-disabled={rankingLoading||undefined} aria-pressed={genre===g.key} onClick={()=>{if(busy.current)return;playSound('click');if(genre!==g.key){setRanking(null);setGenre(g.key)}}}><strong>{g.label}</strong>{GENRE_DETAILS[g.key] && <small>{GENRE_DETAILS[g.key]}</small>}</button>)}</div></section>
      <section aria-label="기간 선택"><h2>기간 선택</h2><div className="cw-grid cw-period-grid">{PERIODS.map(p=><button type="button" key={p.key} disabled={loading} aria-disabled={rankingLoading||undefined} aria-pressed={period===p.key} onClick={()=>{if(busy.current)return;playSound('click');if(period!==p.key){setRanking(null);setPeriod(p.key)}}}>{p.label}</button>)}</div></section>
      <div className="cw-selection-actions"><button className="cw-start cw-selection-start cw-primary-start" disabled={loading} aria-disabled={rankingLoading||undefined} onClick={start}>{loading?'영화 준비 중…':'64강 시작'}</button><button className="cw-start cw-selection-start cw-ranking-button" disabled={loading||!rankingReady} aria-disabled={rankingLoading||undefined} aria-busy={rankingLoading} onClick={openRanking}>{rankingLoading?'Loading...':'통합 랭킹'}</button></div>{error&&<p className="cw-error" role="alert">{error}</p>}
    </>}
  </section></main></div>
}
