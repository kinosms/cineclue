'use client'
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
import './VideoShop.css'
const base='/video-shop/'
const Keyboard = registerPlugin('Keyboard')
const searchGuide = '찾는 영화가 있으면 검색해 봐!'
const wallPosters = [
 {title:'E.T.',year:1982,tmdb:601,aliases:['E.T.','이티','ET','이.티.'],left:12.5,width:16.5},
 {title:'터미네이터',year:1984,tmdb:218,aliases:['터미네이터','The Terminator'],left:29.5,width:16.5},
 {title:'사랑과 영혼',year:1990,tmdb:251,aliases:['사랑과 영혼','Ghost'],left:46.5,width:16.5},
 {title:'죠스',year:1975,tmdb:578,aliases:['죠스','Jaws'],left:64,width:16.5}
]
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
export default function VideoShop({onClose} = {}){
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
 const [profileOpen,setProfileOpen]=useState(false)
 const [entryReady,setEntryReady]=useState(false),[entryFade,setEntryFade]=useState(false)
 useEffect(()=>{
  let delay, fadeTimer
  const unsubscribe=afterIrisReveal(()=>{delay=setTimeout(()=>{setEntryFade(true);setEntryReady(true);fadeTimer=setTimeout(()=>setEntryFade(false),200)},1000)})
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
 async function search(e){e.preventDefault();if(!key||!rows||request.current)return;trackEvent('movie_search',{source:'video_shop'});document.activeElement?.blur();const hit=selected||rows.find(m=>normalize(m.title)===key)||(matches.length===1?matches[0]:null);if(!hit){L(matches.length?'제목이 비슷한 영화가 많아. 하나 골라줘!':'미안, 그 영화는 우리 가게에 없나 봐.');S(matches.length?'choice':'missing');return}const c=new AbortController();request.current=c;S('loading');L('잠깐만, 찾아볼게!');const timeout=setTimeout(()=>c.abort(),12000);try{const m=await detail(hit.id,c.signal);if(c.signal.aborted)throw Error();M(m);I(0);S('found');L('');providerJob.current=providers(m);const token=++trailerGeneration.current;fetchTrailer(m).then(k=>{if(k&&token===trailerGeneration.current){M(prev=>prev?.id===m.id?{...prev,youtubeKey:k}:prev);C(prev=>prev?.id===m.id?{...prev,youtubeKey:k}:prev)}});if(m.poster_path){const img=new Image();img.src=`https://image.tmdb.org/t/p/w500${m.poster_path}`}timer.current=setTimeout(()=>{L(pages(m)[0]);S('talk')},500)}catch{L('영화 정보를 불러오지 못했어. 다시 해볼래?');S('error')}finally{clearTimeout(timeout);request.current=null}}
 const dialogue=movie?pages(movie):[],ready=state==='talk'&&idx===dialogue.length-1
 const trailerKey=String(movie?.youtubeKey||movie?.youtube_key||'').trim()
 function advance(){if(state==='talk'){if(!ready){I(idx+1);L(dialogue[idx+1])}}else if(['greeting','missing','error'].includes(state))reset();else if(state==='choice'){S('idle');L(searchGuide)}}
 function presentCard(m, job, resetShop=false){const token=++generation.current;C(m);O([]);F(false);H(true);if(resetShop)reset();Promise.resolve(job).then(p=>{if(token===generation.current)O(p||[])}).catch(()=>{})}
 function searchAgain(){if(!ready||request.current||show||trailer)return;clearTimeout(timer.current);generation.current++;providerJob.current=null;C(null);O([]);F(false);focusSearch.current=true;reset();L('다른 영화도 찾아볼까?')}
 function openCard(){if(!ready||request.current||show||trailer)return;presentCard(movie,providerJob.current)}
 async function openWallPoster(p){
  if(request.current||show||trailer)return;
  clearTimeout(timer.current);
  const c=new AbortController();request.current=c;
  const timeout=setTimeout(()=>c.abort(),12000);
  try{
   const list=rows||await catalog(c.signal);
   const hit=list.find(m=>Number(m.year)===p.year&&p.aliases.some(a=>normalize(a)===normalize(m.title)));
   if(!hit)throw Error('missing');
   const m=await detail(hit.id,c.signal);
   if(c.signal.aborted)return;
   const job=providers(m);
   const youtubeKey=await fetchTrailer(m);
   if(c.signal.aborted)return;
   presentCard({...m,youtubeKey},job,!ready);
  }catch{if(!c.signal.aborted||request.current===c){S('error');L('앗, 이 포스터의 영화 정보를 못 찾겠어. 다시 해볼래?')}}
  finally{clearTimeout(timeout);if(request.current===c)request.current=null}
 }
 const sprite =

  state === 'found' ? 'keeper_found01' :

  state === 'talk' ? (idx % 2 === 0 ? 'keeper_found02' : 'keeper_found03') :

  state === 'missing' ? 'keeper_notfound' :

  'keeper_idle'
 return <main className={`vs-shell${keyboardHeight > 0 ? ' vs-keyboard-open' : ''}`} style={{'--vs-keyboard-height':`${keyboardHeight}px`}}>
  <div className={`vs-stage${entryFade ? ' vs-entry-ready' : ''}`}>
    <img className="vs-bg" src={base+'background.webp'} alt=""/>
    <a className="vs-back" href="/" onClick={e=>{e.preventDefault();playSound('click');try{if(Capacitor.isNativePlatform()&&localStorage.getItem('cineclue_vibration')!=='off')Haptics.impact({style:ImpactStyle.Light}).catch(()=>{})}catch{}document.activeElement?.blur();if(onClose)onClose();else irisNavigate(router,'/')}}>나가기</a>{wallPosters.map(p=><button key={p.tmdb} type="button" className="vs-wall-poster" style={{left:`${p.left}%`,width:`${p.width}%`}} aria-label={`${p.title} 포스터`} disabled={!entryReady} onClick={()=>openWallPoster(p)}/>)}
 <img className="vs-keeper" src={base+sprite+'.webp'} alt="영맨"/>
 <img

  className="vs-calendar"

  src={base+'shopkeeper_carendar.webp'}

  alt="탁상달력"

/>
 <img className="vs-returned-vhs" src={base+'shopkeeper_returned_vhs.webp'} alt="반납 비디오테이프 세 개" draggable={false}/><button type="button" className="vs-keeper-face" aria-label="영맨 프로필 보기" aria-haspopup="dialog" disabled={!entryReady||show||!!trailer} onClick={()=>{document.activeElement?.blur();playSound('click');setProfileOpen(true)}}/>{entryReady&&line&&<button className="vs-bubble" onClick={advance} disabled={state==='loading'||ready}><span>{line}</span>
 {(['greeting', 'missing', 'error', 'choice'].includes(state) ||

  (state === 'talk' && idx < dialogue.length - 1)) && (

  <small>▼</small>

)}</button>}{ready&&trailerKey&&<button type="button" className="vs-tv" aria-label="예고편 재생" onClick={()=>{if(!show&&!request.current)V(trailerKey)}}><img src={base+'tv_on.webp'} alt=""/></button>}{ready&&<button className="vs-tape" onClick={openCard} aria-label="비디오테이프 열기"><span>TOUCH ➡</span></button>}{ready&&<button type="button" className="vs-search-again" onClick={searchAgain}>다른 영화 검색</button>}{entryReady&&state==='idle'&&<form className="vs-search" onSubmit={search}><div><input ref={searchInput} value={q} onChange={e=>{Q(e.target.value);D(null)}} placeholder="영화 제목을 입력해" aria-label="영화 제목" enterKeyHint="search"/><button disabled={!rows||!key}>검색</button></div>{err?<button type="button" onClick={()=>T(v=>v+1)}>{err} 다시 시도</button>:!rows?null:matches.length>0&&<section>{matches.map(m=><button type="button" key={m.id} onClick={()=>{D(m);Q(m.title)}}>{m.title} ({m.year})</button>)}</section>}</form>}</div><MovieFlipCard key={card?.id||'empty'} movieCard={card} watchProviders={ott} showMovieCard={show} setShowMovieCard={H} movieCardFlipped={flip} setMovieCardFlipped={F} setTrailerKey={V}/>{trailer&&<div className="vs-trailer" onClick={()=>V(null)} style={{background:'rgba(0,0,0,0.5)',zIndex:99999,padding:5,boxSizing:'border-box'}}><div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:600}}><div style={{height:52,display:'flex',justifyContent:'flex-end',alignItems:'center',paddingRight:10}}><button type="button" aria-label="닫기" onClick={e=>{e.stopPropagation();V(null)}} style={{width:28,height:28,borderRadius:'50%',border:'1px solid #ffffff',background:'rgba(0,0,0,0.85)',color:'#fff',fontSize:15,fontWeight:500,padding:0,display:'flex',alignItems:'center',justifyContent:'center'}}>×</button></div><div style={{width:'100%',aspectRatio:'16 / 9',background:'#000',borderRadius:10,overflow:'hidden',boxShadow:'0 10px 40px rgba(0,0,0,0.45)'}}><iframe style={{width:'100%',height:'100%',display:'block',border:0}} title="예고편" src={Capacitor.getPlatform()==='ios'?`https://www.cine-clue.com/trailer?v=${encodeURIComponent(trailer)}`:`https://www.youtube.com/embed/${encodeURIComponent(trailer)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen/></div></div></div>}{profileOpen&&<YoungmanProfile onClose={()=>setProfileOpen(false)}/>}</main>
}
