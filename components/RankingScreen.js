'use client'
import { useState, useRef, useLayoutEffect } from 'react'
import { playSound } from '../library/audioManager'
import { getModeSkin } from './ModeSkins'
import DefaultAnimatedBackground from './DefaultAnimatedBackground'
import ReportConfirmModal from './ReportConfirmModal'
export default function RankingScreen({ onOpenCollection, ranking, currentUser, selGrade, displayScore, CHARS, CharAvatar, authUser, showAppToast, setProfileStats, setProfileUser, setAnimateStats, getProfileStats, supabase, setShowProfile, onClose, loading, rankingError, rankRise, collectionRankRise, onCollectionRisePlayed, LEVEL_TITLES = {} }) {
  const isSciFi = selGrade === 'sf'
  const isHorrorParty = selGrade === 'horror'
  const skin = getModeSkin(selGrade)
  const selChar = currentUser?.charId
  const users = []
  const points = Number(displayScore ?? currentUser?.score ?? 0) || 0
  const level = Math.floor(Math.max(0, points) / 50000) + 1
  const title = LEVEL_TITLES[Math.min(level, 100)] || ""
  const [rankingTab, setRankingTab] = useState('score')
  const [avatarMenu, setAvatarMenu] = useState(null)
  const [reportTarget, setReportTarget] = useState(null)
  const profileBusy = useRef(false)
  const openProfile = async (r) => {
    if (profileBusy.current) return
    profileBusy.current = true
    setAvatarMenu(null)
    playSound('click')
    try {
      setProfileStats(null)
      setProfileUser(r)
      setAnimateStats(false)
      const profile = await getProfileStats(supabase, r.user_id)
      setProfileStats(profile)
      requestAnimationFrame(() => setAnimateStats(true))
      setShowProfile(true)
    } catch (error) {
      showAppToast('프로필을 불러오지 못했습니다.')
    } finally { profileBusy.current = false }
  }
  const submitNicknameReport = async () => {
    const { data, error } = await supabase.rpc('report_nickname', {
      p_reported_user_id: reportTarget.user_id,
      p_reported_nickname: reportTarget.nickname
    })
    if (error) throw error
    if (data !== 'success' && data !== 'already_reported') throw new Error('Unexpected report result')
    setReportTarget(null)
    showAppToast(data === 'already_reported' ? '이미 신고한 닉네임입니다.' : '신고가 접수되었습니다.')
  }
  const isCollection = rankingTab === 'collection' 
  const myPosterCount = Number((ranking || []).find(r => String(r.user_id) === String(currentUser?.userId))?.poster_count || 0)
  const darkPanel = isSciFi || isHorrorParty
  const posterDecoration = count => ({
    color: count >= 500 ? (darkPanel ? '#e0aaff' : '#7926ad')
      : count >= 200 ? (darkPanel ? '#ff9280' : '#b52c20')
      : count >= 100 ? (darkPanel ? '#ffd580' : '#9a6200')
      : count >= 50 ? (darkPanel ? '#d5dce5' : '#626b78') : 'inherit',
    textShadow: count >= 50 ? (darkPanel ? '0 0 6px currentColor' : '0 1px 2px rgba(0,0,0,.12)') : 'none'
  })
  const renderPosterCount = count => <span style={{whiteSpace:'nowrap',...posterDecoration(count)}}>{Number(count || 0).toLocaleString()}개</span>
  const collectionButton = r => {
    if (!r || !authUser || String(r.user_id) === String(authUser.id) || r.collection_shared !== true) return null
    return <button onClick={() => { playSound('click'); onOpenCollection?.(r) }} style={{height:16,padding:'0 3px',border:0,borderRadius:3,fontSize:'0.48rem',fontWeight:700,background:'#80551f',color:'#fff5df',cursor:'pointer',whiteSpace:'nowrap'}}>컬렉션 보러가기</button>
  }
  const renderActivity = row => {
    const date = row?.last_active_date
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
    const days = Math.round((Date.parse(today) - Date.parse(date)) / 86400000)
    if (!Number.isFinite(days) || days < 0) return null
    const recent = row.is_recently_active === true
    const label = recent ? '● 게임중' : days === 0 ? '오늘' : days === 1 ? '어제' : days < 7 ? `${days}일 전` : date.slice(0,4) !== today.slice(0,4) ? date.replace(/-/g, '.') : date.slice(5).replace('-', '.')
    return <span style={{fontSize:'0.58rem',fontWeight:500,whiteSpace:'nowrap',color:recent ? (darkPanel ? '#8ee6a2' : '#28723b') : (darkPanel ? '#c0c0c0' : '#68635c')}}> · {label}{recent ? '' : ' 방문'}</span>
  }
  const renderTrophies = r => <span style={{display:'flex',alignItems:'center',gap:3,fontSize:'0.7rem',fontWeight:700}}><img src="/icons/trophy_score.webp" alt="트로피" style={{width:17,height:17,objectFit:'contain'}}/>{Number(r?.trophy_count || 0).toLocaleString()}개</span>
  const sorted = [...(ranking || [])].map(r => String(r.user_id) === String(currentUser?.userId) ? {...r, score: displayScore ?? r.score} : r).filter(r => !isCollection || Number(r.poster_count) > 0).sort((a,b) =>
    (isCollection ? Number(b.poster_count || 0) - Number(a.poster_count || 0) : Number(b.score || 0) - Number(a.score || 0)) ||
    (Date.parse(b.last_played || '') || 0) - (Date.parse(a.last_played || '') || 0) || String(a.user_id).localeCompare(String(b.user_id)))
  const ranked = sorted.map((r,i) => ({...r, rank: i+1}))
  const listRef = useRef(null)
  const playedRise = useRef({score: null, collection: null})
  const activeRise = isCollection ? collectionRankRise : rankRise
  useLayoutEffect(() => {
    if (loading || rankingError || !activeRise || playedRise.current[rankingTab] === activeRise) return
    const list = listRef.current
    const mine = list?.querySelector('[data-rank-me="true"]')
    if (!mine) return
    playedRise.current[rankingTab] = activeRise
    if (isCollection) onCollectionRisePlayed?.(activeRise)
    const {from, to, firstEntry} = activeRise
    const animations = []
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const destination = Math.max(0, mine.offsetTop - list.clientHeight / 2 + mine.offsetHeight / 2)
    if (reduced || to > 20 || !mine.animate) { list.scrollTop = destination; return }
    const rowHeight = mine.offsetHeight || 66
    const distance = firstEntry ? Math.max(rowHeight, (Math.min(from, 21) - to) * rowHeight) : (Math.min(from, 21) - to) * rowHeight
    const startScroll = Math.max(0, destination + distance)
    list.scrollTop = startScroll
    const actualStart = list.scrollTop
    mine.style.zIndex = '150'
    const rankLabel = mine.querySelector('[data-rank-label]')
    if (rankLabel) rankLabel.textContent = firstEntry ? 'NEW' : `${from}위`
    const badge = document.createElement('span')

      badge.textContent = firstEntry ? '랭킹 첫 진입!' : `${from - to}계단 상승!`

      Object.assign(badge.style, {
        position: 'absolute',
        right: '8px',
         top: '-10px',
        background: 'linear-gradient(135deg, #00C853, #008F45)',
        color: '#FFFFFF',
        border: '1px solid #69F0AE',
        padding: '5px 10px',
        borderRadius: '8px',
        fontSize: '13px',
        fontWeight: '900',
        pointerEvents: 'none',
        zIndex: '100',
        whiteSpace: 'nowrap',
        boxShadow: '0 3px 10px rgba(0,200,83,.45)'
      })

      mine.appendChild(badge)

const badgeAnimation = badge.animate([
  { opacity: 0, transform: 'translateY(5px) scale(.8)', offset: 0 },
  { opacity: 1, transform: 'translateY(0) scale(1.1)', offset: .08 },
  { opacity: 1, transform: 'translateY(0) scale(1)', offset: .15 },
  { opacity: 1, transform: 'translateY(0) scale(1)', offset: .8 },
  { opacity: 0, transform: 'translateY(-15px) scale(1)', offset: 1 }
], {
  duration: 2500,
  easing: 'ease-out',
  fill: 'forwards'
})

badgeAnimation.onfinish = () => badge.remove()
    const opts = {duration:950, easing:'linear', fill:'both'}

// 착지 순간 색종이 효과
const confettiNodes = []

const confettiTimer = setTimeout(() => {
  const colors = [
    '#FFD700',
    '#FF5252',
    '#42A5F5',
    '#66BB6A',
    '#E040FB',
    '#FFFFFF',
    '#FF9800'
  ]

  for (let i = 0; i < 36; i++) {
    const particle = document.createElement('span')

    const angle = Math.random() * Math.PI * 2
    const distance = 45 + Math.random() * 100
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance
    const rotation = Math.random() * 720 - 360

    Object.assign(particle.style, {
      position: 'absolute',
      left: `${10 + Math.random() * 80}%`,
      top: '50%',
      width: `${4 + Math.random() * 5}px`,
      height: `${6 + Math.random() * 6}px`,
      background: colors[i % colors.length],
      borderRadius: i % 3 === 0 ? '50%' : '1px',
      pointerEvents: 'none',
      zIndex: '200'
    })

    mine.appendChild(particle)
    confettiNodes.push(particle)

    const animation = particle.animate([
      {
        transform: 'translate(0, 0) rotate(0deg)',
        opacity: 1,
        offset: 0
      },
      {
        transform: `translate(${x}px, ${y - 45}px) rotate(${rotation}deg)`,
        opacity: 1,
        offset: .4
      },
      {
        transform: `translate(${x * 1.2}px, ${y + 100}px) rotate(${rotation * 2}deg)`,
        opacity: 0,
        offset: 1
      }
    ], {
      duration: 2000 + Math.random() * 500,
      easing: 'cubic-bezier(.15,.65,.35,1)',
      fill: 'forwards'
    })

    animation.onfinish = () => particle.remove()
  }
}, opts.duration * .88)
    animations.push(mine.animate([
  {
    transform: `translateY(${distance}px) scale(1)`,
    offset: 0,
    easing: 'ease-out'
  },
  {
    transform: `translateY(${distance}px) scale(1.025)`,
    boxShadow: '0 10px 20px rgba(0,0,0,.4)',
    offset: .08,
    easing: 'cubic-bezier(.42,0,.25,1)'
  },
  {
    transform: 'translateY(-8px) scale(1.025)',
    boxShadow: '0 10px 20px rgba(0,0,0,.4)',
    offset: .78,
    easing: 'cubic-bezier(.55,0,1,1)'
  },
  {
    transform: 'translateY(0) scale(1.025,.95)',
    boxShadow: '0 2px 5px rgba(0,0,0,.4)',
    offset: .88,
    easing: 'ease-out'
  },
  {
    transform: 'translateY(-2px) scale(1,1.015)',
    offset: .94,
    easing: 'ease-in-out'
  },
  {
    transform: 'translateY(0) scale(1)',
    offset: 1
  }
], opts))

list.querySelectorAll('[data-rank-row]').forEach(el => {
  const n = Number(el.dataset.rankRow)

  if (n > to && n <= from) {
    animations.push(el.animate([
      {
        transform: `translateY(-${el.offsetHeight || 66}px)`,
        offset: 0
      },
      {
        transform: `translateY(-${el.offsetHeight || 66}px)`,
        offset: .08,
        easing: 'cubic-bezier(.42,0,.25,1)'
      },
      {
        transform: 'translateY(0)',
        offset: .78
      },
      {
        transform: 'translateY(2px)',
        offset: .88
      },
      {
        transform: 'translateY(0)',
        offset: 1
      }
    ], opts))
  }
})
    let frame, started = performance.now()

const tick = now => {
  const t = Math.min(1, (now - started) / opts.duration)
  const progress = Math.max(

    0,

    Math.min(1, (t - .08) / .70)

  )

  const k = progress * progress * (3 - 2 * progress)

  list.scrollTop = actualStart + (destination - actualStart) * k

  if (t >= .88 && rankLabel) {
    rankLabel.textContent = `${to}위`
  }

  if (t < 1) {
    frame = requestAnimationFrame(tick)
  } else {
    animations.forEach(a => a.cancel())

    // 배지와 폭죽 효과가 끝날 때까지 최상단 유지
    mine.style.zIndex = '150'
  }
}

frame = requestAnimationFrame(tick)

const layerTimer = setTimeout(() => {
  mine.style.zIndex = ''
}, 2600)

return () => {
  cancelAnimationFrame(frame)
  clearTimeout(confettiTimer)
  clearTimeout(layerTimer)

  animations.forEach(a => a.cancel())
  badgeAnimation.cancel()
  confettiNodes.forEach(node => node.remove())

  mine.style.zIndex = ''
  badge.remove()

  if (rankLabel) rankLabel.textContent = `${to}위`
}
  }, [loading, rankingError, activeRise, rankingTab])
  const rankingSkin = {

  panelBg: isSciFi

    ? 'linear-gradient(135deg, #102630, #07131c)'

    : isHorrorParty

      ? 'linear-gradient(135deg, #302020, #181313)'

      : 'linear-gradient(135deg, #f7efdf, #e5d5b8)',

  panelBorder: isSciFi

    ? '#367b91'

    : isHorrorParty

      ? '#783c3c'

      : '#a58a60',

  divider: isSciFi

    ? 'rgba(0,217,245,.2)'

    : isHorrorParty

      ? 'rgba(180,70,70,.25)'

      : 'rgba(120,90,50,.25)',

  myBg: isSciFi

    ? 'linear-gradient(90deg, #12485c, #10303e)'

    : isHorrorParty

      ? 'linear-gradient(90deg, #632626, #382020)'

      : 'linear-gradient(90deg, #e8c77f, #fff0c8)',

  myBorder: isSciFi

    ? '#00E5FF'

    : isHorrorParty

      ? '#b54b4b'

      : '#c69a48',

  text: isSciFi || isHorrorParty

    ? '#f5f5f5'

    : '#3d3021'

}


  return <div style={{position:'fixed', inset:0, zIndex:100, display:'flex', justifyContent:'center', background:'#242628'}}>
    <div style={{position:'relative', isolation:'isolate', width:'100%', maxWidth:480, height:'100dvh', boxSizing:'border-box', display:'flex', flexDirection:'column', padding:'calc(16px + env(safe-area-inset-top)) 20px calc(16px + env(safe-area-inset-bottom))', background:skin.key !== 'default' ? `url(${skin.background}) center / cover no-repeat` : '#F7EBDD'}}>
      {skin.key === 'default' && <DefaultAnimatedBackground />}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8,flexShrink:0}}>
        <div style={{display:'flex',padding:3,gap:3,borderRadius:9,background:'#30271e',border:'1px solid #b69a65'}}>
          {[['score','점수'],['collection','컬렉션']].map(([key,label]) => <button key={key} aria-pressed={rankingTab === key} onClick={() => { if (rankingTab !== key) { playSound('click'); setAvatarMenu(null); setRankingTab(key) } }} style={{height:30,minWidth:64,padding:'0 12px',border:0,borderRadius:6,fontSize:'0.75rem',fontWeight:800,cursor:'pointer',background:rankingTab === key ? '#f2cf83' : 'transparent',color:rankingTab === key ? '#30271e' : '#fff1d5'}}>{label}</button>)}
        </div>
        <button

  aria-label="닫기"

  onClick={() => {

    playSound('click')

    onClose()

  }}

  style={{

    position: 'relative',

    top: 0,

    right: 0,

    width: 28,

    height: 28,

    padding: 0,

    display: 'flex',

    alignItems: 'center',

    justifyContent: 'center',

    borderRadius: '50%',

    border: `1px solid ${rankingSkin.panelBorder}`,

    background: rankingSkin.panelBg,

    color: rankingSkin.text,

    cursor: 'pointer'

  }}

