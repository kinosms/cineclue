'use client'
import PosterImage from './PosterImage'
import {
  playSound,
  pauseBgmForVideo
} from '../library/audioManager'
import { useState, useEffect, useRef } from 'react'
import { getModeSkin } from './ModeSkins'
import DefaultAnimatedBackground from './DefaultAnimatedBackground'
import ReportConfirmModal from './ReportConfirmModal'
import WishlistButton from './WishlistButton'


function preloadImages(images) {

  images.forEach(src => {

    const img = new Image()

    img.src = src

  })

}


export default function QuizScreen(props) {

  const {
    developerMode = false,
    onDeveloperClose,
    loading,
    resumePending = false,
    pool,
    qi,
    MODES,
    selGrade,
    ResultScreen,
    getPts,
    mode,
    isFlashing,
    CharacterSpinner,
    normalize,
    AppLayout,
    selChar,
    users,
    lives,
    lifeDelta,
    quizMode,
    setIsFlashing,
    sh,
    fb,
    fbt,
    scrollRef,
    currentUser,
    showReportToast,
    setShowReportToast,
    answered,
    answerDifficulty,
    wrongCount = 0,
    input,
    setInput,
    suggestions,
    setSuggestions,
    selectedSuggestion,
    setSelectedSuggestion,
    supabase,
    safeQuery,
    allMovies,
    inputRef,
    submit,
    comboStreak,
    nextH,
    nextQ,
    doSkip,
    choices,
    selectedChoice,
    setSelectedChoice,
    lockChoice,
    progress,
    skipTimerAnimation = false,
    currnet,
    buttonActive,
    showSynopsis,
    setShowSynopsis,
    trailerKey,
    setTrailerKey,
    showSpinner,
    FlashLetterHint,
    CharAvatar,
    questionReady, 


  } = props

const [activeProviderId, setActiveProviderId] = useState(null)
const [reportTarget, setReportTarget] = useState(null)
useEffect(() => { setReportTarget(null) }, [qi, pool?.[qi]?.id, answered, loading])
const skin = getModeSkin(selGrade)
const isPeriodSkin = ['1990s', '2000s', '2010s', '2020s', 'old', 'all'].includes(skin.key)
const hasCustomBackground = skin.key !== 'default'
const isHorrorParty = selGrade === 'horror'
const isSciFi = selGrade === 'sf'
const isKorea = selGrade === 'kr'
const isAnimation = selGrade === 'anime'
const isAsia = selGrade === 'hk'
const isMystery = selGrade === 'thriller'
const isRomance = selGrade === 'romance'
const isAction = selGrade === 'action'
const isComedy = selGrade === 'comedy'

const movieInfoTextColor = (isSciFi || isKorea)
  ? skin.colors.movieInfoText
  : isHorrorParty
    ? 'rgba(255,255,255,.88)'
    : '#555'
const isSpecialSkin =
  isHorrorParty ||
  isSciFi ||
  isKorea ||
  isAnimation ||
  isAsia ||
  isMystery ||
  isRomance ||
  isAction ||
  isComedy

useEffect(() => {
  if (!skin) return

  const images = [
    '/combo/great.webp',
    '/combo/unstoppable.webp',
    '/combo/absolute.webp',
    '/combo/fire.webp',

    skin.background,
    '/skins/default/fail.webp',
    ...(skin.hints || []),
    ...(isSpecialSkin ? (skin.answers || []) : []),

    ...(isSpecialSkin
  ? [skin.answerSelected, skin.buttons.common, skin.buttons.skipFill, skin.buttons.nextQuiz]
  : [skin.buttons.common]),
  ].filter(Boolean)

  preloadImages([...new Set(images)])

}, [skin, isSpecialSkin])

const watchProviders = pool?.[qi]?.roundWatchProviders || []
useEffect(() => { setActiveProviderId(null) }, [qi, answered])

  // 넘기기 타이머: 마지막 5초 경고 (progress는 경과율)
  const timerDuration = quizMode === 'objective' ? 15 : 30
  const remainingSeconds = Math.ceil(timerDuration * (100 - progress) / 100 - 1e-9)
  const showCountdownFlash = !answered && !loading && questionReady &&
    !resumePending && !showSpinner && remainingSeconds >= 1 && remainingSeconds <= 5

  // 퀴즈 포인트 감소 효과
  const basePoint = getPts(mode)
  const prevPointRef = useRef(null)
  const pointRef = useRef(null)
  const pointLossRef = useRef(null)

  useEffect(() => {
    const prev = prevPointRef.current
    const ready = !loading && questionReady && !!pool?.[qi]
    prevPointRef.current = ready ? { qi, sh, point: basePoint } : null

    if (!ready || answered || !prev || prev.qi !== qi ||
        sh <= prev.sh || basePoint >= prev.point) return

    const point = pointRef.current
    const loss = pointLossRef.current
    if (!point || !loss || typeof loss.animate !== 'function') return

    const shake = point.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.15)', color: '#FF6464', offset: .25 },
      { transform: 'scale(.95)', offset: .55 },
      { transform: 'scale(1)' }
    ], { duration: 450, easing: 'ease-out' })

    loss.textContent = `${basePoint - prev.point}pt`
    const fly = loss.animate([
      { transform: 'translate(0, 0) scale(.8)', opacity: 0 },
      { transform: 'translate(-8px, 2px) scale(1.15)', opacity: 1, offset: .15 },
      { opacity: 1, offset: .45 },
      { transform: 'translate(-28px, 24px) scale(.9)', opacity: 0 }
    ], { duration: 800, easing: 'ease-out' })

    fly.onfinish = () => { loss.textContent = '' }

    return () => {
      fly.onfinish = null
      shake.cancel()
      fly.cancel()
      loss.textContent = ''
    }
  }, [basePoint, qi, sh, loading, questionReady, answered])

  if (loading || !pool || !questionReady || !pool[qi]) {

    return (

      <div style={{

        height: '100vh',

        display: 'flex',

        alignItems: 'center',

        justifyContent: 'center',

        background: '#fff'

      }}>

        <CharacterSpinner />

      </div>

    )

  }

  const m = pool[qi]
  const difficulty = answered && fbt === 'ok' && quizMode === 'objective' &&
    answerDifficulty?.movieId === m.id && answerDifficulty?.qi === qi
    ? answerDifficulty : null
  const attempts = Number(difficulty?.prior_attempt_count)
  const correctCount = Number(difficulty?.prior_correct_count)
  let difficultyMessage = null
  if (difficulty && difficulty.prior_attempt_count != null && difficulty.prior_correct_count != null &&
      Number.isFinite(attempts) && Number.isFinite(correctCount) && attempts >= 20 &&
      correctCount >= 0 && correctCount <= attempts) {
    const rate = correctCount / attempts * 100
    const percent = rate === 0 ? '0%' : rate < 0.01 ? '<0.01%' : rate < 1
      ? `${Number(rate.toFixed(2))}%` : `${Math.min(rate < 100 ? 99 : 100, Math.round(rate))}%`
    if (rate === 0 && difficulty.is_first_correct === true) {
      difficultyMessage = ['정답률 ', percent, ', 처음으로 맞혔어요!']
    } else if (rate > 0 && rate < 5) {
      difficultyMessage = ['단 ', percent, '만 맞힌 초고난도 문제예요!']
    } else if (rate >= 5 && rate < 20) {
      difficultyMessage = ['단 ', percent, '의 이용자만 맞힌 문제예요!']
    } else if (rate >= 20 && rate < 40) {
      difficultyMessage = ['이용자의 ', percent, '만 맞힌 문제예요!']
    } else if (rate >= 40) {
      difficultyMessage = ['이용자의 ', percent, '가 맞힌 문제예요.']
    }
  }
  // 출제 시점의 고유 이용자 통계: 첫 오답 이후에만 표시
  let wrongDifficultyMessage = null
  const snapshot = m.difficulty_stats
  if (!answered && quizMode === 'objective' && wrongCount > 0 &&
      snapshot?.attempt_count != null && snapshot?.correct_count != null) {
    const n = Number(snapshot.attempt_count)
    const k = Number(snapshot.correct_count)
    if (Number.isFinite(n) && Number.isFinite(k) && n >= 20 && k >= 0 && k <= n) {
      const rate = k / n * 100
      const percent = rate === 0 ? '0%' : rate < 0.01 ? '<0.01%' : rate < 1
        ? `${Number(rate.toFixed(2))}%` : `${Math.min(rate < 100 ? 99 : 100, Math.round(rate))}%`
      wrongDifficultyMessage = rate === 0 ? ['정답률 ', percent, ', 아직 아무도 풀지 못했어요!']
        : rate < 5 ? ['단 ', percent, '만 풀어낸 초고난도 문제예요!']
        : rate < 20 ? ['단 ', percent, '의 이용자만 풀었어요!']
        : rate < 40 ? ['이용자의 ', percent, '만 풀었어요.']
        : ['이용자의 ', percent, '가 풀었어요.']
    }
  }
  // 통계가 부족할 때 기본 피드백 표시
  if (!difficultyMessage && answered && fbt === 'ok') {
    difficultyMessage = ['정답이에요!', '', '']
  }
  if (!wrongDifficultyMessage && !answered && quizMode === 'objective' && wrongCount > 0) {
    wrongDifficultyMessage = ['아직 기회가 있어요!', '', '']
  }
  const currentMode = MODES.find(mode => mode.key === selGrade)
  const safeSuggestions = suggestions || []

  const safeAllMovies = allMovies || []

  const handleReport = () => {
    if (developerMode || !currentUser?.userId) return
    playSound('click')
    setReportTarget({
      movie_id: m?.id,
      title: m?.title,
      report_type: 'quiz',
      user_id: String(currentUser.userId),
      nickname: currentUser?.nickname || 'guest'
    })
  }
  const submitQuizReport = async () => {
    const { error } = await supabase.from('hint_reports').insert({
      ...reportTarget, created_at: new Date().toISOString()
    })
    if (error) throw error
    setReportTarget(null)
    setShowReportToast(true)
    setTimeout(() => setShowReportToast(false), 1600)
  }

  return (
    <AppLayout>
      <div 
      className={`quiz-screen ${skin.className}`}
      style={{

        width: '100%',

        background: isHorrorParty
        ? `linear-gradient(rgba(0,0,0,.28), rgba(0,0,0,.55)), url(${skin.background}) center / cover no-repeat`
        : hasCustomBackground
          ? `url(${skin.background}) center / cover no-repeat`
            : 'linear-gradient(145deg, #E8D2B5 0%, #FFF8EC 45%, #E5C9A5 100%)',
        display: 'flex',

        flexDirection: 'column',

        flex: 1,

        height: '100dvh',

        paddingTop: developerMode ? 'var(--android-top, 0px)' : 0,
        boxSizing: 'border-box',

        overflow: 'hidden',

        WebkitOverflowScrolling: 'touch',

        position: 'relative',

        pointerEvents: resumePending ? 'none' : 'auto',
        isolation: 'isolate'

      }}>

        {developerMode && <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 12px",background:"#222",color:"#fff",zIndex:100,flexShrink:0}}><strong>DEV MODE</strong><button onClick={onDeveloperClose} style={{background:"transparent",color:"#fff",border:0,fontSize:22}} aria-label="테스트 닫기">×</button></div>}
        {/* 디폴트 스킨 애니메이션 배경 */}
        {!hasCustomBackground && <DefaultAnimatedBackground />}

        {/* 시간 초과 직전 레드 플래시 */}

          {showCountdownFlash && (

            <div
              className="countdown-flash"
              key={`countdown-flash-${qi}-${remainingSeconds}`}

              style={{

                position: 'fixed',

                inset: 0,

                zIndex: 99999,

                pointerEvents: 'none',

                background: 'radial-gradient(ellipse at center, rgba(255,0,0,0.08) 0%, rgba(255,0,0,0.35) 50%, rgba(255,0,0,0.85) 100%)',

                animation: 'wrongScreenFlash 0.8s ease-out forwards'

              }}

            />

          )}

        {/* FAIL 화면에서는 스피너 숨김 */}

        {showSpinner && !(answered && fbt === 'sk') && (

          <CharacterSpinner fadeOut={!showSpinner} />

        )}

        {/* 헤더 영역 */}
        <div className="quiz-safe-header" style={{
          background: skin.colors.headerBg,
          borderBottom: skin.colors.headerBorder,
          backdropFilter: skin.colors.headerBlur,
          padding: developerMode
            ? '14px 20px 10px'
            : 'calc(14px + var(--android-top, 0px)) 20px 10px',
          flexShrink: 0,
          position: 'relative',
          zIndex: 20
        }}>

          {/* 1️⃣ 상단 영역 */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            marginBottom: 6
          }}>

            {/* 캐릭터 / 포인트 영역 */}
            <div style={{ position: 'relative', width: 42, height: 42 }}>

              {/* 🔥 life 변화 표시 (추가) */}
              {lifeDelta !== null && (
                <div style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 10,
                  color:
                    lifeDelta === -1 ? '#ff3b3b' :
                      lifeDelta === 5 ? '#4caf50' :
                        '#434343',
                  animation: 'popLife 0.8s ease forwards',
                  pointerEvents: 'none',
                  zIndex: 10,
                  textShadow: '0 1px 2px rgba(0,0,0,0.35)'
                }}>
                  {lifeDelta > 0 ? `+${lifeDelta}` : lifeDelta}
                </div>
              )}

              {/* 목숨 링 */}
              <svg width="42" height="42" style={{
                position: 'absolute',
                top: 0,
                left: 0
              }}>

                {/* 배경 */}
                <circle
                  cx="21"
                  cy="21"
                  r="18"
                  stroke="#eee"
                  strokeWidth="5"
                  fill="none"
                />

                {/* 🔥 실제 게이지 + 깜빡임 (하나로 합침) */}
                <circle
                  cx="21"
                  cy="21"
                  r="18"
                  stroke={lives <= 5 ? '#ff3b3b' : lives <= 10 ? '#d59100' : '#3c8f3f'}
                  strokeWidth="5"
                  fill="none"
                  strokeDasharray={113}
                  strokeDashoffset={113 * (1 - lives / 20)}
                  strokeLinecap="round"
                  style={{
                    transition: 'all 0.3s ease',
                    animation: lives <= 3 ? 'blinkRed 0.8s infinite' : 'none'
                  }}
                />
              </svg>

              {/* 🔥 캐릭터 (중앙 정렬 핵심) */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)'
              }}>
                <CharAvatar charId={selChar} size={34} />
              </div>
            </div>

            {/* 닉네임과 게임모드 */}
            <div style={{
              flex: 1,
              marginLeft: 8,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 2
            }}>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'rgba(255,255,255,.72)',
                textShadow: '0 2px 5px rgba(0,0,0,.8)',
                letterSpacing: '0.04em'
              }}>
                [{currentMode?.label}]
              </div>
              <div style={{
                fontSize: '0.95rem',
                fontWeight: 700,
                color: '#ffffff',
                textShadow: isHorrorParty ? '0 2px 6px rgba(0,0,0,.85)' : 'none',
                lineHeight: 1.1
              }}>
                {users.find(u => u.charId === selChar)?.nickname || 'USER'}
              </div>
            </div>

            {/* 퀴즈점수 */}
            <div style={{
              position: 'relative',
              flexShrink: 0,
              fontSize: '1.6rem',
              fontWeight: 800,
              color: skin.colors.point,
              whiteSpace: 'nowrap',
              overflow: 'visible'
            }}>
              <span ref={pointRef} style={{ display: 'inline-block' }}>
                {`${basePoint}pt`}
              </span>
              <span
                ref={pointLossRef}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 6,
                  right: '100%',
                  fontSize: '1.1rem',
                  fontWeight: 900,
                  color: '#FF6464',
                  textShadow: '0 2px 4px rgba(0,0,0,.85)',
                  opacity: 0,
                  pointerEvents: 'none',
                  zIndex: 30
                }}
              />
            </div>
          </div>


          {/* 2️⃣ 버블영역 */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            whiteSpace: 'nowrap',
            width: '100%'
          }}>

            {/* 문제 번호 */}
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1.2,
              fontSize: '0.8rem',
              fontWeight: 700,
              padding: '4px 9px 2px',
              borderRadius: 20,
              background: '#f5f3ef',
              color: '#6b6560',
              border: '1px solid #e8e4dd',
              width: 42,
              textAlign: 'center',
              flexShrink: 0
            }}>
              {qi + 1}/5
            </span>

            {/* 연도 */}
            {m.year && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1.2,
                fontSize: '0.8rem',
                fontWeight: 500,
                padding: '4px 0 2px',
                borderRadius: 20,
                background: '#5d934e',
                color: '#fff',
                width: 48,
                textAlign: 'center',
                flexShrink: 0
              }}>
                {m.year}
              </span>
            )}

            {/* 국가 */}
            {m.country && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1.2,
                fontSize: '0.8rem',
                fontWeight: 500,
                padding: '4px 10px 2px',
                borderRadius: 20,
                background: '#3f2dde',
                color: '#ffffff',
                border: '1px solid #3f2dde',
                flexShrink: 0   // 🔥 추가
              }}>
                {m.country}
              </span>
            )}

            {/* 장르 */}
            {m.final_genre && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1.2,
                fontSize: '0.8rem',
                fontWeight: 500,
                padding: '4px 10px 2px',
                borderRadius: 20,
                background: '#5e18c0',
                color: '#ffffff',
                border: '1px solid #5e18c0',
                flexShrink: 0
              }}>
                {m.final_genre}
              </span>
            )}

            {/* 수상내역 */}
            {m.awards && (() => {
              try {
                const arr = JSON.parse(m.awards)
                if (!arr.length) return null
                return (
                  <span style={{
                    display: 'block',
                    textAlign: 'center',
                    lineHeight: 1.2,
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    padding: '4px 10px 2px',
                    borderRadius: 20,
                    background: '#fff3e0',
                    color: '#cc7a00',
                    border: '1px solid #ffd8a8',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    flexShrink: 1,
                    maxWidth: 120
                  }}>
                    {arr[0]}
                  </span>
                )
              } catch {
                return null
              }
            })()}
          </div>
        </div>



