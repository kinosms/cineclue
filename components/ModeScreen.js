'use client'
import { playSound } from '../library/audioManager'
import SettingsMenu from './SettingsMenu'
import { useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { irisNavigate, irisReveal } from '../library/videoShopTransition'
import ModeEffects from './ModeEffects'

export default function ModeScreen(props) {

  const {
    appLaunchBlocked = false,
    modeStats = {},
    resetRecords, resetBusy,
    collectionSharing, sharingBusy, changeCollectionSharing,
    setQuizMode,
    quizMode,
    ERA_MODES,
    selGrade,
    isGuestLocked,
    toggleGrade,
    THEME_MODES,
    setShowLogin,
    loading,
    loadMovies,
    setScreen,
    authUser,
    posterCount,
    setCollectionReturnScreen,
    setToastMessage,
    showAppToast, 
    showSettings,
    setShowSettings,
    menuItems,
    settingsPage,
    setSettingsPage,
    logout,
    bgmOn,
    setBgmOn,
    sfxOn,
    setSfxOn,
    screen,
    currentUser,
    lives,
    hasNewLevelTitle,
    onOpenRanking,
    onOpenTrophy,
    earnedTrophyCount, hasNewTrophy, unlockedModes = [], trophyReady, retryTrophies,
    onOpenVideoShop, onOpenDeveloper, movieSearchClient, movieSearchNormalize, onSearchMovie
  } = props

  const router = useRouter()
  useEffect(() => { if (screen === 'grade') irisReveal() }, [screen])
  const startingRef = useRef(false)
  const [modeColumns, setModeColumns] = useState(3)
  const menuButtonStyle = {

  position: 'relative',

  width: '100%',

  height: 86,

  display: 'flex',

  flexDirection: 'column',

  alignItems: 'center',

  justifyContent: 'center',

  border: 'none',

  background: 'transparent',

  cursor: 'pointer',

  padding: 0,

  gap: 4

}

const menuLabelStyle = {

  fontSize: 12,

  fontWeight: 600,

  color: '#374151',

  lineHeight: '16px',

  whiteSpace: 'nowrap'

}

const menuIconStyle = {

  width: 64,

  height: 64,

  maxWidth: '100%',

  objectFit: 'contain',

  flexShrink: 0

}

const menuNotificationStyle = {
  position: 'absolute',
  top: -3,
  right: -3,
  width: 10,
  height: 10,
  boxSizing: 'border-box',
  borderRadius: '50%',
  background: '#FF3B30',
  border: '1px solid #FFFFFF',
  boxShadow: '0 0 4px rgba(255,59,48,0.5)',
  zIndex: 3,
  pointerEvents: 'none'
}

const menuNotificationIconWrap = {
  position: 'relative',
  width: 64,
  maxWidth: '100%',
  height: 64,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0
}

const menuBadgeStyle = {

  position: 'absolute',

  right: 4,

  bottom: 20,

  minWidth: 17,

  height: 17,

  padding: '0 4px',

  boxSizing: 'border-box',

  borderRadius: 999,

  background: '#B83A3A',

  border: '1px solid rgba(255,255,255,0.25)',

  color: '#FFFFFF',

  fontSize: '0.65rem',

  fontWeight: 900,

  display: 'flex',

  alignItems: 'center',

  justifyContent: 'center',

  whiteSpace: 'nowrap'

}

const attendanceDays = key => ['horror','hk','sf'].includes(key) ? 3 : ['action','romance','comedy'].includes(key) ? 10 : 0
const attendanceLocked = key => attendanceDays(key) > 0 && !unlockedModes.includes(key)
async function handleModeStart(m) {

  if (loading || startingRef.current) return

  if (isGuestLocked(m)) {

    showAppToast('로그인 후 이용 가능합니다')

    return

  }

  if (attendanceLocked(m.key)) {
    if (!authUser) showAppToast('로그인 후 이용 가능합니다')
    else if (!trophyReady) { retryTrophies?.(); showAppToast('미션 정보를 확인 중입니다. 다시 시도해 주세요.') }
    else showAppToast('출석 미션을 달성하세요.')
    return
  }
  startingRef.current = true

  try {

    playSound('modeclick')

    setQuizMode('objective')

    toggleGrade(m.key)

    await loadMovies(m.key)

  } finally {

    startingRef.current = false

  }

}

  return (

    <div

      aria-hidden={screen !== 'grade' || appLaunchBlocked}

      inert={screen !== 'grade' || appLaunchBlocked ? '' : undefined}

      style={{

        position: screen === 'grade' ? 'relative' : 'fixed',

        inset: screen === 'grade' ? undefined : 0,

        visibility: screen === 'grade' ? 'visible' : 'hidden',

        pointerEvents: screen === 'grade' && !appLaunchBlocked ? 'auto' : 'none'

      }}

    >

      <style>{`

        @keyframes modeBackgroundFlow {

          0% {

            background-position: 0% 0%;

          }

          50% {

            background-position: 100% 100%;

          }

          100% {

            background-position: 0% 0%;

          }

        }

        @media (prefers-reduced-motion: reduce) {

          .mode-background {

            animation: none !important;

          }

        }

      `}</style>

      <div className="mode-safe-background" style={{

        width: '100%',

        backgroundColor: '#E8EDF2',
        backgroundImage: 'url("/profile/background.webp")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        animation: 'modeBackgroundFlow 18s ease-in-out infinite',

        position: 'relative',

        display: 'flex',

        height: 'calc(100dvh - var(--safe-top, 0px) - var(--safe-bottom, 0px))',

        flexDirection: 'column',

        padding: 'calc(20px + var(--android-top, 0px)) 0 0',

        boxSizing: 'border-box',

        overflow: 'hidden'

      }}>

        <div style={{

          padding: '0 20px',

          flex: 1,

          minHeight: 0,

          display: 'flex',

          flexDirection: 'column'

        }}>

          {/* 홈 상단 메뉴 */}
<div style={{

  display: 'grid',

  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',

  alignItems: 'center',

  gap: 2,

  marginLeft: -2,

  marginRight: -2,

  marginBottom: 6,

  paddingBottom: 6,

  borderBottom: '1px solid rgba(0,0,0,0.15)',

  flexShrink: 0

}}>

  {/* 프로필 */}
  <button
    aria-label="프로필"
    onClick={() => {
      playSound('click')

      if (!currentUser) {
        showAppToast('프로필을 불러오는 중입니다')
        return
      }

      setSettingsPage('프로필')
    }}
    style={menuButtonStyle}
  >
    <div style={menuNotificationIconWrap}>
      <img

        src="/icons/profile.webp"

        alt=""

        style={menuIconStyle}

      />

      {hasNewLevelTitle && (
        <span style={menuNotificationStyle} />
      )}

    </div>

    <span style={menuBadgeStyle}>

      ♥ {lives ?? 20}

    </span>

    <span style={menuLabelStyle}>

      프로필

    </span>

  </button>
 

  {/* 컬렉션 */}
  <button
    aria-label="컬렉션"
    onClick={() => {
      playSound('click')

      if (!authUser) {
        showAppToast('로그인 후 이용 가능합니다')
        return
      }

      setCollectionReturnScreen('grade')
      setScreen('collection')
    }}
    style={menuButtonStyle}
  >
    <img

      src="/icons/collection.webp"

      alt=""

      style={menuIconStyle}

    />

    <span style={menuBadgeStyle}>

      {authUser ? (posterCount || 0) : 0}

    </span>

    <span style={menuLabelStyle}>

      컬렉션

    </span>

  </button>

  {/* 트로피 */}
  <button
    aria-label="트로피"
    onClick={() => {
      playSound('click')
      if (!authUser) {
        showAppToast('로그인 후 이용 가능합니다')
        return
      }
      onOpenTrophy?.()
    }}
    style={menuButtonStyle}
  >
    <div style={menuNotificationIconWrap}>
      <img src="/icons/trophy.webp" alt="" style={menuIconStyle} />
      {authUser && hasNewTrophy && (
        <span style={menuNotificationStyle} />
      )}
    </div>

    <span style={menuBadgeStyle}>

      {authUser ? (earnedTrophyCount ?? '–') : 0}

    </span>

    <span style={menuLabelStyle}>

      트로피

    </span>

  </button>

  {/* 랭킹 */}
  <button
    aria-label="랭킹"
    onClick={() => {
      playSound('click')
      onOpenRanking()
    }}
    style={{

  ...menuButtonStyle

}}
  >
    <img
      src="/icons/ranking.webp"
      alt=""
      style={menuIconStyle}
    />
    <span style={menuLabelStyle}>
      랭킹
    </span>
  </button>

  {/* 설정 */}
  <SettingsMenu
    onOpenDeveloper={onOpenDeveloper}
    resetRecords={resetRecords}
    resetBusy={resetBusy}
    collectionSharing={collectionSharing}
    sharingBusy={sharingBusy}
    changeCollectionSharing={changeCollectionSharing}
    showSettings={showSettings}
    setShowSettings={setShowSettings}
    menuItems={menuItems}
    settingsPage={settingsPage}
    setSettingsPage={setSettingsPage}
    setShowLogin={setShowLogin}
    logout={logout}
    bgmOn={bgmOn}
    setBgmOn={setBgmOn}
    sfxOn={sfxOn}
    setSfxOn={setSfxOn}
    screen={screen}
    largeIcon={true}
  />

</div>
{/* 레이아웃 전환 스위치 */}
<div style={{
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 10,
  position: 'relative',
  zIndex: 10,
  marginBottom: 6,
  flexShrink: 0
}}>
  <button type="button" aria-label="허리우드 비디오 입장" onClick={() => {
    playSound('click')
    document.activeElement?.blur()
    if (onOpenVideoShop) onOpenVideoShop(); else irisNavigate(router, '/video-shop')
  }} style={{flex: '1 1 0', minWidth: 0, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'block'}}>
    <img src="/video-shop/videoshop_banner.webp" alt="허리우드 비디오" style={{display: 'block', width: '100%', height: 'auto'}} />
  </button>
  <button
    aria-label={modeColumns === 3 ? '1열로 변경' : '3열로 변경'}
    onClick={() => {
      playSound('click')
      setModeColumns(v => v === 3 ? 1 : 3)
    }}
    style={{
      position: 'relative',
      width: 72,
      flexShrink: 0,
      height: 34,
      boxSizing: 'border-box',
      borderRadius: 999,
      border: '1px solid #89909A',

      background: '#22262C',

      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.3)',
      padding: 0,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-around'
    }}
  >
    {/* 슬라이딩 버튼 */}
    <span style={{
      position: 'absolute',
      left: modeColumns === 3 ? 2 : 36,
      top: 2,
      width: 32,
      height: 28,
      borderRadius: 999,
      background: 'linear-gradient(180deg, #FFFFFF, #F0EDF5)',

      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      transition: 'left 0.18s ease'
    }} />

    {/* 그리드 아이콘 */}
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill={modeColumns === 1 ? '#374151' : '#513f57'}
      style={{ zIndex: 1 }}
    >
      <rect x="1" y="1" width="6" height="6" rx="1" />
      <rect x="9" y="1" width="6" height="6" rx="1" />
      <rect x="1" y="9" width="6" height="6" rx="1" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
    </svg>

    {/* 1열 아이콘 */}
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill={modeColumns === 1 ? '#25282D' : '#9298A0'}
      style={{ zIndex: 1 }}
    >
      <rect x="1" y="2" width="14" height="2.5" rx="1" />
      <rect x="1" y="7" width="14" height="2.5" rx="1" />
      <rect x="1" y="12" width="14" height="2.5" rx="1" />
    </svg>
  </button>
</div>
          {/* 게임모드 스크롤 영역 */}
          <div data-movie-mode-area style={{
            flex: '1 1 0px',
            minHeight: 0,
            height: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
            overscrollBehavior: 'contain',
            padding: '5px 0 calc(24px + env(safe-area-inset-bottom))'
          }}>

            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${modeColumns}, minmax(0, 1fr))`,

              gap: 10
            }}>

              {[...THEME_MODES, ...ERA_MODES].map(m => {
                const locked = isGuestLocked(m) || attendanceLocked(m.key)
                const stats = modeStats[m.key]

                return (
                  <button
                    key={m.key}
                    aria-label={m.label || m.key}
                    disabled={loading}
                    onClick={() => handleModeStart(m)}
                    style={{

                    width: '100%',

                    aspectRatio: '1 / 1',

                    borderRadius: 0,

                    overflow: 'hidden',

                    position: 'relative',

                    cursor: loading ? 'default' : 'pointer',

                    opacity: 1,

                    padding: 0,

                    border: '1px solid rgba(255,255,255,0.18)',

                    boxSizing: 'border-box',

                    background: 'transparent',

                    boxShadow: '0 5px 10px rgba(0,0,0,0.45)'

                  }}
                  >
                    <img
                      src={m.image}
                      alt={m.label || m.key}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        filter: locked ? 'grayscale(1) brightness(.38)' : 'none',
                        display: 'block'
                      }}
                    />
                    <ModeEffects
                      modeKey={m.key}
                      active={screen === 'grade' && !locked}
                  />

                  {locked && <span aria-hidden="true" style={{position:'absolute',inset:0,display:'grid',placeItems:'center',zIndex:3,pointerEvents:'none'}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5" style={{opacity:0.6,filter:'drop-shadow(0 1px 2px #000)'}}><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></span>}
                  {/* 모드별 플레이 통계 */}
                  {!locked && stats?.playedMovies > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: modeColumns === 3 ? 3 : 14,
                        right: modeColumns === 3 ? 3 : 14,
                        zIndex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: modeColumns === 3 ? 3 : 6,
                        padding: modeColumns === 3 ? '2px 5px' : '4px 9px',
                        borderRadius: 999,
                        background: 'rgba(0,0,0,0.75)',
                        border: '1px solid rgba(255,255,255,0.18)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                        fontSize: modeColumns === 3 ? 8 : 14,
                        fontWeight: 700,
                        lineHeight: 1.2,
                        whiteSpace: 'nowrap',
                        pointerEvents: 'none'
                    }}>
                          <span style={{
                              color: '#FFFFFF'
                          }}>
                              {stats.playedMovies.toLocaleString()}편
                          </span>

                          <span style={{

                            width: 1,

                            height: modeColumns === 3 ? 7 : 12,

                            background: 'rgba(255,255,255,0.35)'

                        }} />

                          <span style={{
                              color: '#FFD166'
                          }}>
                              {stats.progress.toFixed(1)}%
                          </span>
                      </div>
                  )}

                  </button>
                )
              })}

            </div>
          </div>


          
        </div>
      </div>
    </div>
  )
}