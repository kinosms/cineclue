'use client'
import {posterSrc,enrichPosters} from '../../library/posters'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {useRouter} from 'next/navigation'
import {irisNavigate,irisReveal,afterIrisReveal} from '../../library/videoShopTransition'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {Haptics,ImpactStyle} from '@capacitor/haptics'
import {App} from '@capacitor/app'
import {playSound,playBgm,stopBgm,setBgmEnabled,pauseAudioForBackground} from '../../library/audioManager'
import MovieFlipCard from '../../components/MovieFlipCard'
import {catalog,detail,normalize,pages,providers,fetchTrailer} from './videoShopUtils'
import { trackEvent } from '../../library/analytics'
import VideoShopDisplay from './VideoShopDisplay'
import WishlistScreen from './WishlistScreen'
import {prepareWishlistList,refreshWishlistRows, readWishlistOttCache } from '../../library/wishlist'
import { AppRequiredModal } from '../../components/AppLaunchModal'
import {supabase} from '../../library/supabase'
import './VideoShop.css'
const base='/video-shop/'
const Keyboard = registerPlugin('Keyboard')
const searchGuide = '찾는 영화가 있으면 검색해 봐!'

const greetings=[['어서 와. 찾는 영화 제목을 말해봐.','처음 보는 얼굴이네. 어떤 영화 찾니?'],['또 왔네! 오늘은 어떤 영화야?','낯이 익네. 뭐 찾아줄까?'],['왔어? 오늘도 한 편 찾아줄까?','단골 손님 등장! 뭐 볼래?'],['이제 네 취향을 알 것 같은데?','오늘도 영화 얘기 좀 해볼까?'],['너한테 가게 열쇠 하나 줘야겠다.','우리 이제 영화 친구 맞지?']]
const youngmanProfile = [
 ['이름','영맨'],['나이','23세'],['성별','남성'],
 ['거주지','서울'],['근무처','허리우드 비디오'],
 ['직업','비디오 가게 아르바이트생'],['취미','영화 감상, 비디오테이프 수집'],
 ['성격','유쾌하고 엉뚱한 수다쟁이'],['관심사','신작 영화, 배우들의 가십, 숨겨진 명작'],
 ['특징','손님이 영화 이야기를 꺼내면 신이 나서 말이 많아진다.'],
 ['좋아하는 영화','장르 불문 세계관과 캐릭터 설정이 튼튼한 영화'],
 ['좋아하는 작품','백 투 더 퓨처, 진격의 거인 등']
]
function YoungmanProfile({onClose}) {
 const dialog=useRef(null)
 useEffect(()=>{const el=dialog.current;el.showModal();return()=>{if(el.open)el.close()}},[])
 return createPortal(<dialog ref={dialog} className="vs-profile" aria-labelledby="vs-profile-title" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <article className="vs-profile-card">
   <header><div><small>HOLLYWOOD VIDEO</small><h2 id="vs-profile-title">아르바이트 이력서</h2><p>영화매니아, 줄여서 영맨.</p></div><button type="button" aria-label="프로필 닫기" onClick={onClose}>×</button></header>
   <div className="vs-profile-body"><img className="vs-profile-portrait" src={base+'keeper_idle.webp'} alt="영맨"/><dl>{youngmanProfile.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   <section className="vs-profile-motto"><small>좌우명</small><h3>영화는 타이밍이다.</h3></section></div>
  </article>
 </dialog>,document.body)
}
function WorldcupNotice({message,onClose}){
 const dialog=useRef(null)
 useEffect(()=>{const el=dialog.current;el.showModal();return()=>{if(el.open)el.close()}},[])
 return createPortal(<dialog ref={dialog} className="vs-profile vs-worldcup-notice" aria-labelledby="vs-worldcup-title" onCancel={e=>{e.preventDefault();onClose()}}><article className="vs-profile-card"><header><h2 id="vs-worldcup-title">씨네월드컵</h2><button type="button" aria-label="닫기" onClick={onClose}>×</button></header><div className="vs-profile-body" style={{whiteSpace:'pre-line',padding:'16px'}}>{message}</div></article></dialog>,document.body)
}
function FakeTrophyModal({phase,onConfirm,onClose}){
 const dialog=useRef(null)
 const busy=phase==='busy'

 useEffect(()=>{
  const el=dialog.current
  el.showModal()
  return()=>{if(el.open)el.close()}
 },[])

 const messages={
  confirm:'광고 시청 후 모형 트로피 3개를 획득할 수 있습니다.',
  busy:'광고 및 보상 지급을 확인하고 있습니다.',
  verified:'모형 트로피 3개를 획득했습니다!',
  pending:'보상 확인 중입니다. 서버 검증이 완료되면 자동으로 지급됩니다.',
  cancelled:'광고 시청이 완료되지 않았습니다.',
  error:'광고를 불러오지 못했습니다. 다시 시도해 주세요.',
  unavailable:'현재 광고를 이용할 수 없습니다.'
 }

 return createPortal(
  <dialog
   ref={dialog}
   className="vs-fake-modal"
   aria-labelledby="vs-fake-title"
   aria-busy={busy}
   onCancel={e=>{e.preventDefault();if(!busy)onClose()}}
  >
   <section className="vs-fake-panel">
    <h2 id="vs-fake-title">
     {phase==='verified'?'모형 트로피 획득':'모형 트로피 구매'}
    </h2>

    <div className={'vs-fake-preview'+(phase==='verified'?' acquired':'')}>
     {[0,1,2].map(i=>
      <img key={i} src="/fake_trophy.webp" alt="" style={{'--i':i}}/>
     )}
    </div>

    {phase==='verified'&&<div className="vs-fake-plus">+3</div>}
    {busy&&<div className="vs-fake-spinner"/>}

    <p role="status">{messages[phase]}</p>

    {!busy&&<div className="vs-fake-actions">
     <button type="button" className="ui-center-button"
      onClick={phase==='confirm'?onConfirm:onClose}>
      <span className="ui-button-label">확인</span>
     </button>
     {phase==='confirm'&&
      <button type="button" className="ui-center-button" onClick={onClose}>
       <span className="ui-button-label">취소</span>
      </button>
     }
    </div>}
   </section>
  </dialog>,document.body
 )
}

export default function VideoShop({onClose,onPurchaseFakeTrophies} = {}){
 const router=useRouter()
 const [keyboardHeight,setKeyboardHeight]=useState(0)

useEffect(()=>{
  if(!Capacitor.isNativePlatform() || Capacitor.getPlatform()!=='ios') return

  let disposed=false
  const listeners=[]

  const register=(event,callback)=>{
    Keyboard.addListener(event,callback).then(handle=>{
      if(disposed) handle.remove()
      else listeners.push(handle)
    }).catch(()=>{})
  }

  register('keyboardWillShow',info=>{
    setKeyboardHeight(info.keyboardHeight || 0)
  })

  register('keyboardWillHide',()=>{
    setKeyboardHeight(0)
  })

  return ()=>{
    disposed=true
    listeners.forEach(handle=>handle.remove())
  }
},[])
 const [wishlistOpen,setWishlistOpen]=useState(false)
 const [wishlistLoading,setWishlistLoading]=useState(false)
 const [wishlistData,setWishlistData]=useState(null)
 const [wishlistError,setWishlistError]=useState(false)
 const wishlistRequest=useRef(null)
 const wishlistCache=useRef(null)
 const wishlistRefresh=useRef(null)
 const wishlistUser=useRef(null)
 const wishlistGeneration=useRef(0)
 const wishlistOpenToken=useRef(0)

 function preloadWishlist(){
  if(!Capacitor.isNativePlatform())return Promise.resolve(null)
  if(wishlistRequest.current)return wishlistRequest.current
  if(wishlistRefresh.current&&wishlistCache.current){
   return Promise.resolve(wishlistCache.current)
  }

  const generation=++wishlistGeneration.current
  const valid=()=>wishlistGeneration.current===generation

  const job=(async()=>{
   const result=await prepareWishlistList({refresh:false})
   if(!valid())return null

   wishlistUser.current=result.userId
   wishlistCache.current=result
   setWishlistData(result)

   const refreshJob=(async()=>{
    for(let offset=0;offset<result.rows.length;offset+=30){
     if(!valid())return
     const batch=result.rows.slice(offset,offset+30)
     let updated

     try{
      const response=await refreshWishlistRows({
       rows:batch,total:result.total
      },result.userId)
      updated=response.rows
     }catch(error){
      console.warn('Wishlist background refresh failed',error)
      updated=batch.map(row=>({...row,ottStatus:'failed'}))
     }

     if(!valid())return

     const byId=new Map(updated.map(row=>[row.movie_id,row]))
     const current=wishlistCache.current
     if(!current||current.userId!==result.userId)return

     const next={
      ...current,
      rows:current.rows.map(row=>{
       const updated=byId.get(row.movie_id)
       if(!updated)return row

       const previous=new Map(
        (row.ott||[]).map(item=>[item.provider,item])
       )

       return {
        ...updated,
        ott:(updated.ott||[]).map(item=>{
         const old=previous.get(item.provider)

         if(!item.provider_content_id&&old?.provider_content_id){
          return {
           ...item,
           provider_content_id:old.provider_content_id,
           source_url:old.source_url
          }
         }

         return item
        })
       }
      })
     }

     wishlistCache.current=next
     setWishlistData(next)
    }
   })()

   wishlistRefresh.current=refreshJob
   const clearRefresh=()=>{
    if(wishlistRefresh.current===refreshJob){
     wishlistRefresh.current=null
    }
   }
   refreshJob.then(clearRefresh,clearRefresh)

   return result
  })()

  wishlistRequest.current=job

  const clear=()=>{
   if(wishlistRequest.current===job)wishlistRequest.current=null
  }
  job.then(clear,clear)

  return job
 }

 useEffect(()=>{
  if(!Capacitor.isNativePlatform())return

  const load=()=>preloadWishlist().catch(error=>{
   console.warn('Wishlist preload failed',error)
  })

  const invalidate=()=>{
   wishlistGeneration.current++
   wishlistRequest.current=null
   wishlistRefresh.current=null
   wishlistCache.current=null
  }

  const changed=event=>{
   const current=wishlistCache.current
   const detail=event.detail

   invalidate()

   if(current&&detail?.userId===current.userId&&!detail.wished){
    const rows=current.rows.filter(row=>row.movie_id!==detail.movieId)
    const next={
     ...current,
     rows,
     total:Math.max(0,current.total-(current.rows.length-rows.length))
    }
    wishlistCache.current=next
    setWishlistData(next)
   }

   load()
  }

  const {data:{subscription}}=supabase.auth.onAuthStateChange(
   (event,session)=>{
    const userId=session?.user?.id||null
    if(event==='SIGNED_OUT'||
       (wishlistUser.current&&wishlistUser.current!==userId)){
     invalidate()
     wishlistOpenToken.current++
     wishlistUser.current=null
     setWishlistLoading(false)
     setWishlistOpen(false)
     setWishlistData(null)
     setWishlistError(false)
    }
    wishlistUser.current=userId
   }
  )

  window.addEventListener('cineclue:wishlist-changed',changed)
  load()

  return()=>{
   invalidate()
   wishlistOpenToken.current++
   subscription.unsubscribe()
   window.removeEventListener('cineclue:wishlist-changed',changed)
  }
 },[])

 // WISHLIST가 열려 있는 동안 새로 수집된 ID만 반영
 useEffect(()=>{
  if(!wishlistOpen||!Capacitor.isNativePlatform())return

  let stopped=false
  let timer=null
  let controller=null
  let attempts=0

  async function poll(){
   if(stopped||attempts>=12)return

   attempts++

   const current=wishlistCache.current

   if(current?.userId){
    const generation=wishlistGeneration.current

    const ids=current.rows.filter(row=>
     (row.movies?.tmdb_media_type??'movie')==='movie'&&
     (row.ott||[]).some(provider=>
      ['netflix','disneyplus'].includes(provider.provider)&&
      !provider.provider_content_id?.trim()
     )
    ).map(row=>row.movie_id)

    if(ids.length){
     controller=new AbortController()
     const timeout=setTimeout(()=>controller?.abort(),5000)

     try{
      const cached=await readWishlistOttCache(
       ids,current.userId,controller.signal
      )

      const latest=wishlistCache.current

      if(!stopped&&
         generation===wishlistGeneration.current&&
         latest?.userId===current.userId){

       const byKey=new Map(cached.map(item=>[
        item.movie_id+':'+item.provider,item
       ]))

       let changed=false

       const rows=latest.rows.map(row=>({
        ...row,
        ott:(row.ott||[]).map(provider=>{
         if(provider.provider_content_id?.trim())return provider

         const item=byKey.get(
          row.movie_id+':'+provider.provider
         )

         if(!item?.provider_content_id)return provider

         changed=true
         return {...provider,...item}
        })
       }))

       if(changed){
        const next={...latest,rows}
        wishlistCache.current=next
        setWishlistData(next)
       }
      }
     }catch(error){
      if(!stopped){
       console.warn('Wishlist ID cache refresh failed',error)
      }
     }finally{
      clearTimeout(timeout)
      controller=null
     }
    }else if(!wishlistRefresh.current&&!wishlistRequest.current){
     return
    }
   }

   if(!stopped&&attempts<12){
    timer=setTimeout(poll,5000)
   }
  }

  timer=setTimeout(poll,5000)

  return()=>{
   stopped=true
   clearTimeout(timer)
   controller?.abort()
  }
 },[wishlistOpen])

 async function openWishlist(){
  if(wishlistLoading||wishlistOpen||worldcupBusy.current)return
  document.activeElement?.blur()
  playSound('click')

  if(!Capacitor.isNativePlatform()){
   setAppRequired(true)
   return
  }

  const openToken=++wishlistOpenToken.current

  setWishlistLoading(true)
  setWishlistError(false)

  try{
   const {data,error}=await supabase.auth.getSession()
   if(error)throw error
   const userId=data?.session?.user?.id
   if(!userId)throw new Error('계정 정보 확인 실패')

   const owner=localStorage.getItem('cineclue_auth_owner')
   if(owner&&owner!==userId)throw new Error('계정 변경')

   let result=wishlistCache.current

   if(result&&result.userId!==userId){
    wishlistGeneration.current++
    wishlistRequest.current=null
    wishlistRefresh.current=null
    wishlistCache.current=null
    setWishlistData(null)
    result=null
   }

   if(!result)result=await preloadWishlist()
   const {data:latest,error:latestError}=await supabase.auth.getSession()
   const current=wishlistCache.current

   if(openToken!==wishlistOpenToken.current)return

   if(latestError||
      latest?.session?.user?.id!==userId||
      !current||current.userId!==userId){
    throw new Error('목록 조회 실패')
   }

   setWishlistOpen(true)
  }catch(error){
   console.warn('Wishlist preparation failed',error)
   if(openToken===wishlistOpenToken.current){
    setWishlistError(true)
   }
  }finally{
   if(openToken===wishlistOpenToken.current){
    setWishlistLoading(false)
   }
  }
 }

 const [profileOpen,setProfileOpen]=useState(false)
 const [worldcupNotice,setWorldcupNotice]=useState(null)
 const [appRequired,setAppRequired]=useState(false)
 const [fakeTrophyPhase,setFakeTrophyPhase]=useState(null)
 const fakeTrophyBusy=useRef(false)

 function openFakeTrophyPurchase(){
  if(fakeTrophyBusy.current||fakeTrophyPhase||
     worldcupBusy.current||wishlistLoading||wishlistOpen||
     show||trailer||profileOpen||worldcupNotice||appRequired)return

  playSound('click')
  document.activeElement?.blur()

  if(!Capacitor.isNativePlatform()){
   setAppRequired(true)
   return
  }

  setFakeTrophyPhase('confirm')
 }

 async function confirmFakeTrophyPurchase(){
  if(fakeTrophyBusy.current)return

  fakeTrophyBusy.current=true
  setFakeTrophyPhase('busy')
  stopBgm()

  try{
   const result=await onPurchaseFakeTrophies?.()
   const status=result?.status||'unavailable'

   setFakeTrophyPhase(status)

   if(status==='verified'){
    playSound('perfect',0.85)
   }
  }catch(error){
   console.error('[Fake trophy purchase]',error)
   setFakeTrophyPhase('error')
  }finally{
   fakeTrophyBusy.current=false
   syncAudioRef.current?.()
  }
 }
 const worldcupBusy=useRef(false), worldcupRequest=useRef(null)
 useEffect(()=>()=>{const request=worldcupRequest.current;worldcupRequest.current=null;request?.abort()},[])
 async function openWorldcup(){
  if(worldcupBusy.current||wishlistLoading||wishlistOpen||show||trailer||profileOpen||worldcupNotice||appRequired)return
  if(!Capacitor.isNativePlatform()){playSound('click');document.activeElement?.blur();setAppRequired(true);return}
  worldcupBusy.current=true
  playSound('click');document.activeElement?.blur()
  const controller=new AbortController();worldcupRequest.current=controller
  const timeout=setTimeout(()=>controller.abort(),5000)
  let navigating=false
  try{
   const {data:auth,error:authError}=await supabase.auth.getSession()
   if(authError)throw authError
   if(!auth?.session){setWorldcupNotice('영화 포스터 50장을 수집하면 씨네월드컵이 열립니다.\n현재 수집 현황: 0 / 50');return}
   const {data,error}=await supabase.rpc('cineclue_trophy_missions_v2').abortSignal(controller.signal)
   if(error||!Array.isArray(data?.unlocked_modes))throw error||new Error('Invalid mission data')
   if(controller.signal.aborted)return
   if(data.unlocked_modes.includes('worldcup')){irisNavigate(router,'/cine-worldcup');navigating=true;return}
   const {count,error:countError}=await supabase.from('collections').select('*',{count:'exact',head:true}).eq('user_id',auth.session.user.id).abortSignal(controller.signal)
   if(controller.signal.aborted)return
   setWorldcupNotice('영화 포스터 50장을 수집하면 씨네월드컵이 열립니다.\n'+(countError||count==null?'수집 현황을 불러오지 못했습니다.':`현재 수집 현황: ${count} / 50`))
  }catch{if(worldcupRequest.current===controller)setWorldcupNotice('미션 정보를 불러오지 못했습니다. 다시 시도해 주세요.')}
  finally{clearTimeout(timeout);if(!navigating)worldcupBusy.current=false}
 }

 const [entryReady,setEntryReady]=useState(false),[entryFade,setEntryFade]=useState(false)
 useEffect(()=>{
  let delay, fadeTimer
  let entryDelay = 400

  try {
    if (sessionStorage.getItem('videoShopGreeted')) {
      entryDelay = 100
    }
  } catch {}

  const unsubscribe=afterIrisReveal(()=>{
    delay=setTimeout(()=>{
      setEntryFade(true)
      setEntryReady(true)
      fadeTimer=setTimeout(()=>setEntryFade(false),200)
    },entryDelay)
  })
  irisReveal()
  return()=>{unsubscribe();clearTimeout(delay);clearTimeout(fadeTimer)}
 },[])
 const [state,S]=useState('idle'),[line,L]=useState(searchGuide),[q,Q]=useState(''),[rows,R]=useState(null),[err,E]=useState(''),[retry,T]=useState(0),[selected,D]=useState(null),[movie,M]=useState(null),[idx,I]=useState(0),[card,C]=useState(null),[show,H]=useState(false),[flip,F]=useState(false),[ott,O]=useState([]),[trailer,V]=useState(null)
 const trailerRef=useRef(trailer), syncAudioRef=useRef(null)
 trailerRef.current=trailer
 useEffect(()=>{
  let disposed=false, nativeInactive=false, pageHidden=false, listener
  stopBgm()
  const sync=()=>{
   if(disposed)return
   let enabled=true
   try{enabled=localStorage.getItem('cineclue_bgm')!=='off'}catch{}
   setBgmEnabled(enabled)
   if(!enabled)return
   if(fakeTrophyBusy.current){stopBgm();return}
   if(nativeInactive||pageHidden||document.hidden||trailerRef.current){pauseAudioForBackground();return}
   playBgm('videoShopBgm',0.30)
  }
  syncAudioRef.current=sync
  const hide=()=>{pageHidden=true;sync()}
  const showPage=()=>{pageHidden=false;sync()}
  const settingsChanged=e=>{if(e.key==='cineclue_bgm'||e.key===null)sync()}
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('pointerdown',sync)
  document.addEventListener('keydown',sync)
  window.addEventListener('pagehide',hide)
  window.addEventListener('pageshow',showPage)
  window.addEventListener('storage',settingsChanged)
  if(Capacitor.isNativePlatform()){
   nativeInactive=true
   let stateChanged=false
   App.addListener('appStateChange',({isActive})=>{stateChanged=true;nativeInactive=!isActive;sync()}).then(handle=>{if(disposed)handle.remove();else listener=handle}).catch(()=>{if(!disposed){nativeInactive=false;sync()}})
   App.getState().then(({isActive})=>{if(!disposed&&!stateChanged){nativeInactive=!isActive;sync()}}).catch(()=>{if(!disposed&&!stateChanged){nativeInactive=false;sync()}})
  }
  sync()
  return()=>{
   disposed=true;syncAudioRef.current=null;listener?.remove()
   document.removeEventListener('visibilitychange',sync)
   document.removeEventListener('pointerdown',sync)
   document.removeEventListener('keydown',sync)
   window.removeEventListener('pagehide',hide)
   window.removeEventListener('pageshow',showPage)
   window.removeEventListener('storage',settingsChanged)
   stopBgm()
  }
 },[])
 useEffect(()=>{syncAudioRef.current?.()},[trailer])
 const init=useRef(false),request=useRef(null),timer=useRef(null),providerJob=useRef(null),generation=useRef(0),searchInput=useRef(null),focusSearch=useRef(false),trailerGeneration=useRef(0)
 useEffect(()=>{if(init.current)return;init.current=true;trackEvent('video_shop_visit');try{if(!sessionStorage.getItem('videoShopGreeted')){const n=(Number(localStorage.getItem('videoShopVisits'))||0)+1;localStorage.setItem('videoShopVisits',String(n));sessionStorage.setItem('videoShopGreeted','1');const a=greetings[n===1?0:n<5?1:n<10?2:n<20?3:4];L(a[Math.floor(Math.random()*a.length)]);S('greeting')}}catch{L(greetings[0][0]);S('greeting')}},[])
 useEffect(()=>{const c=new AbortController();E('');catalog(c.signal).then(r=>{if(!c.signal.aborted)R(r)}).catch(()=>{if(!c.signal.aborted)E('영화 목록을 불러오지 못했어.')});return()=>c.abort()},[retry])
 useEffect(()=>()=>{request.current?.abort();clearTimeout(timer.current);generation.current++;trailerGeneration.current++},[])
 const key=normalize(q), matches=key&&rows&&!selected?rows.filter(m=>normalize(m.title).includes(key)).sort((a,b)=>Number(normalize(b.title).startsWith(key))-Number(normalize(a.title).startsWith(key))||a.title.localeCompare(b.title)).slice(0,50):[]
 useEffect(()=>{if(state==='idle'&&focusSearch.current){focusSearch.current=false;searchInput.current?.focus()}},[state])
 const reset=()=>{trailerGeneration.current++;S('idle');L(searchGuide);Q('');D(null);I(0);M(null)}
 async function search(e){e.preventDefault();if(!key||!rows||request.current)return;trackEvent('movie_search',{source:'video_shop'});document.activeElement?.blur();const hit=selected||rows.find(m=>normalize(m.title)===key)||(matches.length===1?matches[0]:null);if(!hit){L(matches.length?'제목이 비슷한 영화가 많아. 하나 골라줘!':'미안, 그 영화는 우리 가게에 없나 봐.');S(matches.length?'choice':'missing');return}const c=new AbortController();request.current=c;S('loading');L('잠깐만, 찾아볼게!');const timeout=setTimeout(()=>c.abort(),12000);try{const raw=await detail(hit.id,c.signal);const [m]=await enrichPosters(supabase,[raw]);if(c.signal.aborted)throw Error();M(m);I(0);S('found');L('');providerJob.current=providers(m);const token=++trailerGeneration.current;fetchTrailer(m).then(k=>{if(k&&token===trailerGeneration.current){M(prev=>prev?.id===m.id?{...prev,youtubeKey:k}:prev);C(prev=>prev?.id===m.id?{...prev,youtubeKey:k}:prev)}});if(m.poster_path){const img=new Image();img.src=posterSrc(m)}timer.current=setTimeout(()=>{L(pages(m)[0]);S('talk')},500)}catch{L('영화 정보를 불러오지 못했어. 다시 해볼래?');S('error')}finally{clearTimeout(timeout);request.current=null}}
 const dialogue=movie?pages(movie):[],ready=state==='talk'&&idx===dialogue.length-1
 const trailerKey=String(movie?.youtubeKey||movie?.youtube_key||'').trim()
 function advance(){if(state==='talk'){if(!ready){I(idx+1);L(dialogue[idx+1])}}else if(['greeting','missing','error'].includes(state))reset();else if(state==='choice'){S('idle');L(searchGuide)}}
 function presentCard(m, job, resetShop=false){const token=++generation.current;C(m);O([]);F(false);H(true);if(resetShop)reset();Promise.resolve(job).then(p=>{if(token===generation.current)O(p||[])}).catch(()=>{})}
 function searchAgain(){if(!ready||request.current||show||trailer)return;clearTimeout(timer.current);generation.current++;providerJob.current=null;C(null);O([]);F(false);focusSearch.current=true;reset();L('다른 영화도 찾아볼까?')}
 function openCard(){if(!ready||request.current||show||trailer)return;presentCard(movie,providerJob.current)}

 const sprite =

  state === 'found' ? 'keeper_found01' :

  state === 'talk' ? (idx % 2 === 0 ? 'keeper_found02' : 'keeper_found03') :

  state === 'missing' ? 'keeper_notfound' :

  'keeper_idle'
 return <main className={`vs-shell${keyboardHeight > 0 ? ' vs-keyboard-open' : ''}`} style={{'--vs-keyboard-height':`${keyboardHeight}px`}}>
  <div className={`vs-stage${entryFade ? ' vs-entry-ready' : ''}`}>
    <img className="vs-bg" src={base+'background.webp'} alt=""/>
    <a className="vs-back ui-center-button" href="/" onClick={e=>{e.preventDefault();playSound('click');try{if(Capacitor.isNativePlatform()&&localStorage.getItem('cineclue_vibration')!=='off')Haptics.impact({style:(Capacitor.getPlatform() === 'ios' ? ImpactStyle.Medium : ImpactStyle.Light)}).catch(()=>{})}catch{}document.activeElement?.blur();if(onClose)onClose();else irisNavigate(router,'/')}}><span className="ui-button-label">나가기</span></a><VideoShopDisplay onClick={openWorldcup} disabled={show||!!trailer||profileOpen||!!worldcupNotice||appRequired}/>
 <img className="vs-keeper" src={base+sprite+'.webp'} alt="영맨"/>
 {[
  ['vs-fake-trophies','three_fake_trophy.webp','모형 트로피 구매'],
  ['vs-fake-sale','fake_trophy_sale.webp','트로피 판매 안내']
 ].map(([className,file,label])=>
  <button
   key={file}
   type="button"
   className={className}
   aria-label={label}
   aria-haspopup="dialog"
   disabled={!entryReady||show||!!trailer||profileOpen||
    !!worldcupNotice||appRequired||wishlistLoading||
    wishlistOpen||!!fakeTrophyPhase}
   onClick={openFakeTrophyPurchase}
  >
   <img src={base+file} alt="" draggable={false}/>
  </button>
 )}
 <button
  type="button"
  className="vs-returned-vhs"
  aria-label="위시리스트 열기"
  aria-haspopup="dialog"
  onClick={openWishlist}
  aria-busy={wishlistLoading}
  disabled={!entryReady||show||!!trailer||profileOpen||!!worldcupNotice||appRequired||wishlistLoading||wishlistOpen}
>
  <img src={base+'shopkeeper_returned_vhs.webp'} alt="" draggable={false}/>
  <span>{wishlistLoading?'Loading...':wishlistError?'Retry':'WISHLIST'}</span>
</button><button type="button" className="vs-keeper-face" aria-label="영맨 프로필 보기" aria-haspopup="dialog" disabled={!entryReady||ready||show||!!trailer||wishlistLoading||wishlistOpen} onClick={()=>{document.activeElement?.blur();playSound('click');setProfileOpen(true)}}/>{entryReady&&line&&<button className="vs-bubble" onClick={advance} disabled={state==='loading'||ready}><span>{line}</span>
 {(['greeting', 'missing', 'error', 'choice'].includes(state) ||

  (state === 'talk' && idx < dialogue.length - 1)) && (

  <small>▼</small>

)}</button>}{ready&&trailerKey&&<button type="button" className="vs-tv" aria-label="예고편 재생" onClick={()=>{if(!show&&!request.current)V(trailerKey)}}><img src={base+'tv_on.webp'} alt=""/></button>}{ready&&<button className="vs-tape" onClick={openCard} aria-label="비디오테이프 열기"><span>TOUCH ➡</span></button>}{ready&&<button type="button" className="vs-search-again ui-center-button" onClick={searchAgain}><span className="ui-button-label">다른 영화 검색</span></button>}{entryReady&&state==='idle'&&<form className="vs-search" onSubmit={search}><div><input ref={searchInput} value={q} onChange={e=>{Q(e.target.value);D(null)}} placeholder="영화 제목을 입력해" aria-label="영화 제목" enterKeyHint="search"/><button disabled={!rows||!key}>검색</button></div>{err?<button type="button" onClick={()=>T(v=>v+1)}>{err} 다시 시도</button>:!rows?null:matches.length>0&&<section>{matches.map(m=><button type="button" key={m.id} onClick={()=>{D(m);Q(m.title)}}>{m.title} ({m.year})</button>)}</section>}</form>}</div><MovieFlipCard key={card?.id||'empty'} movieCard={card} watchProviders={ott} showMovieCard={show} setShowMovieCard={H} movieCardFlipped={flip} setMovieCardFlipped={F} setTrailerKey={V}/>{trailer&&<div className="vs-trailer" onClick={()=>V(null)} style={{background:'rgba(0,0,0,0.5)',zIndex:99999,padding:5,boxSizing:'border-box'}}><div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:600}}><div style={{height:52,display:'flex',justifyContent:'flex-end',alignItems:'center',paddingRight:10}}><button type="button" aria-label="닫기" onClick={e=>{e.stopPropagation();V(null)}} style={{width:28,height:28,borderRadius:'50%',border:'1px solid #ffffff',background:'rgba(0,0,0,0.85)',color:'#fff',fontSize:15,fontWeight:500,padding:0,display:'flex',alignItems:'center',justifyContent:'center'}}>×</button></div><div style={{width:'100%',aspectRatio:'16 / 9',background:'#000',borderRadius:10,overflow:'hidden',boxShadow:'0 10px 40px rgba(0,0,0,0.45)'}}><iframe style={{width:'100%',height:'100%',display:'block',border:0}} title="예고편" src={Capacitor.getPlatform()==='ios'?`https://www.cine-clue.com/trailer?v=${encodeURIComponent(trailer)}`:`https://www.youtube.com/embed/${encodeURIComponent(trailer)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/></div></div></div>}{worldcupNotice&&<WorldcupNotice message={worldcupNotice} onClose={()=>setWorldcupNotice(null)}/>}{wishlistOpen&&wishlistData&&<WishlistScreen initialData={wishlistData}
 onRefresh={()=>{
  preloadWishlist().catch(error=>{
   console.warn('Wishlist retry failed',error)
  })
 }}
 onClose={()=>{setWishlistOpen(false)}}/>}
{profileOpen&&<YoungmanProfile onClose={()=>setProfileOpen(false)}/>} {appRequired&&<AppRequiredModal onDismiss={()=>setAppRequired(false)}/>}
{fakeTrophyPhase&&<FakeTrophyModal
 phase={fakeTrophyPhase}
 onConfirm={confirmFakeTrophyPurchase}
 onClose={()=>{if(!fakeTrophyBusy.current)setFakeTrophyPhase(null)}}
/>}
</main>
}
