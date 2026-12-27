'use client'
import {posterSrc} from '../library/posters'
import PosterImage from './PosterImage'
import TrophyLifeEffect from './TrophyLifeEffect'
import { useEffect, useRef, useState } from 'react'
import { playSound } from '../library/audioManager'

export function trophyCount(rows) {
  return rows.reduce((n,m) => n + (m.completed ? Number(m.trophy_reward || 0) : 0), 0)
}

const number = n => n.toLocaleString('ko-KR')
function Placeholder() {
  return <svg aria-hidden="true" width="25" height="25" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 13h22v14H5zM5 13 3 7l22-5 2 6zM9 6l5 5M17 4l5 5M5 18h22" /></svg>
}
export default function TrophyScreen({ onClose, rows = [], alertMissionIds = [], totalTrophies, status, onRetry, wallet, walletStatus, onRedeem, redeeming, newTrophyCount = 0, onAcquisitionComplete,
  newFakeTrophyCount = 0, onFakeAcquisitionComplete, instantAnswerActive, instantAnswerLabel, selChar, CharAvatar,
  supabase, authUser, showMovieCard, setMovieCard, setMovieCardFlipped,
  setShowMovieCard, fetchWatchProviders, setWatchProviders, trailerKey }) {
  const [activeTab, setActiveTab] = useState('missions')
  const listRef = useRef(null)
  const missionAutoScrolled = useRef(false)
  const [confirmExchange, setConfirmExchange] = useState(null)
  const confirmLock = useRef(false)
  const [spendAnimation, setSpendAnimation] = useState(null)
  const [spendFrame, setSpendFrame] = useState(0)
  const [lifeRechargeAmount, setLifeRechargeAmount] = useState(0)
  const [lifeRechargeResult, setLifeRechargeResult] = useState(null)
  const walletIconRef = useRef(null)
  const fakeWalletIconRef = useRef(null)
  const spendTimers = useRef([])
  const [acquisition, setAcquisition] = useState(null)
  const [acquisitionFrame, setAcquisitionFrame] = useState(0)
  const acquisitionTimers = useRef([])
  const acquisitionLock = useRef(false)
  const fakeAcquisitionCompleteRef = useRef(onFakeAcquisitionComplete)
  fakeAcquisitionCompleteRef.current = onFakeAcquisitionComplete

  const [fakeAcquisitionFrame, setFakeAcquisitionFrame] = useState(0)
  const acquisitionCompleteRef = useRef(onAcquisitionComplete)
  acquisitionCompleteRef.current = onAcquisitionComplete

  useEffect(() => {
    return () => {
      acquisitionTimers.current.forEach(clearTimeout)
      acquisitionLock.current = false
    }
  }, [])

  useEffect(() => {
    return () => spendTimers.current.forEach(clearTimeout)
  }, [])

  async function executeExchange() {
    if (!confirmExchange || redeeming || confirmLock.current ||
        acquisitionLock.current || newTrophyCount > 0 ||
        newFakeTrophyCount > 0) return
    confirmLock.current = true

    const item = confirmExchange
    const beforeLives = Number(wallet?.lives ?? 0)
    const isFake = item.currency === 'fake'
    const step = 450 / item.cost
    const beforeAvailable = Number(
      isFake ? wallet?.available_fake_trophies ?? 0
             : wallet?.available_trophies ?? 0
    )
    const beforeSpent = Number(wallet?.spent_trophies ?? 0)
    const rect = (isFake ? fakeWalletIconRef : walletIconRef)
      .current?.getBoundingClientRect()

    setSpendFrame(0)
    setSpendAnimation({
      phase: 'pending',
      currency: item.currency,
      step,
      cost: item.cost,
      beforeAvailable,
      beforeSpent,
      x: rect ? rect.left + rect.width / 2 : window.innerWidth * 0.8,
      y: rect ? rect.top + rect.height / 2 : 100
    })

    let animated = false

    try {
      const result = await onRedeem?.(item.id, item.currency)
      if (!result?.success) return

      const rechargeAmount =
        item.id !== 'instant_answer' &&
        result?.success &&
        Number.isFinite(result.lives)
          ? Math.max(0, result.lives - beforeLives)
          : 0

      setConfirmExchange(null)
      setSpendAnimation(prev => prev ? {
        ...prev,
        phase: 'playing'
      } : null)

      animated = true

      const spendDuration = 700
      const rechargeDuration = rechargeAmount > 0 ? 3500 : 0

      // 트로피 사용 효과: 한 개씩 순차적으로 표시
      for (let i = 1; i <= item.cost; i++) {
        spendTimers.current.push(setTimeout(() => {
          setSpendFrame(i)
        }, Math.round(i * step)))
      }

      // 생명 충전 효과: 트로피 효과와 동시에 시작
      if (rechargeAmount > 0) {
        playSound('revival')
        setLifeRechargeResult({
          lives: result.lives,
          maxLives: result.maxLives
        })
        setLifeRechargeAmount(rechargeAmount)

        spendTimers.current.push(setTimeout(() => {
          setLifeRechargeAmount(0)
          setLifeRechargeResult(null)
        }, rechargeDuration))
      }

      spendTimers.current.push(setTimeout(() => {
        setSpendAnimation(null)
        setSpendFrame(0)
      }, spendDuration))

      spendTimers.current.push(setTimeout(() => {
        confirmLock.current = false
        spendTimers.current = []
      }, Math.max(spendDuration, rechargeDuration)))

    } finally {
      if (!animated) {
        setSpendAnimation(null)
        setSpendFrame(0)
        setConfirmExchange(null)
        confirmLock.current = false
      }
    }
  }

  function changeTab(tab) {
    if (activeTab === tab || confirmLock.current || acquisitionLock.current) return
    playSound('click')
    setActiveTab(tab)
    if (listRef.current) listRef.current.scrollTop = 0
  }

  const closeRef = useRef(null)
  const requestRef = useRef(null)
  const [opening, setOpening] = useState(null)
  const [cardError, setCardError] = useState(false)
  useEffect(() => { closeRef.current?.focus(); return () => { requestRef.current?.abort(); requestRef.current = null } }, [])
  useEffect(() => {
    const key = e => { if (e.key !== 'Escape' || redeeming || confirmLock.current || acquisitionLock.current) return
      if (confirmExchange) {
        setConfirmExchange(null)
        return
      }
      if (!showMovieCard && !trailerKey) onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose, showMovieCard, trailerKey, confirmExchange, redeeming])

  useEffect(() => {
    if (!showMovieCard && opening === null && requestRef.current) {
      requestRef.current.abort()
      requestRef.current = null
    }
  }, [showMovieCard, opening])

  const movieCache = useRef(new Map())
  useEffect(() => {
    if (status !== 'ready' || !authUser?.id) return
    const controller = new AbortController()
    const ids = [...new Set(rows.flatMap(m => m.slots.filter(s => s.owned).map(s => s.movie_id)))]
    const seen = new Set()
    const cache = new Map()
    movieCache.current = cache
    const warm = async urls => {
      let cursor = 0
      const queue = urls.filter(url => url && !seen.has(url) && seen.add(url))
      await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
        while (!controller.signal.aborted && cursor < queue.length) {
          const url = queue[cursor++]
          await new Promise(resolve => {
            const img = new Image()
            const done = () => {
              clearTimeout(timer)
              controller.signal.removeEventListener('abort', done)
              img.onload = img.onerror = null
              resolve()
            }
            const timer = setTimeout(done, 8000)
            controller.signal.addEventListener('abort', done, { once: true })
            img.onload = img.onerror = done
            img.src = url
          })
        }
      }))
    }
    const timer = setTimeout(async () => {
      try {
        const movies = []
        for (let i = 0; i < ids.length && !controller.signal.aborted; i += 50) {
          const { data, error } = await supabase.from('collections')
            .select('movie_id,movie_data').eq('user_id', String(authUser.id))
            .in('movie_id', ids.slice(i, i + 50)).abortSignal(controller.signal)
          if (error || controller.signal.aborted) break
          for (const row of data || []) {
            if (!row.movie_data) continue
            cache.set(String(row.movie_id), row.movie_data)
            movies.push(row.movie_data)
          }
        }
        await warm(movies.map(m => posterSrc(m)))
        await warm(movies.map(m => m.backdrop_path ? `https://image.tmdb.org/t/p/w780${m.backdrop_path}` : null))
      } catch { /* Optional preload; click still uses normal lookup. */ }
    }, 150)
    return () => { clearTimeout(timer); controller.abort(); movieCache.current = new Map() }
  }, [rows, status, authUser?.id, supabase])

  async function openPoster(slot) {
    if (!slot?.owned || !authUser?.id || requestRef.current) return
    playSound('click')
    const controller = new AbortController()
    requestRef.current = controller
    setOpening(slot.movie_id)
    setCardError(false)
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      let movie = movieCache.current.get(String(slot.movie_id))
      if (!movie) {
        const { data, error } = await supabase.from('collections')
          .select('movie_data').eq('user_id', String(authUser.id))
          .eq('movie_id', slot.movie_id).limit(1).maybeSingle().abortSignal(controller.signal)
        if (error || !data?.movie_data) throw error || new Error('Missing movie data')
        movie = data.movie_data
      }
      if (controller.signal.aborted) throw new Error('Card timeout')
      clearTimeout(timer)
      setWatchProviders([])
      setMovieCard({...movie, custom_poster_path: slot.custom_poster_path || null})
      setMovieCardFlipped(false)
      setShowMovieCard(true)
      setOpening(null)
      const providers = await fetchWatchProviders(slot.movie_id)
      if (!controller.signal.aborted) setWatchProviders(providers)
    } catch (error) {
      if (requestRef.current === controller) setCardError(true)
    } finally {
      clearTimeout(timer)
      if (requestRef.current === controller) {
        requestRef.current = null
        setOpening(null)
      }
    }
  }
  // In-progress → not started → completed.
  const missionGroup = m => {
    if (m.completed === true) return 2
    return Number(m.current_count || 0) > 0 || Number(m.progress_percent || 0) > 0 ? 0 : 1
  }
  const missionProgress = m => {
    const target = Number(m.required_count || 0)
    return target > 0 ? Number(m.current_count || 0) / target : Number(m.progress_percent || 0) / 100
  }
  const missions = rows
    .map((m, index) => ({...m, registrationIndex: index, posters: m.slots.map(s => s.owned ? (s.poster_path || '/no_poster.webp') : null)}))
    .sort((a, b) => {
      const group = missionGroup(a) - missionGroup(b)
      if (group !== 0) return group
      if (missionGroup(a) === 0) {
        const progress = missionProgress(b) - missionProgress(a)
        if (progress !== 0) return progress
      }
      if (a.sort_order != null && b.sort_order != null) {
        const order = Number(a.sort_order) - Number(b.sort_order)
        if (order !== 0) return order
      }
      return a.registrationIndex - b.registrationIndex
    })
  const hasMissionData = totalTrophies != null

  const firstNewCompletedMissionId = missions.find(m =>
    m.completed === true &&
    alertMissionIds.includes(String(m.id))
  )?.id

  useEffect(() => {
    if (missionAutoScrolled.current ||
        activeTab !== 'missions' ||
        status !== 'ready' ||
        !hasMissionData ||
        firstNewCompletedMissionId == null) return

    const frame = requestAnimationFrame(() => {
      const list = listRef.current
      if (!list) return

      const target = Array.from(
        list.querySelectorAll('[data-mission-id]')
      ).find(el =>
        el.dataset.missionId === String(firstNewCompletedMissionId)
      )

      if (!target) return

      missionAutoScrolled.current = true

      list.scrollTo({
        top: Math.max(0,
          list.scrollTop +
          target.getBoundingClientRect().top -
          list.getBoundingClientRect().top - 8
        ),
        behavior: 'smooth'
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [activeTab, status, hasMissionData, firstNewCompletedMissionId])
  const earned = Number(totalTrophies ?? trophyCount(rows))
  const spent = Number(wallet?.spent_trophies ?? 0)
  const available = Number(wallet?.available_trophies ?? 0)
  const fakeAvailable = Number(wallet?.available_fake_trophies ?? 0)
  const fakeWalletReady = wallet?.available_fake_trophies != null &&
    Number.isFinite(fakeAvailable) && fakeAvailable >= 0
  const walletReady = walletStatus === 'ready' && !!wallet
  const acquisitionPending = !acquisition &&
    (newTrophyCount > 0 || newFakeTrophyCount > 0)

  const displayEarned = acquisition
    ? acquisition.beforeEarned + acquisitionFrame
    : Math.max(0, earned - newTrophyCount)

  useEffect(() => {
    if (acquisitionLock.current || confirmLock.current ||
        redeeming || !walletReady || status !== 'ready') return

    const count = Number(newTrophyCount)
    const fakeCount = Number(newFakeTrophyCount)

    if (!Number.isInteger(count) || count < 0 ||
        !Number.isInteger(fakeCount) || fakeCount < 0 ||
        (count === 0 && fakeCount === 0)) return

    if (fakeCount > 0 &&
        (!fakeWalletReady ||
         !Number.isFinite(Number(wallet?.earned_fake_trophies)))) return

    // 미션 정보와 지갑 정보가 일치할 때만 실행
    if (Number(wallet?.earned_trophies) !== earned) return

    acquisitionLock.current = true
    setAcquisitionFrame(0)
    setFakeAcquisitionFrame(0)

    setAcquisition({
      count,
      targetEarned: earned,
      beforeEarned: Math.max(0, earned - count),
      beforeAvailable: available - count,
      fakeCount,
      beforeFakeAvailable: fakeAvailable - fakeCount
    })

    const acquisitionDuration = 700
    const countDuration = 450
    const steps = Math.min(Math.max(count, fakeCount), 15)

    for (let i = 1; i <= steps; i++) {
      acquisitionTimers.current.push(setTimeout(() => {
        setAcquisitionFrame(Math.floor(count * i / steps))
        setFakeAcquisitionFrame(Math.floor(fakeCount * i / steps))
      }, Math.round(countDuration * i / steps)))
    }

    acquisitionTimers.current.push(setTimeout(() => {
      if (count > 0) {
        acquisitionCompleteRef.current?.(earned)
      }

      if (fakeCount > 0) {
        fakeAcquisitionCompleteRef.current?.(
          Number(wallet.earned_fake_trophies)
        )
      }

      setAcquisition(null)
      setAcquisitionFrame(0)
      setFakeAcquisitionFrame(0)
      acquisitionLock.current = false
      acquisitionTimers.current = []
    }, acquisitionDuration))

  }, [newTrophyCount, newFakeTrophyCount,
      earned, available, fakeAvailable,
      walletReady, fakeWalletReady,
      wallet?.earned_trophies, wallet?.earned_fake_trophies,
      status, redeeming, spendAnimation, lifeRechargeAmount])

  const displayAvailable = spendAnimation?.currency === 'real'
    ? Math.max(0, spendAnimation.beforeAvailable - spendFrame)
    : acquisition
      ? Math.max(0, acquisition.beforeAvailable + acquisitionFrame)
      : acquisitionPending
        ? Math.max(0, available - newTrophyCount)
        : available
  const displaySpent = spendAnimation?.currency === 'real'
    ? spendAnimation.beforeSpent + spendFrame
    : spent

  const displayFakeAvailable = spendAnimation?.currency === 'fake'
    ? Math.max(0, spendAnimation.beforeAvailable - spendFrame)
    : acquisition
      ? Math.max(0, acquisition.beforeFakeAvailable + fakeAcquisitionFrame)
      : Math.max(0, fakeAvailable - newFakeTrophyCount)

  const exchanges = [
    {
      id: 'instant_answer',
      cost: 1,
      fakeCost: 4,
      title: '오답 바로 보기',
      description: '1시간 동안 오답 즉시 확인'
    },
    {
      id: 'refill_lives',
      cost: 2,
      fakeCost: 10,
      title: '생명 충전',
      description: '현재 최대 생명까지 충전'
    },
    {
      id: 'expand_lives',
      cost: 5,
      fakeCost: 16,
      title: '최대 생명 확장',
      description: '최대 생명 +5 및 충전 (최대 생명은 20개까지입니다)'
    }
  ]

  const collected = missions.reduce((n,m)=>n+m.slots.filter(s=>s.owned).length,0)
  const total = missions.reduce((n,m)=>n+m.slots.length,0)
  return <div className="trophy-overlay" role="dialog" aria-modal="true" aria-label="트로피">
    <style>{`
      .trophy-overlay{position:fixed;inset:0;z-index:100;display:flex;justify-content:center;background:#151a24;color:#f1f2f5}
      .trophy-panel{width:100%;max-width:480px;height:100dvh;display:flex;flex-direction:column;box-sizing:border-box;background:linear-gradient(145deg,#1b202c,#111722);overflow:hidden}
      .trophy-top{padding: max(10px,env(safe-area-inset-top)) 16px 12px;flex-shrink:0;border-bottom:1px solid #ffffff26}
      .trophy-close{display:flex;justify-content:flex-end}
      .trophy-close button{display:flex;align-items:center;justify-content:center;padding:0;width:32px;height:32px;border-radius:50%;border:1px solid #aeb4c0;background:transparent;color:#e5e7ed;font-size:23px;line-height:1;cursor:pointer}
      .trophy-stats{display:grid;grid-template-columns:1fr 1fr;margin:12px 0 5px}
      .trophy-stat{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;font-weight:600}
      .trophy-stat+ .trophy-stat{border-left:1px solid #ffffff26}
      .trophy-stat img{width:32px;height:32px;object-fit:contain}
      .trophy-value{font-size:19px;font-weight:700;margin-top:3px}.trophy-value span{font-size:14px;color:#aeb5c3;font-weight:400}
      .trophy-wallet{display:grid;grid-template-columns:repeat(3,1fr);margin:10px 0 14px}
      .trophy-wallet-item{text-align:center;font-size:11px;color:#aeb5c3}
      .trophy-wallet-item+.trophy-wallet-item{border-left:1px solid #ffffff26}
      .trophy-wallet-number{display:flex;align-items:center;justify-content:center;gap:3px;margin-top:5px;font-size:22px;font-weight:700;color:#f1f2f5}
      .trophy-wallet-number img{width:24px;height:28px;object-fit:contain}
      .trophy-wallet-item.available .trophy-wallet-number{color:#f4d18a;font-size:27px}
      .trophy-collection-summary{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;color:#b7bdc9}
      .trophy-collection-summary img{width:22px;height:22px;object-fit:contain}
      .trophy-exchanges{padding:16px 0;border-bottom:1px solid #ffffff26}
      .trophy-exchange-heading{font-size:14px;font-weight:700;color:#f4d18a;margin-bottom:10px}
      .trophy-exchange-row{display:flex;align-items:center;gap:10px;padding:12px 10px;margin-bottom:6px;border:1px solid #ffffff20;border-radius:8px;background:#ffffff06}
      .trophy-exchange-copy{flex:1;min-width:0}
      .trophy-exchange-title{font-size:13px;font-weight:700}
      .trophy-exchange-desc{font-size:10px;color:#b7bdc9;margin-top:4px;word-break:keep-all}
      .trophy-exchange-button{display:flex;align-items:center;justify-content:center;gap:3px;min-width:68px;min-height:40px;padding:5px 8px;border:1px solid #b89550;border-radius:6px;background:#a7792026;color:#f4d18a;font-size:13px;font-weight:700}
      .trophy-exchange-button img{width:20px;height:25px;object-fit:contain}
      .trophy-exchange-button:disabled{opacity:.4}
      .trophy-exchange-status{font-size:10px;color:#69e89b;margin-top:5px}
      .trophy-preview{font-size:10px;color:#aeb5c3;text-align:center;margin-top:9px}
      .trophy-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 12px env(safe-area-inset-bottom)}
      .trophy-row{display:flex;flex-direction:column;gap:10px;align-items:stretch;padding:16px 3px;border-bottom:1px solid #ffffff20}
      .trophy-row.complete{background:#ffffff05}
      .trophy-mission-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
      .trophy-mission-copy{min-width:0;flex:1}
      .trophy-mission-status{flex:none;display:flex;flex-direction:column;align-items:flex-end}
      .trophy-title{font-size:13px;font-weight:700;line-height:1.35;word-break:keep-all}
      .trophy-new-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#FF3B30;margin-left:6px;vertical-align:middle;box-shadow:0 0 4px rgba(255,59,48,.5)}
      .trophy-description{font-size:10px;color:#b7bdc9;line-height:1.45;margin-top:5px;word-break:keep-all;white-space:pre-line}
      .trophy-progress{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:10px;color:#c3c8d4;white-space:nowrap}
      .trophy-track{width:45px;height:4px;background:#ffffff1c;border-radius:4px;overflow:hidden}.trophy-fill{height:100%;background:#a69bd4;border-radius:4px}
      .trophy-row.complete .trophy-fill{background:#69E89B}
      .trophy-done{font-size:10px;color:#69E89B;margin-top:5px;font-weight:600}
      .trophy-posters{display:flex;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 0;min-width:0}.trophy-posters::-webkit-scrollbar{display:none}
      .trophy-slot{width:clamp(72px,24vw,108px);aspect-ratio:2/3;flex:none;position:relative;background:#2b323e;border-radius:3px;overflow:hidden;display:grid;place-items:center;color:#626c7b}
      button.trophy-slot{padding:0;border:0;cursor:pointer}button.trophy-slot:disabled{cursor:wait}button.trophy-slot:focus-visible{outline:2px solid #a69bd4;outline-offset:-2px}
      .trophy-slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#171c25}

      .trophy-top{
        padding:max(4px,env(safe-area-inset-top)) 12px 0;
        border-bottom:0;
      }
      .trophy-close button{
        width:28px;
        height:28px;
      }
      .trophy-wallet{
        margin:2px 0 12px;
      }
      .trophy-wallet-number{
        height:28px;
        margin-top:3px;
        font-size:21px;
      }
      .trophy-wallet-item.available .trophy-wallet-number{
        font-size:25px;
      }
      .trophy-wallet-number img{
        width:20px;
        height:25px;
      }
      .trophy-tabs{
        display:grid;
        grid-template-columns:1fr 1fr;
        border-bottom:1px solid #ffffff26;
      }
      .trophy-tabs button{
        background:transparent;
        border:0;
        border-bottom:2px solid transparent;
        color:#929baa;
        font-size:14px;
        font-weight:700;
        min-height:42px;
        cursor:pointer;
      }
      .trophy-tabs button.active{
        color:#f4d18a;
        border-bottom-color:#d4ae65;
      }
      .trophy-mission-summary{
        display:flex;
        justify-content:space-between;
        align-items:center;
        padding:10px 3px;
        font-size:11px;
        color:#aeb5c3;
        border-bottom:1px solid #ffffff20;
      }
      .trophy-mission-summary strong{
        color:#e5e7ed;
        font-size:12px;
      }
      .trophy-exchanges{
        padding:12px 0;
        border-bottom:0;
      }

      .trophy-confirm-overlay{
        position:absolute;inset:0;z-index:20;
        display:flex;align-items:center;justify-content:center;
        padding:24px;background:#000b;
      }
      .trophy-confirm-card{
        width:100%;max-width:300px;box-sizing:border-box;
        padding:24px 18px 18px;text-align:center;
        background:#222936;border:1px solid #b89550;
        border-radius:12px;box-shadow:0 12px 36px #0008;
      }
      .trophy-confirm-cost{
        display:flex;justify-content:center;align-items:center;
        gap:4px;font-size:27px;font-weight:700;color:#f4d18a;
        margin-bottom:12px;
      }
      .trophy-confirm-cost img{
        width:40px;height:45px;object-fit:contain;
      }
      .trophy-confirm-title{
        font-size:17px;font-weight:700;margin-bottom:8px;
      }
      .trophy-confirm-text{
        font-size:12px;line-height:1.7;color:#c3c8d4;
        word-break:keep-all;
      }
      .trophy-confirm-actions{
        display:grid;grid-template-columns:1fr 1fr;
        gap:8px;margin-top:20px;
      }
      .trophy-confirm-actions button{
        min-height:44px;border-radius:7px;font-size:13px;
        font-weight:700;border:1px solid #ffffff30;
        background:#ffffff09;color:#e5e7ed;
      }
      .trophy-confirm-actions button.primary{
        background:#a77920;border-color:#c6a15d;color:#fff;
      }
      .trophy-confirm-actions button:disabled{opacity:.5}

      .trophy-acquisition-anchor{
        position:relative;
        display:inline-flex;
        flex-shrink:0;
        align-items:center;
        justify-content:center;
        overflow:visible;
      }

      .trophy-count-in{
        display:inline-block;
        animation:trophyCountIn 400ms ease-out both;
      }

      @keyframes trophyCountIn{
        0%{
          opacity:.2;
          transform:translateY(7px);
        }
        100%{
          opacity:1;
          transform:translateY(0);
        }
      }

      @media (prefers-reduced-motion:reduce){
        .trophy-count-in{animation:none}
      }

      .trophy-row.highlighted{
        border:1px solid #b89550;
        border-radius:8px;
        background:rgba(244,209,138,.045);
      }

      .trophy-spend-layer{
        position:fixed;inset:0;z-index:46;
        background:transparent;
        pointer-events:none;
      }

      .trophy-spend-particle{
        position:fixed;
        width:24px;height:28px;
        object-fit:contain;
        opacity:0;
        animation:trophySpendFlight 650ms ease-out forwards;
        will-change:transform,opacity;
      }

      @keyframes trophySpendFlight{
        0%{
          opacity:1;
          transform:translate(-50%,-50%) scale(1);
        }
        35%{
          opacity:.9;
          transform:translate(-50%,calc(-50% - 14px)) scale(1.05);
        }
        100%{
          opacity:0;
          transform:translate(-50%,calc(-50% - 40px)) scale(.85);
        }
      }


      /* Separate real and mock trophy balances */
      .trophy-wallet{
        grid-template-columns:1fr .85fr 1.65fr;
      }

      .trophy-wallet-item.available .trophy-wallet-number{
        gap:3px;
        font-size:21px;
        font-variant-numeric:tabular-nums;
      }





      .trophy-exchange-guide{
        display:flex;
        flex-wrap:wrap;
        justify-content:center;
        gap:5px 14px;
        padding:0 8px 10px;
        font-size:12px;
        line-height:1.4;
        color:#aeb5c3;
        word-break:keep-all;
      }

      .trophy-exchange-guide > div{
        display:flex;
        align-items:center;
        gap:7px;
      }

      .trophy-exchange-guide img{
        width:18px;
        height:24px;
        object-fit:contain;
        flex-shrink:0;
      }

      @media(max-width:680px){
        .trophy-exchange-guide{
          flex-direction:column;
          align-items:flex-start;
          text-align:left;
        }
      }

      .trophy-wallet-fake{
        display:inline-flex;
        align-items:center;
        justify-content:center;
        gap:3px;
        margin-left:5px;
        padding-left:7px;
        border-left:1px solid #ffffff26;
        color:#dce0e7;
      }

      .trophy-wallet-fake img{
        width:16px;
        height:25px;
        object-fit:contain;
      }

      .trophy-exchange-options{
        display:flex;
        align-items:center;
        flex-shrink:0;
        gap:5px;
      }

      .trophy-exchange-options .trophy-exchange-button{
        min-width:56px;
        min-height:40px;
        padding:5px 6px;
        gap:2px;
        box-sizing:border-box;
      }

      .trophy-exchange-button.fake{
        border-color:#8b929e;
        background:#b9c2d014;
        color:#dce0e7;
      }

      .trophy-exchange-button.fake img{
        width:14px;
        height:25px;
      }

      .trophy-exchange-button span{
        line-height:1;
        white-space:nowrap;
        transform:translateY(1px);
      }

      .trophy-confirm-cost.fake{
        color:#dce0e7;
      }

      @media(max-width:360px){
        .trophy-exchange-row{gap:6px;padding:10px 7px}
        .trophy-exchange-options .trophy-exchange-button{
          min-width:49px;padding:4px;
        }
        .trophy-wallet-item.available .trophy-wallet-number{
          font-size:18px;
        }
      }

    `}</style>
    <div className="trophy-panel">
      <header className="trophy-top">
        <div className="trophy-close">

          <button ref={closeRef} aria-label="닫기"

            disabled={redeeming || !!spendAnimation ||
              lifeRechargeAmount > 0 || !!acquisition}
            onClick={()=>{if (!confirmLock.current && !acquisitionLock.current) {playSound('click');onClose()}}}>

            <svg

              width="16"

              height="16"

              viewBox="0 0 24 24"

              fill="none"

              stroke="currentColor"

              strokeWidth="2"

              strokeLinecap="round"

              style={{display:'block'}}

            >

              <path d="M6 6L18 18M18 6L6 18"/>

            </svg>

          </button>

        </div>
        <div className="trophy-wallet">
          <div className="trophy-wallet-item">
            누적 획득
            <div className="trophy-wallet-number">
              <span className="trophy-acquisition-anchor">
                <img src="/icons/trophy_score.webp" alt=""/>
              </span>
              {hasMissionData ? <span
                key={acquisition ? `acquisition-${acquisitionFrame}` : 'normal'}
                className={acquisition && acquisitionFrame > 0 ? 'trophy-count-in' : ''}
              >{number(displayEarned)}</span> : '–'}
            </div>
          </div>
          <div className="trophy-wallet-item">
            사용
            <div className="trophy-wallet-number">
              <img src="/icons/trophy_score.webp" alt=""/>
              {wallet ? number(displaySpent) : '–'}
            </div>
          </div>
          <div className="trophy-wallet-item available">
            현재 보유
            <div className="trophy-wallet-number">

                <span className="trophy-acquisition-anchor">
                  <img ref={walletIconRef} src="/icons/trophy_score.webp" alt=""/>
                </span>
                {wallet ? <span
                  key={acquisition ? `acquisition-${acquisitionFrame}` : 'normal'}
                  className={acquisition && acquisitionFrame > 0 ? 'trophy-count-in' : ''}
                >{number(displayAvailable)}</span> : '–'}


              <span className="trophy-wallet-fake" aria-label="모형 트로피 보유량">
                <img ref={fakeWalletIconRef}
                  src="/fake_trophy.webp" alt=""/>
                <span
                  key={acquisition?.fakeCount > 0
                    ? `fake-acquisition-${fakeAcquisitionFrame}`
                    : 'normal'}
                  className={acquisition?.fakeCount > 0 &&
                    fakeAcquisitionFrame > 0 ? 'trophy-count-in' : ''}
                >{fakeWalletReady
                  ? number(displayFakeAvailable) : '–'}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="trophy-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'missions'}
            className={activeTab === 'missions' ? 'active' : ''}
            onClick={() => changeTab('missions')}
          >미션 리스트</button>
          <button
            role="tab"
            aria-selected={activeTab === 'exchange'}
            className={activeTab === 'exchange' ? 'active' : ''}
            onClick={() => changeTab('exchange')}
          >트로피 교환</button>
        </div>
      </header>
      <div className="trophy-list" ref={listRef}>
        {activeTab === 'exchange' && (
        <section className="trophy-exchanges">
          <div className="trophy-exchange-guide">
            <div>
              <img src="/icons/trophy_score.webp" alt="트로피"/>
              <span>미션을 완료하여 트로피를 획득하세요.</span>
            </div>
            <div>
              <img src="/fake_trophy.webp" alt="모형 트로피"/>
              <span>허리우드비디오에서 모형 트로피를 구매하세요.</span>
            </div>
          </div>


          {exchanges.map(item => {
            const active = item.id === 'instant_answer' &&
              instantAnswerActive
            const full = item.id === 'refill_lives' &&
              wallet?.lives != null &&
              wallet?.max_lives != null &&
              Number(wallet.lives) >= Number(wallet.max_lives)
            const expanded = item.id === 'expand_lives' &&
              Number(wallet?.max_lives) >= 20

            return <div key={item.id} className="trophy-exchange-row">
              <div className="trophy-exchange-copy">
                <div className="trophy-exchange-title">{item.title}</div>
                <div className="trophy-exchange-desc">{item.description}</div>
                {active && <div className="trophy-exchange-status">혜택 적용 중 {instantAnswerLabel}</div>}
                {full && <div className="trophy-exchange-status">생명 충전 완료</div>}
                {expanded && <div className="trophy-exchange-status">최대 생명 20개</div>}
              </div>
              <div className="trophy-exchange-options">
                {[
                  {currency:'real',cost:item.cost,
                    balance:available,
                    icon:'/icons/trophy_score.webp',
                    label:'트로피'},
                  {currency:'fake',cost:item.fakeCost,
                    balance:fakeAvailable,
                    icon:'/fake_trophy.webp',
                    label:'모형 트로피'}
                ].map(option => (
                  <button
                    key={option.currency}
                    type="button"
                    className={'trophy-exchange-button '+option.currency}
                    disabled={!walletReady || redeeming ||
                      !!spendAnimation || !!acquisition ||
                      acquisitionPending || lifeRechargeAmount > 0 ||
                      (option.currency === 'fake' && !fakeWalletReady) ||
                      option.balance < option.cost ||
                      active || full || expanded ||
                      (item.id !== 'instant_answer' &&
                        Number(wallet?.lives) <= 0)}
                    onClick={() => {
                      if (confirmLock.current || redeeming) return
                      playSound('click')
                      setConfirmExchange({...item,...option})
                    }}
                    aria-label={`${item.title}, ${option.label} ${option.cost}개`}
                  >
                    <img src={option.icon} alt=""/>
                    <span>× {option.cost}</span>
                  </button>
                ))}
              </div>
            </div>
          })}
        </section>
        )}

        {activeTab === 'missions' && <>
          <div className="trophy-mission-summary">
            수집한 포스터 <strong>{hasMissionData ? number(collected) : '–'} / {total}</strong>
          </div>
        {cardError && <p role="alert" style={{fontSize:12,textAlign:"center"}}>포스터 정보를 불러오지 못했습니다. 다시 눌러 주세요.</p>}
        {!hasMissionData ? <div style={{padding:24,textAlign:'center',fontSize:13}}>수집 현황을 불러오는 중...</div> : missions.map(m=>{const complete=m.completed === true; const target=Number(m.required_count || 0); const count=complete ? target : Number(m.current_count || 0);return <section key={m.id} data-mission-id={String(m.id)} className={'trophy-row'+(complete?' complete':'')+
          (alertMissionIds.includes(String(m.id))?' highlighted':'')}>
          <div className="trophy-mission-head"><div className="trophy-mission-copy"><div className="trophy-title">{m.title}{alertMissionIds.includes(String(m.id)) && <span className="trophy-new-dot" role="img" aria-label="새 미션 또는 진행 변경"/>}</div><div className="trophy-description">{m.description}</div></div><div className="trophy-mission-status"><div className="trophy-progress"><div className="trophy-track" role="progressbar" aria-label={m.title} aria-valuemin={0} aria-valuemax={target} aria-valuenow={count}><div className="trophy-fill" style={{width:`${complete ? 100 : Number(m.progress_percent || 0)}%`}}/></div>{count} / {target}</div><div style={{display:"flex",alignItems:"center",gap:0,marginTop:5,fontSize:12,color:"#f4d18a"}}><img src="/icons/trophy_score.webp" alt="트로피" style={{width:19,height:19,objectFit:"contain"}}/>× {m.trophy_reward}</div>{complete&&<div className="trophy-done">완료</div>}</div></div>
          {m.mission_type === "attendance" && <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{Array.from({length:target},(_,i)=><span key={i} style={{padding:"5px 8px",borderRadius:5,background:i<count?"#285b45":"#2b323e",color:i<count?"#a6f6c4":"#aeb5c3",fontSize:11}}>{i+1}일{i<count?" ✓":""}</span>)}</div>}
          {m.mission_type === "movie_set" && m.posters.some(Boolean) && (

            <div className="trophy-posters" tabIndex={0} aria-label={`${m.title} 포스터`}>

              {m.posters.map((path,i) => path ? (
                <button key={i} type="button" className="trophy-slot" aria-label={`${i+1}번 포스터 상세 보기`} disabled={opening !== null} onClick={() => openPoster(m.slots[i])}>
                  <Placeholder/><PosterImage movie={m.slots[i]} size="w185" alt={`${m.title} ${i+1}번`} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>
                  {opening === m.slots[i].movie_id && <span style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#0009',color:'#fff',fontSize:11}}>불러오는 중</span>}
                </button>
              ) : <div key={i} className="trophy-slot" aria-label={`${i+1}번 포스터 미획득`}><Placeholder/></div>)}

            </div>

          )}
        </section>})}
        </>}
      </div>
    </div>

    {spendAnimation?.phase === 'playing' && (
      <div className="trophy-spend-layer" aria-hidden="true">
        {Array.from({length: 1}, (_, i) => (
          <img
            key={i}
            className="trophy-spend-particle"
            src={spendAnimation.currency === 'fake'
              ? '/fake_trophy.webp'
              : '/icons/trophy_score.webp'}
            alt=""
            style={{
              left: spendAnimation.x,
              top: spendAnimation.y,
              animationDelay: '0ms'
            }}
          />
        ))}
      </div>
    )}

    {lifeRechargeAmount > 0 && (
      <TrophyLifeEffect
        amount={lifeRechargeAmount}
        lives={lifeRechargeResult?.lives}
        maxLives={lifeRechargeResult?.maxLives}
        selChar={selChar}
        CharAvatar={CharAvatar}
      />
    )}

    {confirmExchange && (
      <div className="trophy-confirm-overlay">
        <div className="trophy-confirm-card"
          role="dialog" aria-modal="true" aria-label="트로피 교환 확인">
          <div className={'trophy-confirm-cost '+confirmExchange.currency}>
            <img src={confirmExchange.icon} alt={confirmExchange.label}/>
            × {confirmExchange.cost}
          </div>
          <div className="trophy-confirm-title">
            {confirmExchange.title}
          </div>
          <div className="trophy-confirm-text">
            {confirmExchange.description}<br/>
            {confirmExchange.label} {confirmExchange.cost}개를 사용하시겠습니까?
            {confirmExchange.id === 'expand_lives' && <>
              <br/>사망 후 광고로 부활하면<br/>
              최대 생명은 다시 10개가 됩니다.
            </>}
            {confirmExchange.id === 'instant_answer' && <>
              <br/>혜택 이용 중에는 퍼펙트 보상이 제공되지 않습니다.
            </>}
          </div>
          <div className="trophy-confirm-actions">
            <button disabled={redeeming}
              onClick={() => {
                if (!confirmLock.current) setConfirmExchange(null)
              }}>취소</button>
            <button className="primary" disabled={redeeming}
              onClick={executeExchange}>
              {redeeming ? '교환 중...' : '교환하기'}
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
}
