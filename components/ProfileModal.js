'use client'

import PosterImage from './PosterImage'
import { useState, useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import MovieFlipCard from './MovieFlipCard'
import { playSound, pauseBgmForVideo } from '../library/audioManager'

export default function ProfileModal(props) {

  const {
    editable = false, CHARS = [], onChangeCharacter, onChangeNickname, onRequireApp,
    profileLoadError = false,
    showProfile,
    setShowProfile,
    setToastMessage,
    movieCard,
    showMovieCard,
    setShowMovieCard,
    movieCardFlipped,
    setMovieCardFlipped,
    profileUser,
    profileStats,
    animateStats,
    LEVEL_TITLES,
    recommendStatus,
    loadingDots,
    openMovieRecommend,
    showRecommendModal,
    setShowRecommendModal,
    recommendMovie,
    setTrailerKey,
    CharAvatar,
    setScreen,
    currentUser,
    skipResultAnimation,
    setSkipResultAnimation,
    setCollectionReturnScreen,
    authUser,
    setCollectionTargetUserId,
    showAppToast,
    hasNewLevelTitle,
    lastSeenLevel,
    confirmLevelTitle
  } = props

  const [characterIndex, setCharacterIndex] = useState(0)
  const moveCharacter = direction => setCharacterIndex(prev => (prev + direction + CHARS.length) % CHARS.length)
  const [editor, setEditor] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [pendingNickname, setPendingNickname] = useState(null)
  useEffect(() => {

    if (!showProfile || !editable) {

      setEditor(null)

      setError('')

      setPendingNickname(null)

    }

  }, [showProfile, editable])
  async function save(action, value) {
    if (!Capacitor.isNativePlatform()) { onRequireApp?.(); return }
    if (!editable || saving || !value) return
    setSaving(true); setError('')
    try { await action(value); setEditor(null) }
    catch (e) {

      console.error(e)

      if (e?.message?.includes('NICKNAME_NOT_ALLOWED')) {

        setName('')

        setError('사용할 수 없는 닉네임이에요.')

      } else {

        setError('변경하지 못했습니다. 다시 시도해 주세요.')

      }

    }
    finally { setSaving(false) }
  }
  const iconStyle = { border: 'none', background: 'transparent', color: '#555574', width: 24, height: 24, padding: 0, fontSize: 16, cursor: 'pointer' }
  const pencilStyle = { ...iconStyle, width: 18, height: 18, border: '1px solid #C9B9ED', borderRadius: 4, background: '#F7F5FC', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }
  const editStyle = { border: '1px solid #C9B9ED', borderRadius: 10, background: 'rgba(255,255,255,.75)', color: '#555574', padding: '6px 10px', cursor: 'pointer' }

const genreColors = {

  '드라마': ['#8BA8FF', '#536EDB'],

  '액션': ['#FFBD70', '#F07828'],

  '미스터리/스릴러': ['#8795BA', '#495777'],

  '코미디': ['#FFD96A', '#E6A321'],

  '공포': ['#FF7896', '#E92D50'],

  '로맨스': ['#FF94D5', '#EC3C98'],

  '애니메이션': ['#BCA0FF', '#8653E8'],

  'SF액션': ['#48DFFF', '#F07828'],

  '판타지': ['#B58AFF', '#7141D8'],

  'SF': ['#48E4FF', '#009DCB'],

  '액션코미디': ['#FFD96A', '#F07828'],

  'SF공포': ['#32C5A2', '#B91C46'],

  '판타지액션': ['#B58AFF', '#F07828'],

  'SF판타지': ['#48C6FF', '#8653E8'],

  '판타지공포': ['#B58AFF', '#B91C46']

}

const genreImages = {

  '드라마': '/profile/genres/drama.webp',

  '액션': '/profile/genres/action.webp',

  '미스터리/스릴러': '/profile/genres/thriller.webp',

  '코미디': '/profile/genres/comedy.webp',

  '공포': '/profile/genres/horror.webp',

  '로맨스': '/profile/genres/romance.webp',

  '애니메이션': '/profile/genres/animation.webp',

  'SF액션': '/profile/genres/sf_action.webp',

  '판타지': '/profile/genres/fantasy.webp',

  'SF': '/profile/genres/sf.webp',

  '액션코미디': '/profile/genres/action_comedy.webp',

  'SF공포': '/profile/genres/sf_horror.webp',

  '판타지액션': '/profile/genres/fantasy_action.webp',

  'SF판타지': '/profile/genres/sf_fantasy.webp',

  '판타지공포': '/profile/genres/fantasy_horror.webp'

}

  const rawGenres = Array.isArray(profileStats?.genreStats) ? profileStats.genreStats : []
  const displayGenres = rawGenres
    .filter(g => g && typeof g.genre === 'string' && g.genre.trim())
    .map(g => ({ ...g, percent: Math.max(0, Math.min(100, Number(g.percent) || 0)) }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 3)
  for (const genre of ['액션', '로맨스', 'SF']) {
    if (displayGenres.length >= 3) break
    if (!displayGenres.some(g => g.genre === genre)) displayGenres.push({ genre, percent: 0 })
  }

  const isLoading = !profileStats && !profileLoadError
  const hideTrophies = !Capacitor.isNativePlatform() &&
    (editable || profileUser?.nickname === '외로운웹유저')

  // 레벨업 연출 상태
const actualScore = editable
  ? (currentUser?.score ?? 0)
  : (profileUser?.score ?? 0)

const actualLevel = Math.floor(actualScore / 50000) + 1
const actualExp = actualScore % 50000

const [animatedLevel, setAnimatedLevel] = useState(null)
const [animatedTitleLevel, setAnimatedTitleLevel] = useState(null)
const [animatedExp, setAnimatedExp] = useState(null)
const [levelEffect, setLevelEffect] = useState('')
const [titleEffect, setTitleEffect] = useState('')
const [expTransition, setExpTransition] = useState(false)

useEffect(() => {
  setAnimatedLevel(null)
  setAnimatedTitleLevel(null)
  setAnimatedExp(null)
  setLevelEffect('')
  setTitleEffect('')
  setExpTransition(false)

  if (
    !showProfile ||
    !editable ||
    !hasNewLevelTitle ||
    isLoading ||
    profileLoadError
  ) return

  const timers = []
  let time = 0

  const schedule = (fn, delay) => {
    time += delay
    timers.push(setTimeout(fn, time))
  }

  const startLevel = Math.max(1, lastSeenLevel)
  const targetLevel = actualLevel

  setAnimatedLevel(startLevel)
  setAnimatedTitleLevel(startLevel)
  setAnimatedExp(0)

  for (
    let level = startLevel + 1;
    level <= targetLevel;
    level++
  ) {
    // 현재 레벨 경험치 충전
    schedule(() => {
      setExpTransition(true)
      setAnimatedExp(50000)
    }, 200)

    // 기존 레벨 숫자 사라짐
    schedule(() => {
      setLevelEffect('levelOut')
    }, 650)

    // 새로운 레벨 등장 및 게이지 초기화
    schedule(() => {
      playSound('levelup')
      setAnimatedLevel(level)
      setLevelEffect('levelIn')
      setExpTransition(false)
      setAnimatedExp(0)
    }, 250)

    // 레벨 후광
    schedule(() => {
      setLevelEffect('levelGlow')
    }, 350)

    // 기존 타이틀 눕기
    schedule(() => {
      setLevelEffect('')
      setTitleEffect('titleFall')
    }, 250)

    // 새로운 타이틀 일어서기
    schedule(() => {
      setAnimatedTitleLevel(level)
      setTitleEffect('titleRise')
    }, 300)

    // 타이틀 전체 후광
    schedule(() => {
      setTitleEffect('titleGlow')
    }, 400)

    schedule(() => {
      setTitleEffect('')
    }, 450)
  }

  // 최종 레벨의 실제 경험치 충전
  schedule(() => {
    setExpTransition(true)
    setAnimatedExp(actualExp)
  }, 200)

  // 연출 완료
  schedule(() => {
    setAnimatedLevel(null)
    setAnimatedTitleLevel(null)
    setAnimatedExp(null)
    setLevelEffect('')
    setTitleEffect('')
    setExpTransition(false)
    confirmLevelTitle?.()
  }, 700)

  return () => {
    timers.forEach(clearTimeout)
  }
}, [
  showProfile,
  editable,
  hasNewLevelTitle,
  isLoading,
  profileLoadError,
  lastSeenLevel,
  actualLevel,
  actualExp
])

if (!showProfile) return null

  return (
    <>
     <style>{`

     .profile-avatar-ring {
  position: relative;
  display: inline-flex;
  border-radius: 50%;
  padding: 2px;
  zIndex: 5
  background: #A99ACD;
  overflow: visible;
  box-shadow: 0 0 5px rgba(130, 100, 200, .25);
}

.profile-avatar-ring::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  padding: 2px;
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    transparent 260deg,
    #BCA4FF 300deg,
    #FFFFFF 345deg,
    transparent 360deg
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
  animation: profileRingSpin 7s linear infinite;
}

@keyframes profileRingSpin {
  0% {
    transform: rotate(0deg);
    opacity: 0;
  }
  5% {
    opacity: 1;
  }
  52% {
    opacity: 1;
  }
  57.14% {
    transform: rotate(360deg);
    opacity: 0;
  }
  100% {
    transform: rotate(360deg);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile-avatar-ring::after {
    animation: none;
    opacity: 0;
  }
}
        
        @keyframes levelOut {
          from {
            transform: translateY(0);
            opacity: 1;
          }
          to {
            transform: translateY(-18px);
            opacity: 0;
          }
        }

        @keyframes levelIn {
          0% {
            transform: translateY(18px) scale(.85);
            opacity: 0;
          }
          65% {
            transform: translateY(0) scale(1.18);
            opacity: 1;
          }
          100% {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        @keyframes levelGlow {
          0%, 100% {
            filter: none;
          }
          50% {
            filter: drop-shadow(0 0 7px #FFD700);
          }
        }

        @keyframes titleFall {
          from {
            transform: perspective(350px) rotateX(0deg);
            opacity: 1;
          }
          to {
            transform: perspective(350px) rotateX(90deg);
            opacity: 0;
          }
        }

        @keyframes titleRise {
          from {
            transform: perspective(350px) rotateX(90deg);
            opacity: 0;
          }
          to {
            transform: perspective(350px) rotateX(0deg);
            opacity: 1;
          }
        }

        @keyframes titleGlow {
          0%, 100% {
            text-shadow: none;
          }
          50% {
            text-shadow:
              0 0 3px #FFFFFF,
              0 0 8px #FFD700,
              0 0 18px #FFD700,
              0 0 28px #FFB700;
          }
        }

        @keyframes profileBgFlow {
        0%, 100% {
          background-position: 0% 0%, 100% 100%, 0% 0%;
        }
        50% {
          background-position: 100% 100%, 0% 0%, 100% 100%;
        }
      }
        @media (prefers-reduced-motion: reduce) {
          @keyframes profileBgFlow {
            0%, 100% {
              background-position: 0% 0%, 100% 100%, center;
            }
          }
        }
      `}</style>

      {/* 🔥 프로필 팝업 */}
      {showProfile && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 110
        }}>
          <div style={{
            transform: 'scale(0.88)',
            transformOrigin: 'center center'
          }}>
            <div style={{
              width: '92vw',
              maxWidth: 460,
              height: editable ? 'min(650px, 88dvh)' : 'min(590px, 88dvh)',
              maxHeight: '88vh',
              overflowY: 'auto',
              overflowX: 'hidden',
              scrollbarWidth: 'none',
              boxSizing: 'border-box',
              backgroundColor: '#F7F5FC',
              backgroundImage: `
                radial-gradient(ellipse at 20% 20%, rgba(190,120,255,.16), transparent 55%),
                radial-gradient(ellipse at 80% 80%, rgba(70,190,255,.15), transparent 55%),
                url('/profile/background.webp')
              `,
              backgroundSize: '160% 160%, 160% 160%, 115% 115%',
              backgroundPosition: '0% 0%, 100% 100%, center',
              backgroundRepeat: 'no-repeat',
              animation: 'profileBgFlow 18s ease-in-out infinite',
              borderRadius: 24,
              border: '1.5px solid #FFFFFF',
              padding: '16px 16px',
              boxShadow: '0 12px 40px rgba(30,25,65,.22)',
              position: 'relative'
            }}>
              {/* 닫기 */}
              <div
                onClick={() => {

                  if (saving) return

                  if (editable && hasNewLevelTitle) {

                    confirmLevelTitle?.()

                  }

                  setShowProfile(false)

                }}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: '#f5f3ef',
                  border: '1px solid #e8e4dd',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 2
                }}>
                <span style={{
                  color: '#1a1814',
                  fontSize: 16,
                  fontWeight: 700
                }}>
                  ×
                </span>
              </div>


              {isLoading || profileLoadError ? (
                <div role="status" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555574', fontSize: '0.95rem', fontWeight: 600 }}>
                  {profileLoadError ? '프로필을 불러오지 못했습니다.' : 'loading...'}
                </div>
              ) : <>
              {/* 상단텍스트 영역 */}
              <div style={{
                textAlign: 'center',
                marginBottom: 7
              }}>

                {/* 작은 라벨 */}
                <div style={{
                  fontSize: '0.65rem',

                  letterSpacing: '0.28em',

                  color: '#858097',

                  fontWeight: 700,

                  marginBottom: 5
                }}>
                  CINECLUE TITLE
                </div>

                {/* 🔥 점수 기반 계산 */}
                {(() => {

                  const displayScore = actualScore

                  const displayLevel =
                    animatedLevel ?? actualLevel

                  const displayTitleLevel =
                    animatedTitleLevel ?? actualLevel

                  const displayCurrentExp =
                    animatedExp ?? actualExp

                  const displayLevelPercent =
                    (displayCurrentExp / 50000) * 100

                  return (
                    <>

                      {/* 타이틀 */}
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: 900,
                        color: '#191925',
                        letterSpacing: '-0.05em',
                        lineHeight: 1.15,
                        transformOrigin: 'center bottom',
                        animation:
                          titleEffect === 'titleFall'
                            ? 'titleFall 0.3s ease-in both'
                            : titleEffect === 'titleRise'
                              ? 'titleRise 0.4s ease-out both'
                              : titleEffect === 'titleGlow'
                                ? 'titleGlow 0.45s ease-in-out both'
                                : 'none'
                      }}>
                        {LEVEL_TITLES[
                          Math.min(displayTitleLevel, 100)
                        ]}
                      </div>

                      {/* 캐릭터 및 닉네임 */}
                      {(editable || profileUser) && <div style={{ display: 'flex', justifyContent: 'center', marginTop: 7 }}> 
                        <div style={{ position: 'relative' }}>
                          <div className="profile-avatar-ring">

                          <div style={{

                            width: 56,

                            height: 56,

                            display: 'flex',

                            alignItems: 'center',

                            justifyContent: 'center',

                            transform: 'scale(1.25)',

                            overflow: 'visible'

                          }}>

                            <CharAvatar

                              charId={editable ? currentUser?.charId : (profileUser?.character_id ?? profileUser?.charId)}

                              size={56}

                            />

                          </div>

                        </div>
                          {editable && <button type="button" aria-label="캐릭터 변경" disabled={saving || !CHARS.length} style={{ ...pencilStyle, position: 'absolute', right: -4, bottom: -2 }} onClick={() => { playSound('click'); if (!Capacitor.isNativePlatform()) { onRequireApp?.(); return }; setCharacterIndex(Math.max(0, CHARS.findIndex(c => c.id === currentUser?.charId))); setEditor('character'); setError('') }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" /></svg></button>}
                        </div>
                      </div>}
                      <div style={{ fontSize: '0.95rem', color: '#555574', marginTop: 4, fontWeight: 600, minHeight: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {editable && editor === 'name' ? (
                          <form

                          style={{

                            position: 'relative',

                            width: '55%',

                            maxWidth: 190

                          }}

                          onSubmit={e => {

                            e.preventDefault()

                            if (saving || !name.trim()) return

                            playSound('click')

                            setError('')

                            setPendingNickname(name.trim())

                          }}

                        >
                            <input autoFocus aria-label="새 닉네임" maxLength={20} value={name} disabled={saving} onChange={e => setName(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', height: 26, textAlign: 'center', fontSize: 16, color: '#555574', border: 'none', borderBottom: '1px solid #A99AD4', background: 'transparent', outline: 'none' }} />
                            <div style={{ position: 'absolute', left: '100%', top: 0, display: 'flex', gap: 2 }}>
                              <button aria-label="저장" disabled={saving || !name.trim()} style={iconStyle}>✓</button>
                              <button type="button" aria-label="취소" disabled={saving} style={iconStyle} onClick={() => setEditor(null)}>×</button>
                            </div>
                          </form>
                        ) : <span style={{ position: 'relative', maxWidth: '75%', overflowWrap: 'anywhere' }}>
                          {(editable ? currentUser?.nickname : profileUser?.nickname) || '-'}
                          {editable && <button type="button" aria-label="닉네임 변경" disabled={saving} style={{ ...pencilStyle, position: 'absolute', left: '100%', bottom: 0, marginLeft: 3 }} onClick={() => { playSound('click'); if (!Capacitor.isNativePlatform()) { onRequireApp?.(); return }; setName(currentUser?.nickname || ''); setEditor('name'); setError('') }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z" /></svg></button>}
                        </span>}
                      </div>
                      {editable && editor !== 'character' && error && (

                        <div role="alert" style={{

                          color: '#A52A50',

                          fontSize: '0.72rem',

                          fontWeight: 500,

                          marginTop: 4,

                          textAlign: 'center'

                        }}>

                          {error}

                        </div>

                      )}
                      {/* 유저 ID */}
                      {editable && <div style={{
                        fontSize: '0.6rem',
                        fontWeight: 500,
                        color: '#858097',
                        textAlign: 'left',
                        paddingLeft: 14,
                        marginTop: 8,
                        marginBottom: 5,
                        overflowWrap: 'anywhere',
                        userSelect: 'text'
                      }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 6
                        }}>
                          <span>ID: {currentUser?.userId || '-'}</span>
                          {Capacitor.isNativePlatform() && (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              whiteSpace: 'nowrap'
                            }}>
                              {!authUser ? '확인 중' :
                                authUser.identities?.some(i => i.provider === 'google') ? (
                                  <>
                                    <img src="/google.webp" alt="구글"
                                      style={{width:11,height:11,objectFit:'contain'}} />
                                    <span>연동</span>
                                  </>
                                ) : authUser.identities?.some(i => i.provider === 'kakao') ? (
                                  <>
                                    <img src="/kakao.webp" alt="카카오톡"
                                      style={{width:11,height:11,objectFit:'contain'}} />
                                    <span>연동</span>
                                  </>
                                ) : '미연동'}
                            </span>
                          )}
                        </span>
                      </div>}

                      {/* 레벨바 영역 */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        marginTop: editable ? 0 : 8,
                        marginBottom: 16,
                        padding: '9px 12px',
                        borderRadius: 16,
                        border: '1px solid #C9B9ED',
                        background: 'rgba(255,255,255,.48)'
                      }}>

                          {/* 레벨 */}
                          <div style={{
                            fontSize: '1.5rem',
                            fontWeight: 900,
                            fontStyle: 'italic',
                            letterSpacing: '-0.06em',
                            background: 'linear-gradient(135deg,#C83CEB,#5143C8)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            whiteSpace: 'nowrap',
                            flexShrink: 0, 
                            paddingRight: 8,
                            paddingLeft: 2,

                            lineHeight: 1.3,

                            animation:

                              levelEffect === 'levelOut'

                                ? 'levelOut 0.25s ease-in both'

                                : levelEffect === 'levelIn'

                                  ? 'levelIn 0.35s ease-out both'

                                  : levelEffect === 'levelGlow'

                                    ? 'levelGlow 0.25s ease-in-out both'

                                    : 'none',
                          }}>
                            Lv. {displayLevel}
                          </div>

                          {/* EXP 영역 */}
                          <div style={{
                            flex: 1,
                            minWidth: 0
                          }}>

                            <div style={{
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              color: '#555574',
                              textAlign: 'right',
                              marginBottom: 6,
                              whiteSpace: 'nowrap'
                            }}>
                              {displayCurrentExp.toLocaleString()} / 50,000 EXP
                            </div>

                            {/* 게이지 배경 */}
                            <div style={{
                              height: 10,
                              background: '#DFDDE9',
                              borderRadius: 999,
                              overflow: 'hidden'
                            }}>

                              {/* 게이지 컬러 */}
                              <div style={{
                                width: `${displayLevelPercent}%`,
                                height: '100%',
                                borderRadius: 999,
                                background: `
                                  linear-gradient(
                                    90deg,
                                    #C34AF5 0%,
                                    #8555FF 28%,
                                    #408CFF 58%,
                                    #00D9EF 100%
                                  )
                                `,
                                transition: expTransition

                                  ? 'width 0.6s ease-out'

                                  : 'none'
                              }} />

                            </div>
                          </div>
                        </div>

                      {/* 그래프 영역 */}
                      <div style={{
                        display: 'grid',

                        gridTemplateColumns: hideTrophies ? '1fr 1fr 1fr 1.05fr' : '1fr .75fr 1fr 1fr 1.05fr',

                        gap: 0,

                        marginBottom: 16,

                        padding: '10px 4px',

                        border: '1px solid #D1C7E9',

                        borderRadius: 16,

                        background: 'rgba(255,255,255,.55)'
                      }}>
                        {[
                          [
                            '총 점수',
                            displayScore.toLocaleString()
                          ],
                          [
                            '트로피',
                            profileStats?.totalTrophies == null ? '–' : `${Number(profileStats.totalTrophies).toLocaleString()}개`
                          ],
                          [
                            '플레이 시간',
                            `${Math.floor((profileStats?.totalSeconds || 0) / 3600)}h ${Math.floor(
                              ((profileStats?.totalSeconds || 0) % 3600) / 60
                            )
                            }m`
                          ],
                          [
                            '선호 장르',
                            profileStats?.favoriteGenres?.[0] || '-'
                          ],
                          [

                          '최근 플레이',

                          profileStats?.lastPlayed

                            ? new Date(

                                /(?:Z|[+-]\d{2}:\d{2})$/i.test(profileStats.lastPlayed)

                                  ? profileStats.lastPlayed

                                  : `${profileStats.lastPlayed}Z`

                              ).toLocaleDateString('ko-KR', {

                                timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric'

                              }).replace(/\s/g, '').replace(/\.$/, '')

                            : '-'

                        ]
                        ].filter(([k]) => !hideTrophies || k !== '트로피').map(([k, v], i, items) => (

                        <div

                          key={i}

                          style={{

                            minWidth: 0,

                            padding: '2px 3px',

                            textAlign: 'center',

                            borderRight: i < items.length - 1

                              ? '1px solid #DAD6E7'

                              : 'none'

                          }}

                        >

                          <div style={{

                            fontSize: '0.62rem',

                            color: '#77758A',

                            marginBottom: 5,

                            fontWeight: 600,

                            whiteSpace: 'nowrap'

                          }}>

                            {k}

                          </div>

                          <div style={{

                            fontSize: k === '최근 플레이' ? '0.68rem' : '0.78rem',

                            fontWeight: 800,

                            color: '#292940',

                            lineHeight: 1.3,

                            overflowWrap: 'anywhere'

                          }}>

                            {v}

                          </div>

                        </div>

                      ))}
                      </div>

                    </>
                  )

                })()}
              </div>


              {/* 장르숙련도 영역 */}
              <div style={{
                border: '1px solid #C9B9ED',
                borderRadius: 18,
                background: 'rgba(255,255,255,.65)',
                overflow: 'hidden'
              }}>

                {/* 헤더 */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 12px',
                  background: 'linear-gradient(110deg,#F1E5FC,#E9EDFC)',
                  borderBottom: '1px solid #E2D9F0',
                  gap: 8
                }}>

                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7
                    }}>

                      {/* 그래프 아이콘 */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 2,
                        height: 16
                      }}>
                        {[6, 11, 16].map((h, i) => (
                          <span key={i} style={{
                            width: 4,
                            height: h,
                            borderRadius: 1,
                            background: [
                              '#D44CF5',
                              '#A16AFF',
                              '#5978FF'
                            ][i]
                          }} />
                        ))}
                      </div>

                      <span style={{
                        fontSize: '0.95rem',
                        fontWeight: 900,
                        color: '#25243B'
                      }}>
                        장르 숙련도
                      </span>
                    </div>

                    <div style={{
                      fontSize: '0.65rem',
                      color: '#858098',
                      marginTop: 4,
                      fontWeight: 500
                    }}>
                      정답 기록 기반 영화 성향 분석
                    </div>
                  </div>

                  {/* TOP 3 */}
                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: 900,
                    color: '#963CF0',
                    whiteSpace: 'nowrap'
                  }}>
                    TOP 3
                  </div>
                </div>

                {/* 장르 리스트 */}
                <div style={{
                  padding: '4px 12px'
                }}>

                  {displayGenres.map((g, i) => {

                      const [lightColor, darkColor] =
                        genreColors[g.genre] ||
                        ['#BCA0FF', '#805BD8']

                      const genreImage = genreImages[g.genre]

                      let rankLabel = 'BEGINNER'

                      if (g.percent >= 80) {
                        rankLabel = 'MASTER'
                      } else if (g.percent >= 60) {
                        rankLabel = 'EXPERT'
                      } else if (g.percent >= 40) {
                        rankLabel = 'ADVANCED'
                      } else if (g.percent >= 20) {
                        rankLabel = 'INTERMEDIATE'
                      }

                      const rankColors = {
                        BEGINNER: ['#F0EDF7', '#C9C1DE', '#62577F'],
                        INTERMEDIATE: ['#E5F2FF', '#A5C7F5', '#3765A3'],
                        ADVANCED: ['#EEE5FF', '#BCA1F2', '#7950C4'],
                        EXPERT: ['#FFE9EF', '#F3A3BA', '#C54070'],
                        MASTER: ['#FFF1CF', '#E7C471', '#A47720']
                      }

                      const [rankBg, rankBorder, rankText] =
                        rankColors[rankLabel]

                      return (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '9px 0',
                            borderBottom: i < 2
                              ? '1px solid #E5E0EE'
                              : 'none'
                          }}
                        >

                          {/* 장르 대표 이미지 */}

                          <div style={{

                            width: 36,

                            height: 36,

                            flexShrink: 0,

                            overflow: 'hidden',

                            background: 'transparent',

                            display: 'flex',

                            alignItems: 'center',

                            justifyContent: 'center'

                          }}>

                            {genreImage && (

                              <img

                                src={genreImage}

                                alt={g.genre}

                                style={{

                                  width: '100%',

                                  height: '100%',

                                  objectFit: 'contain',

                                  filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.15))'

                                }}

                              />

                            )}

                          </div>

                          {/* 장르명 */}
                          <div style={{
                            width: 54,
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            color: '#25243B',
                            flexShrink: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {g.genre}
                          </div>

                          {/* 게이지 */}
                          <div style={{
                            flex: 1,
                            minWidth: 0,
                            height: 9,
                            background: '#E1DFEA',
                            borderRadius: 999,
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: animateStats
                                ? `${Math.max(0, Math.min(100, g.percent))}%`
                                : '0%',
                              height: '100%',
                              background: `linear-gradient(
                                90deg,
                                ${lightColor},
                                ${darkColor}
                              )`,
                              borderRadius: 999,
                              transition: `width 0.8s
                                cubic-bezier(.22,.61,.36,1)
                                ${i * 0.08}s`
                            }} />
                          </div>

                          {/* 퍼센트 */}
                          <div style={{
                            width: 34,
                            textAlign: 'right',
                            fontSize: '0.8rem',
                            fontWeight: 900,
                            color: darkColor,
                            flexShrink: 0
                          }}>
                            {g.percent}%
                          </div>

                          {/* 숙련도 등급 */}
                          <div style={{
                            width: 72,
                            height: 24,
                            borderRadius: 999,
                            border: `1px solid ${rankBorder}`,
                            background: rankBg,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.58rem',
                            fontWeight: 800,
                            color: rankText,
                            flexShrink: 0
                          }}>
                            {rankLabel}
                          </div>

                        </div>
                      )
                    })}
                </div>
              </div>

              </>}
              {editable && !isLoading && !profileLoadError && editor === 'character' && CHARS.length > 0 && (
  <div style={{

    position: 'absolute',

    inset: 0,

    zIndex: 30,

    background: 'rgba(247, 245, 252, 0.72)',

    backdropFilter: 'blur(1px)',

    WebkitBackdropFilter: 'blur(1px)',

    borderRadius: 20,

    display: 'flex',

    flexDirection: 'column',

    alignItems: 'center',

    justifyContent: 'center',

    overflow: 'hidden'

  }}>


    {/* 캐릭터 슬라이더 */}
<div style={{
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 20,
  width: '100%',
  height: 184
}}>

  {/* 왼쪽 화살표 */}
  <button
    aria-label="이전 캐릭터"
    disabled={saving}
    onClick={() => {
      playSound('click')
      moveCharacter(-1)
    }}
    style={{
      background: 'transparent',
      border: 'none',
      fontSize: 40,
      fontWeight: 300,
      color: '#746e65',
      cursor: 'pointer',
      padding: '8px 12px'
    }}>
    ‹
  </button>

  {/* 중앙 캐릭터 */}
  <div style={{ position: 'relative', flexShrink: 0 }}>
  <button
    disabled={saving}
    onClick={() => {
      playSound('click')
      save(onChangeCharacter, CHARS[characterIndex].id)
    }}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: '50%',
      border: 'none',
      padding: 3,
      background: '#963CF0',
      cursor: 'pointer',
      flexShrink: 0
    }}>

    <CharAvatar
      charId={CHARS[characterIndex].id}
      size={160}
    />

  </button>
    <button type="button" aria-label="캐릭터 선택 취소" disabled={saving} onClick={() => { setEditor(null); setError('') }} style={{ ...iconStyle, position: 'absolute', bottom: 'calc(100% + 20px)', left: '50%', transform: 'translateX(-50%)', zIndex: 2, width: 24, height: 24, background: '#fff', borderRadius: '50%' }}>×</button>
  </div>

  {/* 오른쪽 화살표 */}
  <button
    aria-label="다음 캐릭터"
    disabled={saving}
    onClick={() => {
      playSound('click')
      moveCharacter(1)
    }}
    style={{
      background: 'transparent',
      border: 'none',
      fontSize: 40,
      fontWeight: 300,
      color: '#746e65',
      cursor: 'pointer',
      padding: '8px 12px'
    }}>
    ›
  </button>

