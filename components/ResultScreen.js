'use client'

import {posterSrc} from '../library/posters'
import PosterImage from './PosterImage'
import { playSound} from '../library/audioManager'
import { isAndroidApp } from '../utils/platform'
import { getModeSkin } from './ModeSkins'
import { useRef, useEffect, useState } from 'react'
import DefaultAnimatedBackground from './DefaultAnimatedBackground'

export default function ResultScreen(props) {

  const {
    users,
    supabase,
    setScreen,
    selChar,
    results,
    ranking,
    currentUser,
    selGrade,
    authUser,
    AppLayout,
    displayScore,
    setDisplayScore,
    onOpenRanking,
    resultView,
    setResultView,
    isLevelCompleted,
    visibleResults,
    loadMovieDetail,
    rankingRevealDone,
    CHARS,
    showProfile,
    setShowProfile,
    setProfileStats,
    setProfileUser,
    setAnimateStats,
    profileUser,
    animateStats,
    profileStats,
    LEVEL_TITLES,
    recommendStatus,
    loadingDots,
    CharAvatar,
    openMovieRecommend,
    showRecommendModal,
    setShowRecommendModal,
    recommendMovie,
    trailerKey,
    setTrailerKey,
    showMovieCard,
    setShowMovieCard,
    movieCard,
    movieCardFlipped,
    setMovieCard,
    setMovieCardFlipped,
    loadMovies,
    skipResultAnimation,
    setSkipResultAnimation,
    loadRanking,
    collectionTargetUserId,
    setCollectionTargetUserId, 
    setCollectionReturnScreen,
    showAppToast,
    showAnswers,
    handleShowAnswers,
    instantAnswerActive,
    instantAnswerLabel,
    perfectReward,
    getProfileStats,
    setWatchProviders
  } = props




  const isHorrorParty = selGrade === 'horror'
  const isSciFi = selGrade === 'sf'
  const isKorea = selGrade === 'kr'
  const skin = getModeSkin(selGrade)
  const isPeriodSkin = ['1990s', '2000s', '2010s', '2020s', 'old', 'all'].includes(skin.key)
  const hasCustomBackground = skin.key !== 'default'
  const isRomance = selGrade === 'romance'
  const isAction = selGrade === 'action'
  const isComedy = selGrade === 'comedy'

  const isDefaultSkin = ![
    'sf', 'kr', 'anime', 'thriller', 'hk', 'horror', 'romance', 'action', 'comedy'
  ].includes(selGrade)

  const romanceButtonStyle = (isRomance || isAction || isComedy) ? {
    background: `url(${skin.buttons.common}) center / 100% 100% no-repeat`,
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: 0,
    boxShadow: 'none',
    color: skin.colors.resultButtonText,
    textShadow: 'none',
  } : {}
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

const totalScoreRef = useRef(null)
const posterScoreRefs = useRef([])
const resultCardSoundsPlayed = useRef(new Set())
const flightAnimations = useRef([])
const flightLayerRef = useRef(null)
const [loadedPosters, setLoadedPosters] = useState({})
const [revealStarted, setRevealStarted] = useState(false)
const [revealFinished, setRevealFinished] = useState(false)
  const perfectSoundPlayed = useRef(false)

  useEffect(() => {
    if (!perfectReward || !revealFinished || skipResultAnimation) return
    if (perfectSoundPlayed.current) return

    perfectSoundPlayed.current = true
    playSound('perfect', 0.85)
  }, [perfectReward, revealFinished, skipResultAnimation])

const [missionRevealDone, setMissionRevealDone] = useState({})
const [showResultButtons, setShowResultButtons] = useState(false)
const [showAnswerInfo, setShowAnswerInfo] = useState(false)
const [animatedScore, setAnimatedScore] = useState(null)
const latestDisplayScore = useRef(displayScore)
latestDisplayScore.current = displayScore
const posterStart = 300
const posterInterval = 300
const requiredPosterPaths = results.filter(r => r.correct === true && r.poster_path).map(r => r.poster_path)
const allPostersReady = requiredPosterPaths.every(path => loadedPosters[path])

// 이미지 준비와 카드 등장 시점을 분리한다. 최대 2초만 기다린다.
useEffect(() => {
  if (skipResultAnimation || revealStarted || !results.length) return
  if (allPostersReady) {
    setRevealStarted(true)
    return
  }
  const timer = setTimeout(() => setRevealStarted(true), 2000)
  return () => clearTimeout(timer)
}, [allPostersReady, revealStarted, skipResultAnimation, results.length])

useEffect(() => {
  if (skipResultAnimation || !revealStarted) return

  setAnimatedScore(latestDisplayScore.current || 0)
  const timers = []
  const frames = new Set()
  let cancelled = false
  const queueFrame = callback => {
    const id = requestAnimationFrame(now => {
      frames.delete(id)
      if (!cancelled) callback(now)
    })
    frames.add(id)
  }
  const animations = flightAnimations.current

  results.forEach((r, i) => {
    if (!r.correct || Number(r.score) <= 0) return

    const timer = setTimeout(() => {
      const source = posterScoreRefs.current[i]
      const target = totalScoreRef.current
      const layer = flightLayerRef.current

      if (!source || !target || !layer) return

      const from = source.getBoundingClientRect()
      const to = target.getBoundingClientRect()

      const startX = from.left + from.width / 2
      const startY = from.top + from.height / 2

      const endX = to.left + to.width / 2
      const endY = to.top + to.height / 2

      const dx = endX - startX
      const dy = endY - startY

      const el = document.createElement('div')

      el.textContent = `+${r.score}`

      Object.assign(el.style, {
        position: 'fixed',
        left: `${startX}px`,
        top: `${startY}px`,
        fontSize: '1.4rem',
        fontWeight: '900',
        color: '#FFD58A',
        textShadow: '0 2px 5px rgba(0,0,0,.9)',
        pointerEvents: 'none',
        zIndex: '9999',
        whiteSpace: 'nowrap'
      })

      layer.appendChild(el)

      const animation = el.animate([
        {
          transform: 'translate(-50%, -50%) scale(0.8)',
          opacity: 0
        },
        {
          transform: 'translate(-50%, -50%) scale(1.25)',
          opacity: 1,
          offset: 0.5
        },
        {
          transform: `translate(calc(-50% + ${dx * 0.3}px), calc(-50% + ${dy * 0.3}px)) scale(1.1)`,
          opacity: 1,
          offset: 0.5
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.3)`,
          opacity: 0
        }
      ], {
        duration: 1200,
        easing: 'ease-in',
        fill: 'forwards'
      })

      animations.push(animation)

      animation.onfinish = () => {
        el.remove()

        const earnedScore = Number(r.score)

const countDuration = 450

const startTime = performance.now()

let addedScore = 0

const countUp = (now) => {

  const progress = Math.min(

    (now - startTime) / countDuration,

    1

  )

  const nextAdded = Math.floor(earnedScore * progress)

  const diff = nextAdded - addedScore

  if (diff > 0) {

    setAnimatedScore(prev => (prev ?? 0) + diff)

    addedScore = nextAdded

  }

  if (progress < 1) {

    queueFrame(countUp)

  }

}

queueFrame(countUp)

        const pulse = target.animate([
          { transform: 'scale(1)' },
          { transform: 'scale(1.12)' },
          { transform: 'scale(1)' }
        ], {
          duration: 220,
          easing: 'ease-out'
        })

        animations.push(pulse)
      }

      animation.oncancel = () => el.remove()

    }, posterStart + 350 + i * posterInterval)

    timers.push(timer)
  })

  timers.push(setTimeout(() => setShowResultButtons(true),
    posterStart + Math.max(0, results.length - 1) * posterInterval))

  timers.push(setTimeout(() => setRevealFinished(true),
    posterStart + 350 + Math.max(0, results.length - 1) * posterInterval + 1750))

  return () => {
    cancelled = true
    frames.forEach(cancelAnimationFrame)
    timers.forEach(clearTimeout)
    animations.forEach(a => a.cancel())
    animations.length = 0
  }
}, [results, skipResultAnimation, revealStarted])
  

  // Warm only revealed posters, without delaying the result animation or taps.
  const cardPreloadKey = [...new Set(results.slice(0, 5)
    .filter(r => (r.correct === true || showAnswers.includes(r.id)) && r.poster_path)
    .map(r => posterSrc(r)))].join('|')
  useEffect(() => {
    if ((!revealStarted && !skipResultAnimation) || !cardPreloadKey) return
    const images = cardPreloadKey.split('|').map(path => {
      const img = new Image()
      img.fetchPriority = 'low'
      img.src = path
      return img
    })
    return () => { images.length = 0 }
  }, [cardPreloadKey, revealStarted, skipResultAnimation])

  const safeUsers = Array.isArray(users) ? users : []
  const user = currentUser
  const baseScore = user?.score ?? 0
  const roundScore = (results ?? []).reduce((s, r) => s + r.score, 0)
  const tot = baseScore + roundScore
  const nickname = user?.nickname || 'USER'
  const currentGrade = selGrade
  const hasFail = results.some(r => r.correct !== true && r.id != null && !showAnswers.includes(r.id))
  const char = CHARS.find(c => c.id === selChar)
  const safeRankingSource = Array.isArray(ranking) ? ranking : []
  const patchedRanking = safeRankingSource.map(r => {
  const isMe =
    String(r.user_id) === String(currentUser?.userId)

    if (isMe) {
      return {
        ...r,
        score: displayScore || r.score
      }
    }
    return r
  })

const sortedRanking = [...patchedRanking].sort(

  (a, b) => b.score - a.score

)


  let lastRank = 1
  const ranked = sortedRanking.map((r, i) => {
    if (i === 0) {
      return { ...r, rank: 1 }
    }
    const prev = sortedRanking[i - 1]
    if (r.score === prev.score) {
      return { ...r, rank: lastRank }
    }
    lastRank = i + 1
    return { ...r, rank: lastRank }
  })

  return (

    <AppLayout>
      <div

        className={`result-screen ${isHorrorParty ? 'skin-horror' : ''}`}

        style={{

          height: 'calc(100dvh - var(--safe-top, 0px) - var(--safe-bottom, 0px))',

          overflow: 'hidden',

          background: isHorrorParty
            ? `linear-gradient(rgba(0,0,0,.30), rgba(0,0,0,.55)), url(${skin.background}) center / cover no-repeat`
            : hasCustomBackground
              ? `url(${skin.background}) center / cover no-repeat`
              : '#F7EBDD',

          display: 'flex',

          flexDirection: 'column',

          padding: 'calc(12px + var(--safe-top, 0px) + var(--android-top, 0px)) 0 8px',

          position: 'relative',

          isolation: 'isolate'

        }}

      >

        {/* 디폴트 스킨 애니메이션 배경 */}
        {!hasCustomBackground && <DefaultAnimatedBackground />}

        {/* 상단 영역 */}
        <div style={{
          flexShrink: 0,
          paddingTop: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 4 }}>
          <div style={{
            position: 'relative',
            width: 42,
            height: 42,
            borderRadius: '50%',
            background: isHorrorParty
              ? 'rgba(25,25,25,.55)'
              : '#faf9f7',
            backdropFilter: isHorrorParty ? 'blur(8px)' : 'none',
            border: isHorrorParty
              ? '2px solid rgba(255,255,255,.18)'
              : '2.5px solid #f2d7dc',
            boxShadow: isHorrorParty
              ? '0 8px 20px rgba(0,0,0,.35)'
              : `
                  0 0 0 3px rgba(255,107,122,0.10),
                  0 8px 20px rgba(255,107,122,0.12)
                `,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <div>
              <svg viewBox="0 0 80 80" style={{ width: 42, height: 42, display: 'block' }}>
                {char?.svg?.props?.children}
              </svg>
            </div>

          </div>

          <div style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: skin.colors.resultName,
            marginBottom: 0,
            textShadow: (isPeriodSkin || isKorea || selGrade === 'anime' || selGrade === 'thriller')
              ? skin.colors.resultNameShadow
              : isSciFi
                ? '0 2px 6px rgba(0,0,0,.95), 0 0 12px rgba(0,0,0,.8)'
                : 'none',
          }}>
            {nickname}
          </div>

          </div>

          <div ref={totalScoreRef} style={{
            fontSize: '2.2rem',
            fontWeight: 900,
            color: skin.colors.resultTotalScore,
            textShadow: (isPeriodSkin || isKorea || ['anime', 'thriller'].includes(selGrade))
              ? skin.colors.resultTotalScoreShadow
              : 'none',
          }}>
            {((skipResultAnimation || revealFinished ? displayScore : (animatedScore ?? displayScore)) || 0).toLocaleString()}점
          </div>

          <div style={{
            marginTop: 8,
            marginBottom: 8,
            display: 'flex',
            justifyContent: 'center'
          }}>
            <button
              onClick={async () => {
                playSound('click')
                onOpenRanking()
              }}

              style={{
                padding: '7px 16px',
                borderRadius: 20,

                border: isSciFi

                ? '1.5px solid #00D9F5'

                : isHorrorParty

                  ? '1.5px solid #AA0202'

                  : isKorea

                    ? `1.5px solid ${skin.colors.resultButtonText}`

                    : ['anime', 'hk', 'thriller'].includes(selGrade)

                      ? `1.5px solid ${skin.colors.rankingButtonText}`

                      : '1.5px solid #B8A58C',

              boxShadow: isSciFi

                ? '0 0 8px rgba(0,217,245,.35)'

                : 'inset 0 -3px 5px rgba(0,0,0,.08), 0 3px 6px rgba(0,0,0,.3)',

                background: isSciFi
                  ? 'rgba(5,15,25,.92)'
                  : '#fff',

                color: isSciFi
                  ? '#00E5FF'
                  : isHorrorParty
                    ? '#aa0202'
                    : isKorea
                      ? skin.colors.resultButtonText
                      : ['anime', 'hk', 'thriller'].includes(selGrade)
                        ? skin.colors.rankingButtonText
                        : '#222',

                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}>
              랭킹 보기
            </button>
          </div>

          {isLevelCompleted && (
            <div style={{
              fontSize: '0.8rem',
              color: isPeriodSkin ? skin.colors.resultName : '#888',
              textShadow: isPeriodSkin ? skin.colors.resultNameShadow : 'none',
              marginTop: 6
            }}>
              {currentGrade === '2020s' && '2020년대 레벨을 완료하였습니다'}
              {currentGrade === '2010s' && '2010년대 레벨을 완료하였습니다'}
              {currentGrade === '2000s' && '2000년대 레벨을 완료하였습니다'}
              {currentGrade === '1990s' && '1990년대 레벨을 완료하였습니다'}
              {currentGrade === 'old' && '오래전 영화 레벨을 완료하였습니다'}
            </div>
          )}
        </div>

        {results.some(r => r.correct !== true && r.id != null) && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 20px 4px', flexShrink: 0, visibility: hasFail && (skipResultAnimation || showResultButtons) ? 'visible' : 'hidden' }}>
            <button
              type="button"
              aria-label={instantAnswerActive ? '오답 바로 보기' : '정답 보기 안내'}
              onClick={async () => {
                playSound('click')
                if (!instantAnswerActive) { setShowAnswerInfo(true); return }
                try { await handleShowAnswers() }
                catch (e) { showAppToast?.('정답을 공개하지 못했습니다') }
              }}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '7px 12px', borderRadius: 20, border: '1.5px solid #E8B95D',
                background: '#30251B', color: '#FFF8E9', fontSize: '0.8rem', fontWeight: 800,
                lineHeight: 'normal',
                cursor: 'pointer',
                boxShadow: '0 3px 6px rgba(0,0,0,.3)',
                whiteSpace: 'nowrap'
                }}>
              {instantAnswerActive
                ? `오답 바로 보기 ${instantAnswerLabel}`
                : '정답 보기'}
              {!instantAnswerActive && <span aria-hidden="true" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: '1em', height: '1em', boxSizing: 'border-box',
                border: '1px solid currentColor', borderRadius: '50%', flexShrink: 0,
                marginLeft: -2, lineHeight: 1
              }}><span style={{ fontSize: '0.65em', lineHeight: 1 }}>i</span></span>}
            </button>
          </div>
        )}

        {showAnswerInfo && <div role="dialog" aria-modal="true" aria-label="정답 보기 안내" style={{
          position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
          <div style={{ width: '100%', maxWidth: 300, boxSizing: 'border-box', padding: 20,
            borderRadius: 12, background: '#30251B', color: '#FFF8E9', border: '1px solid #E8B95D', textAlign: 'center' }}>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.7, wordBreak: 'keep-all' }}>
              트로피 획득 후 '오답 바로 보기'를 이용하세요.
            </div>
            <button type="button" onClick={() => { playSound('click'); setShowAnswerInfo(false) }}
              style={{ marginTop: 18, width: '100%', minHeight: 44, borderRadius: 7,
                border: '1px solid #E8B95D', background: '#E8B95D', color: '#30251B', fontWeight: 800 }}>확인</button>
          </div>
        </div>}

        {/* 리스트 영역  */}
        <div style={{

          position: 'relative',

          flex: '0 1 auto',

          minHeight: 0,

          display: 'flex',

          flexDirection: 'column'

        }}>
          

          {/* 점수_랭킹 리스트 */}
          <div style={{

            padding: '2px 20px 0',

            height: 'auto',

            overflowY: resultView === 'score' ? 'auto' : 'hidden',

            overflowX: 'hidden',

            scrollbarWidth: 'none',

            WebkitOverflowScrolling: 'touch',

            overscrollBehavior: 'contain'

          }}>

              <div style={{

  display: 'flex',

  flexWrap: 'wrap',

  justifyContent: 'center',

  gap: 10,

  padding: '4px 0 10px'

}}>
                {Array.from({ length: 5 }).map((_, i) => {

                  const r = results[i]

                  if (!r) {

                    return (

                      <div

                        key={i}

                        style={{

                          width: 'calc((100% - 20px) / 3)',

                          flexShrink: 0,

                          minWidth: 0,

                          aspectRatio: '2 / 3',

                          boxSizing: 'border-box',

                          visibility: 'hidden'

                        }}

                      />

                    )

                  }
                  const isCorrect = r.correct === true
                  const isRevealed = isCorrect || showAnswers.includes(r.id)
                  const isMissionPoster = isCorrect && r.missionPoster === true && !!r.poster_path
                  const showMissionBorder = isMissionPoster &&
                    (skipResultAnimation || missionRevealDone[i] || revealFinished)
                  const hasMovieInfo =
                    r.tmdb_id ||
                    r.poster_path ||
                    r.overview

                  return (
                    <div
                      key={i}
                      onAnimationStart={e => {
                        if (skipResultAnimation || !revealStarted) return
                        if (e.target !== e.currentTarget) return
                        if (!e.animationName.startsWith('posterSlam')) return
                        if (resultCardSoundsPlayed.current.has(i)) return

                        resultCardSoundsPlayed.current.add(i)
                        playSound('resultCard', 0.65)
                      }}
                      onAnimationEnd={e => {
                        if (isMissionPoster && e.target === e.currentTarget &&
                            e.animationName.startsWith('posterImpact')) {
                          setMissionRevealDone(prev => prev[i] ? prev : { ...prev, [i]: true })
                        }
                      }}
                      onClick={() => {
                        if (!isRevealed || !hasMovieInfo) return

                        playSound('click')

                        setWatchProviders(r.roundWatchProviders || [])
                        setMovieCard({ ...r, cardPreviewSize: 'w185' })
                        setMovieCardFlipped(false)
                        setShowMovieCard(true)
                      }}
                      style={{
                        position: 'relative',
                        width: 'calc((100% - 20px) / 3)',
                        flexShrink: 0,
                        minWidth: 0,
                        aspectRatio: '2 / 3',

                        // 모든 카드가 동일한 기준 시각부터 Q1~Q5 순서로 등장
                        visibility: skipResultAnimation || revealStarted ? 'visible' : 'hidden',
                        opacity: skipResultAnimation ? 1 : 0,
                        animation: skipResultAnimation || !revealStarted
                          ? 'none'
                          : 'posterSlam 0.22s ease-out both, posterImpact 1.8s ease-in-out forwards',
                        animationDelay: skipResultAnimation || !revealStarted
                          ? '0s'
                          : `${(posterStart + i * posterInterval) / 1000}s, ${(posterStart + 220 + i * posterInterval) / 1000}s`,
                        pointerEvents: skipResultAnimation || revealFinished ? 'auto' : 'none',

                        transformOrigin: 'center center',

                        boxSizing: 'border-box',
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: skin.colors.resultCardBorder,
                        background: isRevealed
                          ? skin.colors.resultCardBg
                          : '#202020',
                        boxShadow: skin.colors.resultCardGlow,
                        cursor: isRevealed && hasMovieInfo
                          ? 'pointer'
                          : 'default'
                      }}
                    >

                      {/* 영화 포스터 */}
                      {isRevealed && r.poster_path && (
                        <PosterImage
                        onLoad={async (e) => {

                          const img = e.currentTarget

                          try {

                            await img.decode()

                          } catch {}

                          setLoadedPosters(prev => ({

                            ...prev,

                            [r.poster_path]: true

                          }))

                        }}

                        onError={(e) => {
                          e.currentTarget.style.display = 'none'

                          setLoadedPosters(prev => ({

                            ...prev,

                            [r.poster_path]: true

                          }))

                        }}
                          movie={r} size="w185"
                          alt={r.title || ''}
                          loading="eager"
                          decoding="sync"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      )}

                      {/* 하단 그라데이션 */}
                      {isRevealed && (
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to bottom, transparent 45%, rgba(0,0,0,.95) 100%)',
                          pointerEvents: 'none'
                        }} />
                      )}

                      {/* Mission poster: one perimeter sweep, then a quiet gold outline. */}
                      {showMissionBorder && (
                        <div aria-hidden="true" className="mission-poster-outline" style={{
                          position: 'absolute', inset: 0, borderRadius: 9,
                          boxShadow: 'inset 0 0 0 1.5px rgba(255,209,112,.9)',
                          pointerEvents: 'none', zIndex: 1
                        }}>
                          {!skipResultAnimation && (
                            <svg viewBox="0 0 100 150" preserveAspectRatio="none"
                              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                              <rect className="mission-poster-sweep" x="2" y="2" width="96" height="146"
                                rx="7" fill="none" stroke="#FFF1B5" strokeWidth="2.5"
                                vectorEffect="non-scaling-stroke" pathLength="100"
                                strokeDasharray="18 82" strokeLinecap="round" />
                            </svg>
                          )}
                        </div>
                      )}

                      {/* 문제 번호 */}
                      <div style={{
                        position: 'absolute',
                        top: 6,
                        left: 6,
                        padding: '4px 7px',
                        borderRadius: 6,
                        background: 'rgba(0,0,0,.75)',
                        color: '#fff',
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        zIndex: 2
                      }}>
                        Q{i + 1}
                      </div>

                      {/* 콤보 도장 */}
                      {r.combo && (

                      <img

                        src={

                          r.combo === 'good' ? '/combo/great.webp' :

                          r.combo === 'wow' ? '/combo/unstoppable.webp' :

                          '/combo/absolute.webp'

                        }

                        alt={r.combo}

                        style={{

                          position: 'absolute',

                          top: 8,

                          right: 5,

                          width: '45%',

                          height: 'auto',

                          transform: 'rotate(-10deg)',

                          filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.8))',

                          zIndex: 3,

                          pointerEvents: 'none'

                        }}

                      />

                    )}

                      {/* 오답 - FAIL 이미지 */}
                      {!isRevealed && (
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>

                          <img
                            src="/skins/default/fail.webp"
                            alt="FAIL"
                            style={{ width: '72%', height: 'auto', maxHeight: '45%', objectFit: 'contain', pointerEvents: 'none' }}
                          />


                        </div>
                      )}

                      {/* 영화 제목 및 점수 */}
                      <div style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        padding: '8px 6px',
                        textAlign: 'center',
                        zIndex: 2
                      }}>

                        <div style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: '#fff',
                          lineHeight: 1.3,
                          wordBreak: 'keep-all',
                          textShadow: '0 1px 3px rgba(0,0,0,.9)'
                        }}>
                          {isRevealed ? r.title : ''}
                        </div>

                        <div

                          ref={el => {

                            posterScoreRefs.current[i] = el

                          }}

                          style={{
                          marginTop: 4,
                          fontSize: '0.9rem',
                          fontWeight: 900,
                          color: isCorrect ? '#FFD58A' : '#999',
                          textShadow: '0 1px 3px rgba(0,0,0,.9)'
                        }}>
                          {isCorrect ? `+${r.score}` : ''}
                        </div>

                      </div>

                    </div>
                  )
                })}
              </div>

          </div>
        </div>

        {/* 하단 영역 */}
        {(skipResultAnimation || showResultButtons) && (
          <div style={{
            flexShrink: 0,
            padding: '12px 20px calc(10px + env(safe-area-inset-bottom))',
            marginTop: resultView === 'score' ? 8 : 0,
            display: 'flex',
            gap: 10,
            background: 'transparent',

          }}>

            {/* 🔥 조건 버튼 */}
            {!isLevelCompleted && (
              <button

                style={{
                  flex: 1,
                  height: 54,
                  borderRadius: 14,
                  background: !isDefaultSkin
                    ? `url(${skin.buttons.common}) center / 100% 100% no-repeat`
                      : '#e3d5bc',

                  color: (isSciFi || isKorea || selGrade === 'anime' || selGrade === 'thriller' || selGrade === 'hk')
                    ? skin.colors.resultButtonText
                    : isHorrorParty
                      ? '#7a0d0d'
                      : '#2b2218',
                  textShadow: selGrade === 'thriller'
                    ? skin.colors.buttonShadow
                    : 'none',
                  fontSize: '0.8rem',

                  fontWeight: isDefaultSkin ? 800 : 700,

                  border: 'none',

                  boxShadow: isDefaultSkin

                    ? `

                      inset 0 3px 5px rgba(255,255,255,0.4),

                      inset 0 -5px 10px rgba(0,0,0,0.2),

                      0 4px 8px rgba(0,0,0,0.3)

                    `

                    : 'none',

                  cursor: 'pointer',
                  ...romanceButtonStyle
                }}
                onClick={() => {
                  playSound('click')
                  loadMovies()
                }}
              >
                계속하기
              </button>
            )}

            {/* 🔥 공통 버튼 (홈은 무조건 하나만) */}
            <button

              style={{
                flex: 1,
                height: 54,
                borderRadius: isDefaultSkin ? 14 : 12,
                background: !isDefaultSkin
                    ? `url(${skin.buttons.common}) center / 100% 100% no-repeat`
                    : '#fff',

                color: (isSciFi || isKorea || selGrade === 'anime' || selGrade === 'thriller' || selGrade === 'hk')
                  ? skin.colors.resultButtonText
                  : isHorrorParty
                    ? '#7a0d0d'
                    : '#6d5842',
                textShadow: selGrade === 'thriller'
                  ? skin.colors.buttonShadow
                  : 'none',
                fontSize: '0.8rem',
                fontWeight: isDefaultSkin ? 800 : 700,

                boxShadow: isDefaultSkin

                  ? `

                    inset 0 3px 5px rgba(255,255,255,0.8),

                    inset 0 -5px 10px rgba(0,0,0,0.12),

                    0 4px 8px rgba(0,0,0,0.25)

                  `

                  : 'none',

                cursor: 'pointer',
                border: (isSciFi || isKorea || selGrade === 'anime' || selGrade === 'thriller' || selGrade === 'hk')
                  ? 'none'
                  : '1.5px solid #e8e4dd',
                ...romanceButtonStyle
              }}
              onClick={() => {
                playSound('click')
                setScreen('grade')
              }}
            >
              홈으로
            </button>
          </div>
        )}

        {/* Perfect round celebration */}
        {perfectReward && revealFinished && !skipResultAnimation && (
          <div className="perfect-celebration"
               role="status"
               aria-label={perfectReward.lifeAdded
                 ? 'PERFECT! 목숨 +1'
                 : 'PERFECT!'}>
            <div className="perfect-flash" aria-hidden="true" />
            <div className="perfect-impact">
              <div className="perfect-title">PERFECT!</div>
              {perfectReward.lifeAdded && (
                <div className="perfect-life">
                  <span aria-hidden="true">♥</span>
                  <span>+1</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 점수 이동 애니메이션 레이어 */}

        <div

          ref={flightLayerRef}

          style={{

            position: 'fixed',

            inset: 0,

            pointerEvents: 'none',

            zIndex: 9999

          }}

        />
      <style jsx>{`
                        @keyframes fadeUp {
                          from {
                            transform: translateY(10px);
                            opacity: 0;
                          }
                          to {
                            transform: translateY(0);
                            opacity: 1;
                          }
                        }

                        @keyframes posterSlam {

  0% {

    opacity: 0;

    transform: scale(2.2);

  }

  10% {

    opacity: 1;

    transform: scale(1.9);

  }

  45% {

    opacity: 1;

    transform: scale(0.94);

  }

  65% {

    transform: scale(1.035);

  }

  100% {

    opacity: 1;

    transform: scale(1);

  }

}

 .mission-poster-sweep {
   animation: missionPosterSweep 1s linear both;
   filter: drop-shadow(0 0 2px #FFD36B);
 }
 @keyframes missionPosterSweep {
   0% { stroke-dashoffset: 0; opacity: 0; }
   12% { opacity: 1; }
   82% { opacity: 1; }
   100% { stroke-dashoffset: -100; opacity: 0; }
 }
 @media (prefers-reduced-motion: reduce) {
   .mission-poster-sweep { animation: none; opacity: 0; }
 }

@keyframes posterImpact {

  0% {

    transform: perspective(600px) rotateY(0deg);

  }

  18% {

    transform: perspective(600px) rotateY(-22deg);

  }

  40% {

    transform: perspective(600px) rotateY(17deg);

  }

  62% {

    transform: perspective(600px) rotateY(-10deg);

  }

  82% {

    transform: perspective(600px) rotateY(5deg);

  }

  100% {

    transform: perspective(600px) rotateY(0deg);

  }

}
                      `}</style>
      </div>
    </AppLayout>
  )
}