{/* 콤보배너 영역*/}
{mode && (
  <div style={{
    margin: '8px 16px 0',
    height: 48,
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexShrink: 0,
    gap: 8,
    overflow: 'visible'
  }}>

    <style>{`
      @keyframes comboPop {

  0% {

    transform: scale(.5);

    opacity: 0;

  }

  45% {

    transform: scale(1.25);

    opacity: 1;

  }

  75% {

    transform: scale(.95);

  }

  100% {

    transform: scale(1);

    opacity: 1;

  }

}

@keyframes comboNeonPulse {

  0%, 100% {

    filter: brightness(1)

      drop-shadow(0 0 2px #00aaff);

  }

  50% {

    filter: brightness(1.4)

      drop-shadow(0 0 12px #00d5ff);

  }

}

      @keyframes comboFireWave {
        0%, 100% {
          transform: scale(1, .85) skewX(-3deg);
          opacity: .8;
        }
        35% {
          transform: scale(1.03, 1.1) skewX(4deg);
          opacity: 1;
        }
        70% {
          transform: scale(.98, .95) skewX(-5deg);
          opacity: .85;
        }
      }

      @keyframes comboFireWave2 {
        0%, 100% {
          transform: scaleX(-1) scaleY(.8);
          opacity: .45;
        }
        50% {
          transform: scaleX(-1) scaleY(1.2);
          opacity: .85;
        }
      }

      @keyframes comboEmberRise {
        0% {
          transform: translate(0, 0) scale(1);
          opacity: 0;
        }
        20% {
          opacity: 1;
        }
        100% {
          transform: translate(8px, -42px) scale(.2);
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .combo-effect {
          animation: none !important;
        }
      }
    `}</style>

    {/* 콤보 이미지 영역 */}
    <div style={{
      position: 'relative',
      isolation: 'isolate',
      width:
        mode === 'good' ? 170 :
        mode === 'wow' ? 200 : 235,
      maxWidth: '74%',
      minWidth: 0,
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>

      {/* 불꽃 레이어 1 */}
      {mode !== 'good' && (
        <img
          className="combo-effect"
          src="/combo/fire.webp"
          alt=""
          style={{
            position: 'absolute',
            left: '-3%',
            bottom: 3,
            width: '106%',
            height: mode === 'wow' ? 20 : 62,
            zIndex: 1,
            transformOrigin: 'bottom center',
            animation: 'comboFireWave .85s ease-in-out infinite',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* 불꽃 레이어 2 — 최고 콤보 전용 */}
      {mode === 'crazy' && (
        <img
          className="combo-effect"
          src="/combo/fire.webp"
          alt=""
          style={{
            position: 'absolute',
            left: '-5%',
            bottom: 0,
            width: '110%',
            height: 65,
            zIndex: 1,
            transformOrigin: 'bottom center',
            animation: 'comboFireWave2 1.1s ease-in-out infinite',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* 콤보 글자 이미지 */}
      <img
        key={`${mode}-${comboStreak}`}
        className="combo-effect"
        src={
          mode === 'good' ? '/combo/great.webp' :
          mode === 'wow' ? '/combo/unstoppable.webp' :
          '/combo/absolute.webp'
        }
        alt={
          mode === 'good' ? 'GREAT COMBO!' :
          mode === 'wow' ? 'UNSTOPPABLE!' :
          'ABSOLUTE CINEMA!'
        }
        style={{
          position: 'relative',
          width: '100%',
          height: 'auto',
          zIndex: 2,
          animation:

          mode === 'good'

            ? 'comboPop .5s ease-out both, comboNeonPulse 1.2s ease-in-out infinite'

            : 'comboPop .5s ease-out both',
          pointerEvents: 'none'
        }}
      />

      {/* 날아오르는 불티 */}
      {mode !== 'good' &&
        Array.from({
          length: mode === 'wow' ? 4 : 12
        }).map((_, i) => (
          <span
            className="combo-effect"
            key={i}
            style={{
              position: 'absolute',
              left: `${8 + (i * 17) % 85}%`,
              bottom: mode === 'wow' ? 5 : 15,
              width: mode === 'wow' ? 2 : 3,
              height: mode === 'wow' ? 2 : 3,
              borderRadius: '50%',
              background: '#ffdf75',
              boxShadow: '0 0 5px #ff6500',
              zIndex: 3,
              opacity: 0,
              animation: `comboEmberRise ${0.9 + (i % 4) * .2}s linear infinite`,
              animationDelay: `${i * .13}s`,
              pointerEvents: 'none'
            }}
          />
        ))
      }
    </div>

    {/* 우측 연속 횟수 및 배율 */}
    <span style={{
      position: 'relative',
      fontSize:

        mode === 'good' ? '1.0rem' :

        mode === 'wow' ? '1.1rem' :

        '1.2rem',

      fontWeight: 900,
      color:
        mode === 'good' ? '#80DFFF' :
        mode === 'wow' ? '#FFAD55' :
        '#FFD700',
      textShadow: '0 1px 3px #000, 0 0 5px #000',
      whiteSpace: 'nowrap',
      flexShrink: 0
    }}>
      {comboStreak}연속 ×{
        mode === 'good' ? 3 :
        mode === 'wow' ? 4 : 5
      }
    </span>

  </div>
)}
        

        {/* 주관식모드에서 한글자 힌트 효과 */}
        {quizMode === 'subjective' && (
          <FlashLetterHint
            title={m.title}
            hintLevel={sh}
            onFlash={setIsFlashing}
            isHorror={isHorrorParty}
            isSciFi={isSciFi}
          />
        )}

        {/* ── 스크롤 영역 ── */}
        <div
          ref={scrollRef}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'scroll',
            WebkitOverflowScrolling: 'touch',
            padding: '12px 16px 24px',
            overflowAnchor: 'none',
            scrollBehavior: 'auto',
          }}>

          {/* 힌트 리스트 영역 */}
          {Array.from({ length: 5 }).map((_, i) => {
            if (i >= sh) return null

            const isCurrent = i === sh - 1

            return (
              <div
                key={i}
                style={{
                  animation: 'hintSlideDown 0.9s ease'
                }}>
                <div style={{
                  borderRadius: isComedy ? 0 : 13,
                  border: 'none',
                  background: `url(${skin.hints[isSpecialSkin ? 0 : i % skin.hints.length]}) center / 100% 100% no-repeat`,
                  padding: isComedy

                    ? '14px 15px'

                    : isHorrorParty

                      ? '17px 18px'

                      : '13px 15px',

                  minHeight: isComedy ? 72 : undefined,

                  boxSizing: 'border-box',

                  display: isComedy ? 'flex' : undefined,

                  alignItems: isComedy ? 'center' : undefined,
                  marginBottom: 8,
                  color: skin.colors.hintText,
                  textShadow: skin.colors.hintShadow,
                  boxShadow: isComedy
                    ? 'none'
                    : '0 10px 24px rgba(0,0,0,.35)'
                }}>
                  <div style={{

                    display: 'flex',

                    alignItems: 'center',

                    gap: 8,

                    width: '100%'

                  }}>
                    <span style={{
                      width: 28,
                      height: 28,
                      lineHeight: 1,
                      paddingTop: 2,
                      borderRadius: '50%',
                      background: skin.colors.hintNumberBg,
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: isAction ? 800 : 500,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {i + 1}
                    </span>

                    <div style={{
                      fontSize: '0.95rem',

                      fontWeight: isAction ? 700 : 500,

                      lineHeight: 1.55,

                      letterSpacing: '0.01em',

                      wordBreak: 'break-all',

                      overflowWrap: 'anywhere',

                      transform: 'translateY(2px)',

                      flex: 1,

                      minWidth: 0
                    }}>
                      {m.hintsArr?.[i] || '힌트 로딩중...'}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {/* 하단 입력 & 버튼 영역 */}
          <div style={{
            background: 'transparent',
            marginTop: 34,
            paddingBottom: '20px',
            flexShrink: 0
          }}>
            {wrongDifficultyMessage && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8
              }}>

                {/* 메시지 */}
                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    color: (isAction || isComedy)
                      ? '#FFF0D5'
                      : (isPeriodSkin || isAnimation || isAsia || isMystery)
                        ? skin.colors.failMessageText
                        : isKorea || isSciFi
                          ? '#FFFFFF'
                          : isHorrorParty
                            ? '#f83c3c'
                            : '#311a1a',

                    textShadow: (isAction || isComedy)
                      ? '0 1px 3px rgba(0,0,0,.8)'
                      : (isPeriodSkin || isAnimation || isAsia || isMystery)
                        ? skin.colors.failMessageShadow
                        : (isSciFi || isHorrorParty || isKorea)
                          ? '0 2px 5px rgba(0,0,0,.95)'
                          : 'none',
                  }}>
                    {wrongDifficultyMessage[0]}<span style={{
                      color: '#FFD700', fontWeight: 800,
                      textShadow: '0 1px 3px rgba(0,0,0,.9)'
                    }}>{wrongDifficultyMessage[1]}</span>{wrongDifficultyMessage[2]}
                  </div>


              </div>
            )}

            {/* 정답영화 영역 */}
            {!answered ? (
              <>
                {/* 힌트보기 & 넘기기 버튼 영역*/}
                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    playSound('hint', 0.25)
                    const el = scrollRef.current
                    const prev = el.scrollHeight
                    nextH()
                    requestAnimationFrame(() => {
                      el.scrollTop += el.scrollHeight - prev
                    })
                  }}
                  disabled={sh >= 5 || lockChoice || isFlashing}
                  style={{
                    flex: 1,
                    height: 48,
                    border: isSpecialSkin
                    ? 'none'
                    : '1px solid #A88B65',
                  borderRadius: isSpecialSkin ? 12 : 30,
                  background: isSpecialSkin
                    ? `url(${skin.buttons.common}) center / 100% 100% no-repeat`
                    : 'linear-gradient(180deg, #80664C 0%, #59432F 48%, #38291F 100%)',
                  boxShadow: isSpecialSkin
                    ? 'none'
                    : 'inset 0 2px 2px rgba(255,255,255,.28), inset 0 -3px 5px rgba(0,0,0,.35), 0 4px 8px rgba(0,0,0,.4)',
                  color: isSpecialSkin
                    ? skin.colors.nextHintText
                    : '#FFF5E8',
                  fontWeight: isSpecialSkin ? 700 : 800,
                  fontSize: isSpecialSkin ? '0.8rem' : '0.9rem',
                  opacity: (sh >= 5 || lockChoice || isFlashing)
                    ? (isSpecialSkin ? 0.45 : 0.65)
                    : 1,
                  pointerEvents: (sh >= 5 || lockChoice || isFlashing)
                    ? 'none'
                    : 'auto',
                  textShadow: isSpecialSkin
                    ? skin.colors.nextHintShadow
                    : '0 1px 3px rgba(0,0,0,.9)'
                   
                  }}
                >
                  다음 힌트
                </button>

                <button
                  onClick={() => {
                    playSound('click')
                    doSkip()
                  }}
                  style={{
                    flex: 1,
                    height: 48,
                    position: 'relative',
                    overflow: 'hidden',
                    border: isSpecialSkin
                      ? 'none'
                      : '1px solid #A88B65',
                    borderRadius: isSpecialSkin ? 12 : 30,
                    padding: 0,
                    background: isSpecialSkin
                        ? `url(${skin.buttons.common}) center / 100% 100% no-repeat`
                        : 'linear-gradient(180deg, #45413C 0%, #292622 50%, #1C1916 100%)',
                    boxShadow: isSpecialSkin
                      ? 'none'
                      : 'inset 0 2px 2px rgba(255,255,255,.2), inset 0 -3px 5px rgba(0,0,0,.35), 0 4px 8px rgba(0,0,0,.4)',
                    
                    transform: buttonActive ? 'scale(0.95)' : 'scale(1)',
                    transition: 'transform 0.1s ease'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,

                      width: (isSpecialSkin && !isHorrorParty) ? '100%' : `${progress}%`,

                      background: (isSpecialSkin && !isHorrorParty)
                        ? `url(${skin.buttons.skipFill}) left center / 100% 100% no-repeat`
                        : isHorrorParty
                          ? `url(${skin.buttons.skipFill}) left center / auto 100% no-repeat`
                          : 'linear-gradient(180deg, #B89560 0%, #94703E 45%, #6B4B28 100%)',

                          boxShadow: isSpecialSkin
                            ? 'none'
                            : 'inset 0 2px 2px rgba(255,255,255,.35), inset 0 -3px 4px rgba(0,0,0,.25)',

                      clipPath: (isSpecialSkin && !isHorrorParty)
                        ? `inset(0 ${100 - progress}% 0 0)`
                        : 'none',

                      transition: skipTimerAnimation
                        ? 'none'
                        : (isSpecialSkin && !isHorrorParty)
                          ? 'clip-path 0.5s linear'
                          : 'width 0.5s linear',

                      zIndex: 0,
                      pointerEvents: 'none',
                    }}
                  />

                  {/* 기본 글자 */}
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 2,
                        color: isComedy
                          ? '#000000'
                          : isAction
                            ? (progress >= 45 ? '#FFFFFF' : skin.colors.buttonText)
                          : !isSpecialSkin
                            ? '#FFF5E8'
                            : isAnimation
                              ? (progress >= 45 ? '#FFFFFF' : '#303846')
                              : isSciFi
                                ? '#FFFFFF'
                                : isHorrorParty
                                  ? (progress >= 45 ? '#fff' : '#7a0d0d')
                                  : (isAsia || isMystery)
                                    ? skin.colors.buttonText
                                    : (progress >= 45 ? '#fff' : '#1a1814'),
                        textShadow: !isSpecialSkin
                          ? '0 1px 3px rgba(0,0,0,.95)'
                          : isSciFi
                            ? '0 2px 5px rgba(0,0,0,.95)'
                            : isAnimation

                              ? (progress >= 45

                                  ? '0 1px 3px rgba(0,0,0,.85)'

                                  : 'none')
                              : isMystery
                                ? '0 1px 2px rgba(0,0,0,.65)'
                                : 'none',
                        fontWeight: isSpecialSkin ? 700 : 800,
                        fontSize: isSpecialSkin ? '0.8rem' : '0.9rem',
                        pointerEvents: 'none'
                      }}
                    >

                      넘기기

                    </span>
                </button>
              </div>


                {/*객관식 모드 답 선택영역 */}
                {quizMode === 'objective' ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    marginBottom: 8
                  }}>
                    {choices.map((c, i) => (

                      
                      <button
                        key={i}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (selectedChoice === c) return
                          if (!developerMode) setSelectedChoice(c)
                          submit(c)
                        }}
                        disabled={lockChoice}
                        style={{
                          height: 58,
                          borderRadius: isSpecialSkin ? 10 : 14,
                          border: isSpecialSkin

                          ? 'none'

                          : selectedChoice === c

                            ? '1.5px solid #99703B'

                            : '1.5px solid #C9A16D',
                          fontSize: '0.86rem',
                          background: isSpecialSkin
                            ? `url(${selectedChoice === c ? skin.answerSelected : skin.answers[0]}) center / 100% 100% no-repeat`
                              : selectedChoice === c

                                ? 'linear-gradient(165deg, #DDB77B 0%, #B38A4E 50%, #88602F 100%)'

                                : 'linear-gradient(165deg, #FFFCF7 0%, #F7EDDF 50%, #EBD6B9 100%)',
                          color: isMystery

                          ? '#241e18'

                          : isSpecialSkin

                            ? skin.colors.answerText

                            : selectedChoice === c

                              ? '#fff'

                              : skin.colors.answerText,

                        textShadow: isMystery

                          ? '0 1px 1px rgba(255,255,255,.35)'

                          : isSpecialSkin

                            ? skin.colors.answerShadow

                            : selectedChoice === c

                              ? '0 1px 2px rgba(80,45,0,.35)'

                              : skin.colors.answerShadow,

                          fontWeight: isAction ? 800 : 700,
                          opacity: lockChoice ? 0.4 : 1,
                          pointerEvents: lockChoice ? 'none' : 'auto',
                          transition: 'opacity 0.2s ease, transform 0.12s ease, box-shadow 0.12s ease',

                          boxShadow: isSpecialSkin
  ? 'none'
  : selectedChoice === c
    ? 'inset 0 0 0 2px rgba(255,235,190,.5), inset 0 3px 7px rgba(90,55,20,.25), 0 2px 5px rgba(90,60,30,.25)'
    : 'inset 0 0 0 2px rgba(255,255,255,.85), inset 0 -4px 6px rgba(170,125,70,.15), 0 5px 10px rgba(100,65,30,.22)',
                        }}>
                        <div style={{
                          padding: '2px 6px',
                          textAlign: 'center',
                          lineHeight: 1.25,
                          wordBreak: 'keep-all'
                        }}>
                          {c}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    {/* 주관식 모드 답 입력영역 */}
                    <div style={{
                      position: 'relative',
                      marginBottom: 8
                    }}>
                      <div style={{
                        display: 'flex',
                        gap: 8,
                        marginBottom: 8
                      }}>
                        <input
                          ref={inputRef}
                          value={input}
                          onChange={e => {
                            const v = e.target.value
                            setInput(v)

                            // 입력 없으면 초기화
                            if (!v.trim()) {
                              setSuggestions([])
                              return
                            }

                            // 전체 영화 아직 로딩 안됐으면 중단
                            if (!allMovies.length) return
                            const keyword = normalize(v)
                            const starts = []
                            const includes = []

                            allMovies.forEach(m => {
                              const title = normalize(m.title)

                              if (title.startsWith(keyword)) {
                                starts.push(m)
                              } else if (title.includes(keyword)) {
                                includes.push(m)
                              }
                            })

                            const filtered = [
                              ...starts.sort((a, b) => a.title.localeCompare(b.title)),
                              ...includes.sort((a, b) => a.title.localeCompare(b.title))
                            ].slice(0, 5)
                            setSuggestions(filtered)
                          }}
                          onKeyDown={e => {
                            // ↓ 아래 이동
                            if (e.key === 'ArrowDown') {
                              e.preventDefault()
                              setSelectedSuggestion(prev =>
                                Math.min(prev + 1, suggestions.length - 1)
                              )
                              return
                            }
                            // ↑ 위 이동
                            if (e.key === 'ArrowUp') {
                              e.preventDefault()
                              setSelectedSuggestion(prev =>
                                Math.max(prev - 1, 0)
                              )
                              return
                            }
                            // 엔터 선택
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              // 자동완성 선택
                              if (
                                selectedSuggestion >= 0 &&
                                suggestions[selectedSuggestion]
                              ) {
                                setInput(suggestions[selectedSuggestion].title)
                                setSuggestions([])
                                setSelectedSuggestion(-1)
                                return
                              }
                              // 일반 제출
                              submit()
                            }
                          }}
                          placeholder="영화 제목 입력"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            height: 46,
                            borderRadius: isSciFi || isHorrorParty ? 10 : 11,

                            border: isMystery
                              ? '1.5px solid #A88B63'
                              : isAsia
                                ? '1.5px solid #9A8253'
                                : isAnimation
                                  ? '1.5px solid #C5C5BE'
                                  : isKorea
                                    ? '1.5px solid #a98253'
                                    : isSciFi
                                      ? '1.5px solid #00D9F5'
                                      : isHorrorParty
                                        ? '1.5px solid #9B1717'
                                        : '1.5px solid #e8e4dd',

                            background: isMystery
                              ? 'rgba(239, 220, 179, .96)'
                              : isAsia
                                ? 'rgba(244, 232, 205, .97)'
                                : isAnimation
                                  ? 'rgba(239, 237, 230, .96)'
                                  : isKorea
                                    ? 'rgba(243,226,196,.97)'
                                    : isSciFi
                                      ? 'rgba(6,20,30,.96)'
                                      : isHorrorParty
                                        ? 'rgba(18,8,10,.96)'
                                        : '#faf9f7',

                            color: isMystery
                              ? '#3A2B20'
                              : isAsia
                                ? '#423923'
                                : isAnimation
                                  ? '#343B48'
                                  : isKorea
                                    ? '#2b2218'
                                    : isSciFi || isHorrorParty
                                      ? '#FFFFFF'
                                      : '#232323',

                            boxShadow: isSciFi
                              ? '0 0 12px rgba(0,217,245,.25), inset 0 0 12px rgba(0,217,245,.08)'
                              : isHorrorParty
                                ? '0 0 12px rgba(150,0,0,.25), inset 0 0 10px rgba(100,0,0,.12)'
                                : isMystery
                                  ? '0 3px 10px rgba(0,0,0,.25)'
                                  : 'none',

                            padding: '0 14px',
                            fontSize: 15,
                            outline: 'none',
                          }}
                        />
                        <button
                          onClick={() => {
                            submit()
                          }}
                          style={{
                          width: 72,
                          height: 46,
                          borderRadius: 11,

                          background: isHorrorParty || isSciFi || isKorea || isAnimation || isAsia || isAction
                            ? `url(${skin.buttons.common}) center / 100% 100% no-repeat`
                            : isMystery
                              ? '#66503A'
                              : '#e8808c',

                          color: isMystery
                            ? '#F5F1E8'
                            : skin.colors.nextHintText,

                          textShadow: isMystery
                            ? skin.colors.buttonShadow
                            : skin.colors.nextHintShadow,

                          fontWeight: 700,
                          fontSize: '0.8rem',

                          border: isMystery
                            ? '1.5px solid #A88B63'
                            : 'none',
                        }}
                        >
                          정답
                        </button>
                      </div>

                      {/* 입력 자동완성 */}
                      {suggestions.length > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: 52,

                            background: isKorea
                              ? 'rgba(243,226,196,.98)'
                              : isSciFi
                                ? 'rgba(6,20,30,.98)'
                                : isHorrorParty
                                  ? 'rgba(18,8,10,.98)'
                                  : '#fff',

                            border: isKorea
                              ? '1.5px solid #a98253'
                              : isSciFi
                                ? '1.5px solid #00D9F5'
                                : isHorrorParty
                                  ? '1.5px solid #9B1717'
                                  : '1px solid #ddd',

                            borderRadius: 10,
                            overflow: 'hidden',
                            zIndex: 50,

                            boxShadow: isKorea
                              ? '0 6px 18px rgba(60,35,15,.25)'
                              : isSciFi
                                ? '0 6px 24px rgba(0,0,0,.65), 0 0 12px rgba(0,217,245,.2)'
                                : isHorrorParty
                                  ? '0 6px 24px rgba(0,0,0,.75), 0 0 12px rgba(150,0,0,.2)'
                                  : 'none',
                          }}
                        >
                          {suggestions.map((s, i) => (
                            <div
                              key={i}
                              onClick={() => {
                                setInput(s.title)
                                setSuggestions([])
                                inputRef.current?.focus()
                              }}
                              style={{
                                padding: '10px 12px',
                                fontSize: '0.8rem',

                                borderBottom: isKorea
                                  ? '1px solid rgba(169,130,83,.35)'
                                  : isSciFi
                                    ? '1px solid rgba(0,217,245,.18)'
                                    : isHorrorParty
                                      ? '1px solid rgba(180,40,40,.25)'
                                      : '1px solid #eee',

                                cursor: 'pointer',

                                background: isKorea
                                  ? selectedSuggestion === i
                                    ? '#d9b88a'
                                    : 'transparent'
                                  : isSciFi
                                    ? selectedSuggestion === i
                                      ? 'rgba(0,217,245,.22)'
                                      : 'transparent'
                                    : isHorrorParty
                                      ? selectedSuggestion === i
                                        ? 'rgba(150,20,20,.35)'
                                        : 'transparent'
                                      : selectedSuggestion === i
                                        ? '#f3f0eb'
                                        : '#fff',

                                color: isKorea
                                  ? '#2b2218'
                                  : isSciFi
                                    ? selectedSuggestion === i
                                      ? '#00E5FF'
                                      : '#E8F3F7'
                                    : isHorrorParty
                                      ? selectedSuggestion === i
                                        ? '#FF7777'
                                        : '#E8DADA'
                                      : selectedSuggestion === i
                                        ? '#1a1814'
                                        : '#555',

                                fontWeight: selectedSuggestion === i ? 700 : 500,
                                transition: 'all .12s ease'
                              }}
                            >
                              {s.title}
                            </div>
                          ))}
                        </div>
                      )}


                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                {/* 정답영화정보 영역 */}
                {fbt === 'ok' && (
                  <div style={{
                    marginTop: 22,
                    marginBottom: 14
                  }}>
                    <div style={{
                      position: 'relative',
                      marginBottom: 10
                    }}>
                      {/* 정답 제목 */}
                      <div style={{
                        fontSize: '1.3rem',
                        fontWeight: 800,
                        color: isHorrorParty
                          ? '#ffffff'
                          : (isSpecialSkin || isPeriodSkin)
                            ? skin.colors.resultTitle
                            : '#8b6a2d',
                        textShadow: (isKorea || isPeriodSkin)
                          ? skin.colors.resultTitleShadow
                          : isSciFi
                            ? '0 2px 8px rgba(0,0,0,.95)'
                            : isAnimation
                              ? '0 1px 2px rgba(255,255,255,.65)'
                              : isMystery || isAsia
                                ? '0 2px 5px rgba(0,0,0,.8)'
                                : 'none',
                        marginBottom: 4,
                        textAlign: 'center',
                        lineHeight: 1.3
                      }}>
                        {m.title}
                      </div>

                      {/* 정답률 메시지 및 신고 버튼 */}
                      <div style={difficultyMessage ? {
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        gap: 6, marginTop: 4
                      } : {
                        position: 'absolute',
                        right: 0,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        zIndex: 10
                      }}>
                        {difficultyMessage && (
                          <div style={{
                            fontSize: '0.8rem', minWidth: 0, wordBreak: 'keep-all',
                            color: (isPeriodSkin || isSpecialSkin) ? skin.colors.reportText : 'rgba(92,91,91,.85)',
                            textShadow: (isPeriodSkin || isSpecialSkin) ? skin.colors.reportShadow : 'none'
                          }}>
                            {difficultyMessage[0]}<span style={{
                              color: '#FFD700', fontWeight: 800,
                              textShadow: '0 1px 3px rgba(0,0,0,.9)'
                            }}>{difficultyMessage[1]}</span>{difficultyMessage[2]}
                          </div>
                        )}
                        <button
                          onClick={handleReport}

                          disabled={showReportToast || !!reportTarget || developerMode}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: (isPeriodSkin || isAnimation || isAsia || isMystery || isKorea || isSciFi)
                              ? skin.colors.reportText
                              : isHorrorParty
                                ? 'rgba(255,255,255,.85)'
                                : 'rgba(92,91,91,.72)',

                            textShadow: (isPeriodSkin || isAnimation || isAsia || isMystery || isKorea || isSciFi)
                              ? skin.colors.reportShadow
                              : isHorrorParty
                                ? '0 2px 5px rgba(0,0,0,.9)'
                                : 'none',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            padding: 4,
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          신고
                        </button>

                        
                      </div>
                    </div>

                    {/* 영화 카드 */}
                    <div style={{
                      position: 'relative',
                      borderRadius: 22,
                      overflow: 'hidden',
                      border: (isSciFi || isKorea)
                        ? skin.colors.movieInfoBorder
                        : isHorrorParty
                          ? '1px solid rgba(150,20,20,.35)'
                          : 'none',
                      background: (isSciFi || isKorea || selGrade === 'hk')
                        ? skin.colors.movieInfoBg
                        : isHorrorParty
                          ? 'rgba(0,0,0,.85)'
                          : 'rgba(255,255,255,.95)',
                      backdropFilter: isHorrorParty
                        ? 'blur(8px)'
                        : 'none',
                      boxShadow: (isSciFi || isKorea)
                        ? skin.colors.movieInfoGlow
                        : undefined,
                      padding: 16,
                      marginBottom: 14
                    }}>
                      {watchProviders?.length > 0 && (
                          <div style={{
                            position: 'absolute',
                            top: 18,
                            right: 18,
                            display: 'flex',
                            gap: 7,
                            zIndex: 5
                          }}>

                            {watchProviders.slice(0, 3).map(provider => (

                              <div

                                key={provider.provider_id}

                                onClick={(e) => {

                                  e.stopPropagation()

                                  setActiveProviderId(provider.provider_id)

                                  setTimeout(() => {

                                    setActiveProviderId(null)

                                  }, 1000)

                                }}

                                style={{

                                  position: 'relative',

                                  cursor: 'pointer'

                                }}

                              >

                                {activeProviderId === provider.provider_id && (

                                  <div style={{

                                    position: 'absolute',

                                    bottom: 30,

                                    left: '50%',

                                    transform: 'translateX(-50%)',

                                    background: '#202020',

                                    color: '#ffffff',

                                    fontSize: 8,

                                    fontWeight: 800,

                                    padding: '4px 7px',

                                    borderRadius: 8,

                                    whiteSpace: 'nowrap',

                                    zIndex: 10

                                  }}>

                                    {provider.provider_name}

                                  </div>

                                )}

                                <img

                                  src={`/ott/${provider.provider}.webp`}

                                  alt={provider.provider_name}

                                  title={provider.provider_name}

                                  style={{

                                    width: 24,

                                    height: 24,

                                    borderRadius: 7,

                                    objectFit: 'cover'

                                  }}

                                />

                              </div>

                            ))}

                          </div>

                        )}

                      <div style={{
                        display: 'flex',
                        gap: 15,
                        alignItems: 'stretch'
                      }}>

                        {/* 포스터 */}
                        <div style={{
                          width: 100,
                          height: 150,
                          borderRadius: 16,
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: '#f5f3ef'
                        }}>

                          {m.poster_path ? (
                            <PosterImage
                              movie={m} size="w185"
                              alt=""
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <img
                              src="/no_poster.webp"
                              alt="No Poster"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          )}
                        </div>

                        {/* 정보 */}
                        <div style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          minWidth: 0
                        }}>

                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5
                          }}>

                            {/* 연도 */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              fontSize: '0.75rem',
                              color: movieInfoTextColor,
                            }}>
                              <span style={{
                                width: 38,
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                fontSize: '0.75rem'
                              }}>개봉</span>
                              <span>{m.year || '-'}</span>
                            </div>

                            {/* 국가 */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              fontSize: '0.75rem',
                              color: movieInfoTextColor,
                            }}>
                              <span style={{
                                width: 38,
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                fontSize: '0.75rem'
                              }}>국가</span>
                              <span>{m.country || '-'}</span>
                            </div>


                            {/* 장르 */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              fontSize: '0.75rem',
                              color: movieInfoTextColor,
                            }}>
                              <span style={{
                                width: 38,
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                fontSize: '0.75rem'
                              }}>장르</span>
                              <span>{m.final_genre || '-'}</span>
                            </div>


                            {/* 감독 */}

                            <div style={{

                              display: 'flex',

                              alignItems: 'flex-start',

                              gap: 10,

                              fontSize: '0.75rem',

                              color: movieInfoTextColor,

                              lineHeight: 1.5

                            }}>

                              <span style={{

                                width: 38,

                                flexShrink: 0,

                                whiteSpace: 'nowrap',

                                fontSize: '0.75rem'

                              }}>

                                감독

                              </span>

                              <span style={{

                                flex: 1,

                                minWidth: 0,

                                display: '-webkit-box',

                                WebkitLineClamp: 2,

                                WebkitBoxOrient: 'vertical',

                                overflow: 'hidden',

                                textOverflow: 'ellipsis',

                                overflowWrap: 'anywhere'

                              }}>

                                {

                                  m.credits?.crew

                                    ?.find(p => p.job === 'Director')

                                    ?.name || '-'

                                }

                              </span>

                            </div>

                            {/* 배우 */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 10,
                              fontSize: '0.75rem',
                              color: movieInfoTextColor,
                              lineHeight: 1.5
                            }}>
                              <span style={{ width: 38, flexShrink: 0, whiteSpace: 'nowrap', fontSize: '0.75rem' }}>출연
                              </span>
                              <span>
                                {
                                  m.credits?.cast
                                    ?.slice(0, 3)
                                    ?.map(a => a.name)
                                    ?.join(' · ')
                                  || '-'
                                }
                              </span>
                            </div>

                            {/* 영상 */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              fontSize: '0.75rem',
                              color: movieInfoTextColor,
                            }}>
                              <span style={{
                                width: 38,
                                flexShrink: 0,
                                whiteSpace: 'nowrap',
                                fontSize: '0.75rem'
                              }}>
                                영상
                              </span>
                              {m.youtubeKey ? (
                                <span
                                  onClick={() => {
                                    pauseBgmForVideo()
                                    setTrailerKey(m.youtubeKey)
                                  }}
                                  style={{
                                    cursor: 'pointer',
                                    color: isSciFi
                                      ? '#00E5FF'
                                      : '#c84f4f',
                                    fontWeight: 700
                                  }}
                                >
                                  🎬 영상 보기
                                </span>
                              ) : (
                                <span>-</span>
                              )}
                            </div>
                          </div>

                          {/* 시놉시스 및 찜하기 */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            marginTop: 10,
                            width: '100%'
                          }}>
                          {m.overview && (
                            <button
                              onClick={() => {
                                setShowSynopsis(v => !v)
                                setTimeout(() => {
                                  scrollRef.current?.scrollTo({
                                    top: scrollRef.current.scrollHeight,
                                    behavior: 'smooth'
                                  })
                                }, 400)
                              }}
                              style={{
                                marginTop: 0,
                                border: 'none',
                                background: 'none',
                                padding: 0,
                                textAlign: 'left',
                                fontSize: '0.8rem',
                                fontWeight: 800,
                                color: (isSciFi || isKorea)
                                  ? skin.colors.movieInfoText
                                  : isHorrorParty
                                    ? 'rgba(255,255,255,.88)'
                                    : '#666',
                                cursor: 'pointer'
                              }}>
                              {showSynopsis
                                ? '줄거리 ▲'
                                : '줄거리 ▼'}
                            </button>
                          )}

                          <div style={{
                            marginLeft: 'auto',
                            flexShrink: 0
                          }}>
                            <WishlistButton
                              movieId={m.id}
                              color={movieInfoTextColor}
                              fontSize="0.8rem"
                            />
                          </div>
                          </div>
                        </div>

                      </div>

                      {/* 시놉시스 */}
                      {showSynopsis && m.overview && (
                        <div style={{
                          marginTop: 18,
                          paddingTop: 16,
                          borderTop: isSciFi
                            ? '1px solid rgba(0,217,245,.35)'
                            : isKorea
                              ? '1px solid rgba(117,69,45,.35)'
                              : '1px solid #efebe5',
                          fontSize: '0.82rem',
                          lineHeight: 1.7,
                          color: movieInfoTextColor,
                        }}>
                          {m.overview}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 하단 버튼 */}
                {fbt !== 'sk' && (
                <button
                  
                  onClick={() => {
                    playSound('click')
                    nextQ()
                  }}
                    style={{
                      width: '100%',
                      height: 60,
                      aspectRatio: isComedy ? '315 / 93' : undefined,
                      borderRadius: (isRomance || isAction || isComedy) ? 0 : 14,
                      border: isHorrorParty ? 'none' : 'none',
                      background: `url(${skin.buttons.nextQuiz}) center / 100% 100% no-repeat`,
                      color: isMystery
                        ? skin.colors.nextQuizText
                        : isHorrorParty
                          ? '#850a0a'
                          : isSpecialSkin
                            ? skin.colors.buttonText
                            : '#fff',

                      textShadow: isMystery
                        ? skin.colors.nextQuizShadow
                        : isHorrorParty
                          ? '0 2px 5px rgba(0,0,0,.8)'
                          : 'none',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      boxShadow: (isRomance || isAction || isComedy)
                        ? 'none'
                        : 'inset 0 2px 2px rgba(255,255,255,.22), 0 6px 16px rgba(0,0,0,.55)',
                      overflow: 'hidden'
                    }}
                  >
                  {qi + 1 < pool.length ? '다음 문제' : '결과 보기'}
                </button>
                )}
              </>
            )}
          </div>
        </div>
        {answered && fbt === 'sk' && (
          <div key={`fail-overlay-${qi}`} style={{
            position: 'absolute', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,.66)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', padding: 24
          }}>
            <div style={{ width: '100%', maxWidth: 340, display: 'flex',
              flexDirection: 'column', alignItems: 'center', gap: 24 }}>
              <img src="/skins/default/fail.webp" alt="FAIL" className="fail-stamp" style={{
                width: '88%', height: 'auto', display: 'block',
                animation: 'failStampHit .42s cubic-bezier(.2,.8,.3,1) both'
              }} />
              <div className="fail-actions" style={{
                position: 'relative',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
                animation: 'failActionsIn .22s .32s ease-out both'
              }}>
                {/* 하단 버튼 */}
                <button
                  
                  onClick={() => {
                    playSound('click')
                    nextQ()
                  }}
                    style={{
                      width: '100%',
                      height: 60,
                      aspectRatio: isComedy ? '315 / 93' : undefined,
                      borderRadius: (isRomance || isAction || isComedy) ? 0 : 14,
                      border: 'none',
                      background: isComedy
                        ? `url(${skin.buttons.nextQuiz}) center / contain no-repeat`
                        : `url(${skin.buttons.nextQuiz}) center / 100% 100% no-repeat`,
                      backgroundColor: 'transparent',
                      color: isMystery
                        ? skin.colors.nextQuizText
                        : isHorrorParty
                          ? '#850a0a'
                          : isSpecialSkin
                            ? skin.colors.buttonText
                            : '#fff',

                      textShadow: isMystery
                        ? skin.colors.nextQuizShadow
                        : isHorrorParty
                          ? '0 2px 5px rgba(0,0,0,.8)'
                          : 'none',
                      fontWeight: 800,
                      fontSize: '1rem',
                      boxShadow: (isRomance || isAction || isComedy)
                        ? 'none'
                        : 'inset 0 2px 2px rgba(255,255,255,.22), 0 6px 16px rgba(0,0,0,.55)',
                      cursor: 'pointer',
                      overflow: 'hidden'
                    }}
                  >
                  {qi + 1 < pool.length ? '다음 문제' : '결과 보기'}
                </button>
                
              </div>
            </div>
          </div>
        )}
      </div>

      {reportTarget && <ReportConfirmModal message="잘못된 힌트나 영화정보를 신고하시겠습니까?" onCancel={() => setReportTarget(null)} onConfirm={submitQuizReport}/>}
      {/* 신고 toast */}

      {showReportToast && (

        <div style={{

          position: 'fixed',

          left: '50%',

          bottom: 90,

          transform: 'translateX(-50%)',

          background: 'rgba(30,30,30,0.92)',

          color: '#fff',

          padding: '12px 24px',

          borderRadius: 18,

          fontSize: '0.85rem',

          fontWeight: 700,

          textAlign: 'center',

          lineHeight: 1.5,

          whiteSpace: 'nowrap',

          pointerEvents: 'none',

          zIndex: 9999,

          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',

          backdropFilter: 'blur(8px)'

        }}>

          신고가 접수되었습니다.

        </div>

      )}

      <style jsx>{`

       @keyframes failStampHit {
         0% { transform: scale(1.85); opacity: 0; }
         35% { opacity: 1; }
         60% { transform: scale(.94); opacity: 1; }
         100% { transform: scale(1); opacity: 1; }
       }
       @keyframes failActionsIn {
         from { opacity: 0; transform: translateY(8px); }
         to { opacity: 1; transform: translateY(0); }
       }
       @media (prefers-reduced-motion: reduce) {
         .fail-stamp, .fail-actions { animation: none !important; }
         .countdown-flash { display: none !important; }
       }
       @keyframes wrongScreenFlash {

        0%   { opacity: 0; }

        10%  { opacity: 1; }

        30%  { opacity: 1; }

        100% { opacity: 0; }

      }

      `}</style>

      <style jsx>{`
                @keyframes comboPulse {
                  0%   { transform: scale(1) }
                  50%  { transform: scale(1.06) }
                  100% { transform: scale(1) }
                }
              `}</style>

      <style jsx>{`
                @keyframes hintSlideDown {
                  from {
                    opacity: 0;
                    transform: translateY(-10px);
                  }
                  to {
                    opacity: 1;
                    transform: translateY(0);
                  }
                }
              `}</style>

      <style jsx>{`
                @keyframes popLife {
                  0% {
                    opacity: 0;
                    transform: translateY(6px) scale(0.8);
                  }
                  40% {
                    opacity: 1;
                    transform: translateY(-4px) scale(1.1);
                  }
                  100% {
                    opacity: 0;
                    transform: translateY(-10px) scale(1);
                  }
                }
              `}</style>

      <style jsx>{`
                @keyframes menuFade{
                  from{
                    opacity:0;
                    transform:translateY(-6px);
                  }

                  to{
                    opacity:1;
                    transform:translateY(0);
                  }
                }
              `}</style>

    </AppLayout>
  )
}