>

  <svg

  width="12"

  height="12"

  viewBox="0 0 24 24"

  fill="none"

  stroke="currentColor"

  strokeWidth="2.5"

  strokeLinecap="round"

  style={{

    position: 'absolute',

    top: '50%',

    left: '50%',

    transform: 'translate(-50%, -50%)',

    display: 'block',

    margin: 0,

    padding: 0

  }}

>

  <path d="M6 6L18 18M18 6L6 18" />

</svg>

</button>
      </div>
      <div style={{position:'relative',display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1.35fr) auto auto',alignItems:'center',gap:6,flexShrink:0,height:76,minHeight:76,boxSizing:'border-box',padding:'8px 10px',marginBottom:12,borderRadius:12,background:rankingSkin.panelBg,border:`2px solid ${rankingSkin.panelBorder}`,boxShadow:'0 5px 15px rgba(0,0,0,.35), inset 0 0 0 2px rgba(255,255,255,.12)',color:rankingSkin.text,minWidth:0}}>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3,minWidth:0}}>
          <CharAvatar charId={selChar} size={34}/>
          <div style={{fontSize:'0.68rem',fontWeight:700,textAlign:'center',overflowWrap:'anywhere',lineHeight:1.2,maxWidth:'100%'}}>{currentUser?.nickname || 'USER'}</div>
        </div>
        <div style={{fontSize:'0.95rem',fontWeight:800,lineHeight:1.2,textAlign:'center',minWidth:0,overflowWrap:'anywhere'}}>{title}</div>
        <div style={{fontSize:'1rem',fontWeight:900,color:isSciFi?'#78efff':isHorrorParty?'#ffd19a':'#80551f',whiteSpace:'nowrap'}}>{isCollection ? '포스터 수' : `Lv.${level}`}</div>
        <div style={{fontSize:'clamp(1rem, 4.5vw, 1.4rem)',fontWeight:900,color:rankingSkin.text,whiteSpace:'nowrap'}}>{isCollection ? renderPosterCount(myPosterCount) : `${points.toLocaleString()}점`}</div>

      </div>
      <div key={rankingTab} style={{flex:1,minHeight:0,position:'relative',animation:activeRise ? 'none' : 'rankingDrop .3s ease-out both',overflow:'hidden'}}>
        <style>{`@keyframes rankingDrop {from {opacity:0;transform:translateY(-16px)} to {opacity:1;transform:translateY(0)}}`}</style>
        {loading || rankingError || !ranked.length ? <div style={{height:'100%',display:'grid',placeItems:'center',background:rankingSkin.panelBg,border:`2px solid ${rankingSkin.panelBorder}`,borderRadius:12,color:rankingSkin.text}}>{loading ? 'loading...' : rankingError ? '랭킹을 불러오지 못했습니다. 다시 열어 주세요.' : '랭킹 정보가 없습니다'}</div> : <>
                {(() => {
                  const safeRanking = Array.isArray(ranked) ? ranked : []
                  const safeUsers = Array.isArray(users) ? users : []
                  const TOP_LIMIT = 20
                  const myRankIndex = safeRanking.findIndex(
                    r =>
                      String(r.user_id) === String(currentUser?.userId)
                  )
                  const myRank =
                    myRankIndex >= 0
                      ? safeRanking[myRankIndex]?.rank
                      : null
                  const myRankData =
                    myRankIndex >= 0
                      ? safeRanking[myRankIndex]
                      : null
                  return (

                    <div ref={listRef} style={{
                        position: 'relative',
                        background: rankingSkin.panelBg,

                        border: `2px solid ${rankingSkin.panelBorder}`,

                        borderRadius: 12,

                        padding: 6,

                        boxShadow: `

                          0 5px 15px rgba(0,0,0,.35),

                          inset 0 0 0 2px rgba(255,255,255,.12)

                        `,

                        height: '100%',

                        boxSizing: 'border-box',

                        overflowY: 'auto',

                        overflowX: 'hidden',

                        WebkitOverflowScrolling: 'touch',

                        overscrollBehavior: 'contain',

                        scrollbarWidth: 'none'

                    }}>

                      {Array.from({ length: Math.min(TOP_LIMIT, safeRanking.length) }).map((_, i) => {
                        const r = safeRanking[i] || null
                        const char = r ? CHARS.find(c => c.id === r.character_id) : null
                        const isMe =
                          r &&
                            String(r.user_id) === String(currentUser?.userId)
                        const isAnimated = false

                        return (
                          <div key={r?.user_id || i} data-rank-row={r?.rank} data-rank-me={isMe ? "true" : undefined} style={{position:"relative"}}>
                          <div
                            style={{

                            position: 'relative',

                            borderRadius: isMe ? 6 : 0,

                            border: isMe

                              ? `1px solid ${rankingSkin.myBorder}`

                              : '1px solid transparent',

                            borderBottom: isMe

                              ? `1px solid ${rankingSkin.myBorder}`

                              : `1px solid ${rankingSkin.divider}`,

                            background: isMe

                              ? rankingSkin.myBg

                              : 'transparent',

                            color: rankingSkin.text,

                            boxShadow: isMe

                              ? 'inset 0 0 8px rgba(255,255,255,.15)'

                              : 'none',

                            padding: isCollection ? '3px 8px' : '10px 8px',

                            marginBottom: 0,

                            height: 66,
                            boxSizing: 'border-box',
                            minHeight: 66,

                            display: 'flex',

                            alignItems: 'center',

                            gap: 8,

                            animation: isAnimated

                              ? 'fadeUp 0.3s ease forwards'

                              : 'none',

                            opacity: isAnimated ? 0 : 1,

                            animationDelay: `${i * 0.08}s`

                          }}
                          >

                            {/* 순위 */}
<div style={{
  width: 58,
  height: 32,
  flexShrink: 0,

  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',

  background:
    r?.rank === 1
      ? 'linear-gradient(135deg, #a52b20, #68140e)'
      : r?.rank === 2
        ? 'linear-gradient(135deg, #345c76, #193447)'
        : r?.rank === 3
          ? 'linear-gradient(135deg, #48603a, #263b20)'
          : 'transparent',

  border:
    r?.rank === 1
      ? '1.5px solid #d5aa54'
      : r?.rank === 2
        ? '1.5px solid #849eae'
        : r?.rank === 3
          ? '1.5px solid #9ca77a'
          : 'none',

  borderRadius: 4,

  boxShadow: r?.rank <= 3
    ? 'inset 0 0 0 2px rgba(255,255,255,.12)'
    : 'none',

  clipPath: r?.rank <= 3
    ? 'polygon(8% 0, 92% 0, 100% 20%, 100% 80%, 92% 100%, 8% 100%, 0 80%, 0 20%)'
    : 'none'
}}>
  <span data-rank-label style={{
    fontSize: '0.8rem',
    fontWeight: 900,

    color: r?.rank === 1
      ? '#ffdc80'
      : r?.rank <= 3
        ? '#f4e9d3'
        : rankingSkin.text,

    textShadow: r?.rank <= 3
      ? '0 1px 3px rgba(0,0,0,.6)'
      : 'none'
  }}>
    {r ? `${r.rank}위` : '-'}
  </span>
</div>

  {/* 캐릭터 + 📊 */}
  {r ? (
  <div style={{
  position: 'relative',
  width: isCollection ? 64 : 28,
  height: isCollection ? 'auto' : 28,
  display: isCollection ? 'flex' : 'block',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 2,
  flexShrink: 0
  }}>

  {/* 캐릭터 */}
  <div role="button" tabIndex={0} aria-label="캐릭터 메뉴"
    onClick={e => {
      if (!authUser) { showAppToast('로그인 후 이용 가능합니다'); return }
      if (isMe || String(r.user_id) === String(authUser.id)) { openProfile(r); return }
      playSound('click')
      const rect = e.currentTarget.getBoundingClientRect()
      setAvatarMenu(prev => prev?.row.user_id === r.user_id ? null : {
        row: r, left: Math.max(8, Math.min(rect.right + 6, window.innerWidth - 110)),
        top: Math.max(8, Math.min(rect.top, window.innerHeight - 86))
      })
    }}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click() } }}
    style={{cursor:'pointer'}}>
    <CharAvatar charId={r.character_id} size={40}/>
  </div>
  {isCollection && collectionButton(r)}

  </div>
  ) : (
  <div style={{
  width: 28,
  height: 28,
  borderRadius: '50%',
  background: '#f0eeea',
  flexShrink: 0
  }} />
  )}
  {/* 이름 */}
  <div style={{
  flex: 1,
  minWidth: 0,
  marginLeft: isCollection ? 0 : 15,
  }}>
  <div style={{
  fontSize:
  (r?.nickname || '').length >= 13 ? '0.65rem' :
  (r?.nickname || '').length >= 10 ? '0.7rem' :
  (r?.nickname || '').length >= 7 ? '0.8rem' :
  (r?.nickname || '').length >= 5 ? '0.85rem' :
  '0.95rem',
  fontWeight: 700,
  color: r
    ? isSciFi
      ? '#FFFFFF'
      : isHorrorParty
        ? '#f2f2f2'
        : '#1a1814'
    : isSciFi
      ? 'rgba(255,255,255,.35)'
      : isHorrorParty
        ? 'rgba(255,255,255,.35)'
        : '#c0bbb4',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
  }}>
    {r

      ? (r.nickname || char?.name || 'USER')

      : '-'

    }

  </div>

  {r && (

    <div style={{

      fontSize: '0.75rem',

      fontWeight: 700,

      marginTop: 3,

      lineHeight: 1.1,

      color: isSciFi

        ? '#78efff'

        : isHorrorParty

          ? '#ffd19a'

          : '#8B6332'

    }}>

      Lv.{Math.floor(Math.max(0, Number(r.score) || 0) / 50000) + 1}{renderActivity(r)}

    </div>

  )}

  </div>

  {/* 점수 및 최고 연속 정답 기록 */}

<div style={{

  display: 'flex',

  flexDirection: 'column',

  alignItems: 'flex-end',

  justifyContent: 'center',

  gap: 3,

  flexShrink: 0,

  whiteSpace: 'nowrap'

}}>

  {/* 점수 */}

  <div style={{

    fontSize:

  Number(r?.score || 0) >= 1000000000 ? '0.75rem' :

  Number(r?.score || 0) >= 100000000 ? '0.8rem' :

  Number(r?.score || 0) >= 10000000 ? '0.85rem' :

  Number(r?.score || 0) >= 1000000 ? '0.9rem' :

  '1rem',

    fontWeight: 800,

    color: r

      ? isSciFi

        ? '#00E5FF'

        : isHorrorParty

          ? '#f2f2f2'

          : '#1a1814'

          : isSciFi

            ? 'rgba(255,255,255,.35)'

            : isHorrorParty

              ? 'rgba(255,255,255,.35)'

              : '#c0bbb4',

                lineHeight: 1.1

              }}>

                {isCollection ? renderPosterCount(Number(r?.poster_count || 0)) : (r ? Number(r.score || 0).toLocaleString() : '0')}

              </div>

              {/* 최고 연속 정답 기록 */}
              {isCollection && renderTrophies(r)}
              {!isCollection && Number(r?.max_streak || 0) > 0 && (
                <div style={{
                  width: 55,

                  height: 24,

                  boxSizing: 'border-box',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center',

                  gap: 3,

                  fontSize: '0.6rem',

                  fontWeight: 800,

                  padding: 0,

                  borderRadius: 4,

                  whiteSpace: 'nowrap',

                  lineHeight: 1.2,

                  flexShrink: 0,

                  background:

                  r.max_streak >= 20

                    ? (isHorrorParty ? '#39263F' : '#38145C')

                    : r.max_streak >= 10

                      ? (isHorrorParty ? '#632923' : '#A82C18')

                      : r.max_streak >= 5

                        ? (isHorrorParty ? '#493824' : '#FFD580')

                        : (isHorrorParty ? '#38302D' : '#E5E0D5'),

                      color:

                        r.max_streak >= 20 ? '#F0C2FF' :

                        r.max_streak >= 10 ? '#FFE6C0' :

                        r.max_streak >= 5

                          ? (isHorrorParty ? '#D9B879' : '#805000')

                          : (isHorrorParty ? '#BDB0A5' : '#655B4C'),

                                      border: 'none',

                                      boxShadow: 'none',
                                      }}>
                                        {r.max_streak >= 10 ? '🔥' : (

                                        <span style={{

                                          color: r.max_streak >= 5

                                            ? (isHorrorParty ? '#D9B879' : '#805000')

                                            : (isHorrorParty ? '#BDB0A5' : '#655B4C'),

                                          fontSize: r.max_streak >= 5 ? '0.8rem' : '0.65rem',

                                          fontWeight: 900,

                                        }}>

                                          {r.max_streak >= 5 ? '⚡︎' : '◆'}

                                        </span>

                                      )}

                                      {Number(r.max_streak)}연속
                                      </div>
                                    )}

                                  </div>
                          </div>
                          </div>
                        )
                      })}

                      {myRank && myRank > TOP_LIMIT && (
                        <div data-rank-me="true" style={{
                          marginTop: 8,
                          padding: '12px 14px',
                          borderRadius: 14,
                          background: isSciFi
                            ? 'rgba(7,45,60,.95)'
                            : '#fff5f6',

                          border: isSciFi
                            ? '2px solid rgba(0,229,255,.9)'
                            : '2px solid #e8808c',
                          boxShadow: isSciFi
                            ? '0 0 12px rgba(0,217,245,.20)'
                            : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10
                        }}>
                          <div style={{
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            color: isSciFi ? '#FFFFFF' : '#e8808c'
                          }}>
                            내 순위
                          </div>

                          <div style={{
                            fontSize: '1rem',
                            fontWeight: 900,
                            color: isSciFi ? '#00E5FF' : '#e8808c'
                          }}>
                            {myRank}위
                          </div>
                          <CharAvatar charId={selChar} size={28} />
                          <div style={{
                          flex: 1,
                          minWidth: 0
                        }}>
                          <div style={{
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            color: isSciFi ? '#FFFFFF' : undefined,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {myRankData?.nickname || 'USER'}
                          </div>

                          <div style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            marginTop: 3,
                            lineHeight: 1.1,
                            color: isSciFi
                              ? '#78efff'
                              : '#8B6332'
                          }}>
                            Lv.{level}{renderActivity(myRankData)}
                          </div>
                        </div>
                          {/* 내 점수 및 최고 연속 정답 기록 */}

                          <div style={{

                            display: 'flex',

                            flexDirection: 'column',

                            alignItems: 'flex-end',

                            justifyContent: 'center',

                            gap: 4,

                            flexShrink: 0,

                            whiteSpace: 'nowrap'

                          }}>

                            {/* 내 점수 */}

                            <div style={{

                              fontSize: '0.9rem',

                              fontWeight: 900,

                              color: isSciFi ? '#00E5FF' : undefined,

                              lineHeight: 1.1

                            }}>

                              {isCollection ? renderPosterCount(Number(myRankData?.poster_count || 0)) : (displayScore || 0).toLocaleString()}

                            </div>

                            {/* 내 최고 연속 정답 기록 */}
                            {isCollection && renderTrophies(myRankData)}

                            <div style={{

                              fontSize: '0.6rem',

                              fontWeight: 700,

                              color: isSciFi ? '#FFD58A' : '#96703A',

                              lineHeight: 1.1

                            }}>

                              {!isCollection && `최고 ${Number(myRankData?.max_streak || 0)}연속`}

                            </div>

                          </div>
                        </div>
                      )}

                        </div>

                  )

                })()}