</div>

    {/* 캐릭터 이름 */}
    <div style={{
      textAlign: 'center',
      fontSize: '0.9rem',
      fontWeight: 800,
      color: '#1a1814',
      marginTop: 8
    }}>
      {CHARS[characterIndex].name}
    </div>

    {error && <div role="alert" style={{ color: '#A52A50' }}>{error}</div>}
  </div>
)}
            </div>

          </div>

        </div>

      )}

      {/* 닉네임 변경 확인 팝업 */}
        {showProfile && editable && pendingNickname !== null && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 3000,
              background: 'rgba(0,0,0,0.4)',
              backdropFilter: 'blur(2px)',
              WebkitBackdropFilter: 'blur(2px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label="닉네임 변경 안내"
              style={{
                width: '100%',
                maxWidth: 270,
                boxSizing: 'border-box',
                background: '#F7F5FC',
                border: '1.5px solid #FFFFFF',
                borderRadius: 18,
                padding: '18px 16px 16px',
                boxShadow: '0 12px 40px rgba(30,25,65,.25)',
                textAlign: 'center'
              }}
            >
              {/* 타이틀 */}
              <div style={{
                fontSize: '0.95rem',
                fontWeight: 900,
                color: '#25243B',
                marginBottom: 12
              }}>
                닉네임 변경 안내
              </div>

              {/* 변경할 닉네임 */}
              <div style={{
                padding: '12px 10px',
                borderRadius: 12,
                border: '1px solid #C9B9ED',
                background: '#FFFFFF',
                color: '#555574',
                fontSize: '1rem',
                fontWeight: 800,
                overflowWrap: 'anywhere',
                marginBottom: 16
              }}>
                {pendingNickname}
              </div>

              {/* 운영 정책 안내 */}
              <div style={{
                fontSize: '0.72rem',
                lineHeight: 1.5,
                color: '#A52A50',
                wordBreak: 'keep-all',
                marginBottom: 12
              }}>
                정치·종교적 갈등, 욕설, 혐오 등
                부적절한 닉네임 사용시 임의로 계정이 삭제될 수 있습니다.
              </div>

              <div style={{
                fontSize: '0.85rem',
                color: '#555574',
                fontWeight: 600,
                marginBottom: 20
              }}>
                이 닉네임으로 변경할까요?
              </div>

              {/* 버튼 */}
              <div style={{
                display: 'flex',
                gap: 8
              }}>
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    playSound('click')
                    setPendingNickname(null)
                  }}
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: 12,
                    border: '1px solid #C9B9ED',
                    background: '#FFFFFF',
                    color: '#555574',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  취소
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSound('click')

                    const value = pendingNickname
                    setPendingNickname(null)
                    save(onChangeNickname, value)
                  }}
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg,#963CF0,#5978FF)',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  변경
                </button>
              </div>
            </div>
          </div>
        )}  

      {showRecommendModal && recommendMovie && (
        <div
          onClick={() =>
            setShowRecommendModal(false)
          }
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.22)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24
          }}>

          <div
            onClick={(e) =>
              e.stopPropagation()
            }
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 320,
              borderRadius: 24,
              background: '#fff',
              padding: 18,
              boxShadow: '0 18px 48px rgba(0,0,0,0.18)'
            }}>

            {/* 🎬 버튼 */}
            {recommendMovie?.youtubeKey && (
              <div style={{
                position: 'absolute',
                top: 14,
                right: 14,
                zIndex: 5
              }}>

                <div onClick={() => {
                  pauseBgmForVideo()
                  setTrailerKey(recommendMovie.youtubeKey)
                }}

                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.9)',
                    border: '1px solid #ece7df',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: '1.05rem',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.12)'
                  }}>
                  🎬
                </div>
              </div>
            )}



            {/* 포스터 카드 재사용 */}
            <div style={{
              textAlign: 'center'
            }}>

              {/* 포스터 */}
              <PosterImage
                movie={recommendMovie} size="w500"
                alt=""
                style={{
                  width: '60%',
                  maxWidth: 220,
                  borderRadius: 18,
                  marginBottom: 10,
                  boxShadow: '0 14px 34px rgba(0,0,0,0.18)'
                }} />


              {/* 제목 */}
              <div style={{
                fontSize: '1.18rem',
                fontWeight: 900,
                color: '#1a1814',
                lineHeight: 1.3,
                marginBottom: 8
              }}>

                {recommendMovie.title}
              </div>


              {/* 평점 */}
              <div style={{
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#ff5f73',
                marginBottom: 10
              }}>
                ★ {Number(recommendMovie.vote_average).toFixed(1)} / 10
              </div>


              {/* 감독 */}
              <div style={{
                fontSize: '0.8rem',
                color: '#666',
                marginBottom: 2,
                lineHeight: 1.5
              }}>

                감독 · {
                  recommendMovie.credits?.crew
                    ?.find(p => p.job === 'Director')
                    ?.name || '-'
                }
              </div>


              {/* 배우 */}
              <div style={{
                fontSize: '0.8rem',
                color: '#666',
                marginBottom: 15,
                lineHeight: 1.5
              }}>

                출연 · {
                  recommendMovie.credits?.cast
                    ?.slice(0, 3)
                    ?.map(a => a.name)
                    ?.join(' · ')
                  || '-'
                }
              </div>


              {/* 시놉시스 */}
              <div style={{
                fontSize: '0.7rem',
                color: '#666',
                lineHeight: 1.75,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>

                {recommendMovie.overview}
              </div>
            </div>
          </div>
        </div>
      )}


     
    </>
  )
}