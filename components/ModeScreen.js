'use client'
import { playSound } from '../library/audioManager'
import SettingsMenu from './SettingsMenu'
import { useRef } from 'react'

export default function ModeScreen(props) {

  const {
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
    CharAvatar,
    currentUser,
    lives,
    hasNewLevelTitle,
    onOpenRanking
  } = props

  const startingRef = useRef(false)
  const menuButtonStyle = {

  position: 'relative',

  width: '100%',

  height: 70,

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

  color: '#E5E7EB',

  lineHeight: '16px',

  whiteSpace: 'nowrap'

}

const menuIconStyle = {

  width: 48,

  height: 48,

  objectFit: 'contain',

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

  background: '#C62828',

  border: '1px solid #FFD36A',

  color: '#FFFFFF',

  fontSize: '0.65rem',

  fontWeight: 900,

  display: 'flex',

  alignItems: 'center',

  justifyContent: 'center',

  whiteSpace: 'nowrap'

}

async function handleModeStart(m) {

  if (loading || startingRef.current) return

  if (isGuestLocked(m)) {

    showAppToast('로그인 후 이용 가능합니다')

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

      aria-hidden={screen !== 'grade'}

      inert={screen !== 'grade' ? '' : undefined}

      style={{

        position: screen === 'grade' ? 'relative' : 'fixed',

        inset: screen === 'grade' ? undefined : 0,

        visibility: screen === 'grade' ? 'visible' : 'hidden',

        pointerEvents: screen === 'grade' ? 'auto' : 'none'

      }}

    >

      <div style={{

        width: '100%',

        background: '#242628',

        position: 'relative',

        display: 'flex',

        height: '100dvh',

        flexDirection: 'column',

        padding: '20px 0 0',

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

  gap: 8,

  marginBottom: 12,

  paddingBottom: 12,

  borderBottom: '1px solid rgba(255, 255, 255, 0.18)',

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
    <div style={{

      height: 48,

      display: 'flex',

      alignItems: 'center',

      justifyContent: 'center'

    }}>

      <CharAvatar

        charId={currentUser?.charId}

        size={42}

      />

      {hasNewLevelTitle && (

        <span style={{

          position: 'absolute',

          top: 2,

          right: 8,

          width: 7,

          height: 7,

          borderRadius: '50%',

          background: '#FF3B30',

          boxShadow: '0 0 5px rgba(255,59,48,0.5)',

          border: '1px solid #FFFFFF',

          zIndex: 3,

          pointerEvents: 'none'

        }} />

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

      style={{

        ...menuIconStyle,

        width: 60, 
        transform: 'scale(1.15)'

      }}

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
      showAppToast('준비중입니다')
    }}
    style={menuButtonStyle}
  >
    <img

      src="/icons/trophy.webp"

      alt=""

      style={menuIconStyle}

    />

    <span style={menuBadgeStyle}>

      0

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

          {/* 게임모드 스크롤 영역 */}
          <div style={{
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
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 12
            }}>

              {[...THEME_MODES, ...ERA_MODES].map(m => {
                const locked = isGuestLocked(m)

                return (
                  <button
                    key={m.key}
                    aria-label={m.label || m.key}
                    disabled={loading}
                    onClick={() => handleModeStart(m)}
                    style={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      borderRadius: 10,
                      overflow: 'hidden',
                      position: 'relative',
                      cursor: loading ? 'default' : 'pointer',
                      opacity: locked ? 0.35 : 1,
                      filter: locked ? 'grayscale(1)' : 'none',
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      boxShadow: '0 3px 8px rgba(0,0,0,0.25)'
                    }}
                  >
                    <img
                      src={m.image}
                      alt={m.label || m.key}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block'
                      }}
                    />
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