</>}
      </div>
      {avatarMenu && <div style={{position:'fixed',inset:0,zIndex:200}} onClick={() => setAvatarMenu(null)}>
        <div onClick={e => e.stopPropagation()} style={{position:'fixed',left:avatarMenu.left,top:avatarMenu.top,width:100,background:'#fff5df',border:'1px solid #a58a60',borderRadius:7,boxShadow:'0 3px 12px #0004',overflow:'hidden'}}>
          <button type="button" onClick={() => openProfile(avatarMenu.row)} style={{width:'100%',height:36,border:0,background:'transparent',color:'#3d3021',fontSize:12,fontWeight:700,cursor:'pointer'}}>프로필 보기</button>
          <button type="button" onClick={() => {playSound('click');setReportTarget(avatarMenu.row);setAvatarMenu(null)}} style={{width:'100%',height:36,border:0,borderTop:'1px solid #d9c7a8',background:'transparent',color:'#a52b20',fontSize:12,fontWeight:700,cursor:'pointer'}}>신고하기</button>
        </div>
      </div>}
      {reportTarget && <ReportConfirmModal message="부적절한 닉네임 신고를 하시겠습니까?" onCancel={() => setReportTarget(null)} onConfirm={submitNicknameReport}/>}
    </div>
  </div>
}
