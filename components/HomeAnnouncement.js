'use client'
import { useEffect, useState, useRef } from 'react'
import './HomeAnnouncement.css'
import {
  fetchHomeRecommendation,
  markRecommendationRead
} from '../library/homeRecommendation'

// 한국 시간 기준 계정별 하루 1회. 앱 재실행 후에도 유지.
const shownDays = new Map()
function popupDay() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}
function popupStorageKey(userId) {
  return `cineclue:home-popup-day:v1:${userId}`
}
function popupShownToday(userId) {
  const day = popupDay()
  if (shownDays.get(userId) === day) return true
  try { return localStorage.getItem(popupStorageKey(userId)) === day }
  catch { return false }
}
function markPopupShown(userId) {
  const day = popupDay()
  shownDays.set(userId, day)
  try { localStorage.setItem(popupStorageKey(userId), day) }
  catch (error) { console.warn('[HomeAnnouncement] 일일 노출 이력 저장 실패', error) }
}

// Same ranking order as RankingScreen; use the full shared ranking RPC.
async function rankDropBatch(client, userId, cancelled) {
  const key = `cineclue:home-rank:v1:${userId}`
  const rows = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.rpc('cineclue_shared_ranking_v4').range(offset, offset + 499)
    if (error || !Array.isArray(data)) throw error || new Error('Invalid ranking')
    if (cancelled()) return null
    rows.push(...data)
    if (data.length < 500) break
  }
  const mine = rows.find(r => String(r.user_id) === userId)
  if (!mine) return null
  const { data: templates, error } = await client.from('home_announcement_templates').select('kind,pages,is_active')
  if (error) throw error
  if (cancelled()) return null
  const previous = JSON.parse(localStorage.getItem(key) || '{}') || {}
  const next = {}
  const pages = []
  for (const [kind, field] of [['score_drop', 'score'], ['collection_drop', 'poster_count']]) {
    const sorted = rows.filter(r => field === 'score' || Number(r.poster_count) > 0).sort((a,b) =>
      Number(b[field] || 0) - Number(a[field] || 0) ||
      (Date.parse(b.last_played || '') || 0) - (Date.parse(a.last_played || '') || 0) || String(a.user_id).localeCompare(String(b.user_id)))
    const rank = sorted.findIndex(r => String(r.user_id) === userId) + 1
    const old = previous[kind]
    const template = (templates || []).find(t => t.kind === kind && t.is_active)
    next[kind] = rank
    if (rank > 0 && Number.isInteger(old) && old > 0 && rank > old && template && Array.isArray(template.pages)) {
      const values = {drop: rank - old, previous_rank: old, current_rank: rank, nickname: mine.nickname || 'USER'}
      const rendered = template.pages.filter(page => typeof page === 'string' && page.trim()).map(page => page.replace(/\{(drop|previous_rank|current_rank|nickname)\}/g, (_, name) => String(values[name])))
      if (rendered.length) {
        pages.push(...rendered)
        // Keep the previous baseline until the popup is explicitly closed.
        next[kind] = old
      }
    }
  }
  localStorage.setItem(key, JSON.stringify(next))
  if (!pages.length) return null
  return {pages, acknowledge: () => {
    // Advance only the ranks represented by this popup.
    const latest = JSON.parse(localStorage.getItem(key) || '{}') || {}
    for (const [kind, field] of [['score_drop', 'score'], ['collection_drop', 'poster_count']]) {
      if (next[kind] === previous[kind] && latest[kind] === previous[kind]) {
        const sorted = rows.filter(r => field === 'score' || Number(r.poster_count) > 0).sort((a,b) => Number(b[field] || 0) - Number(a[field] || 0) || (Date.parse(b.last_played || '') || 0) - (Date.parse(a.last_played || '') || 0) || String(a.user_id).localeCompare(String(b.user_id)))
        latest[kind] = sorted.findIndex(r => String(r.user_id) === userId) + 1
      }
    }
    localStorage.setItem(key, JSON.stringify(latest))
  }}
}

// Fetch only notices permitted by Supabase RLS for the current account.
export function useHomeAnnouncement(active, userId, client, resumeTick = 0) {
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (!active || !userId || !client || notice?.userId === userId || popupShownToday(userId)) return

    let cancelled = false

    const timer = setTimeout(async () => {
      try {
        const { data: sessionData, error: sessionError } =
          await client.auth.getSession()

        if (sessionError ||
            sessionData?.session?.user?.id !== userId ||
            cancelled || popupShownToday(userId)) return

        const { data, error } = await client
          .from('home_announcements')
          .select('id,pages,notice_type')
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })

        if (error) throw error
        if (cancelled || !Array.isArray(data)) return

        let selected = null

        // 1. 최초 가이드
        // 2. 일반 공지
        for (const kind of ['guide', 'notice']) {
          const table = kind === 'guide'
            ? 'home_guide_reads'
            : 'home_announcement_reads'

          const rows = data.filter(row => row.notice_type === kind)
          if (!rows.length) continue

          const { data: reads, error: readError } = await client
            .from(table)
            .select('announcement_id')
            .eq('user_id', userId)
            .in('announcement_id', rows.map(row => row.id))

          if (readError) throw readError
          if (cancelled) return

          const seen = new Set(
            (reads || []).map(row => row.announcement_id)
          )

          const pending = rows.filter(row =>
            !seen.has(row.id) &&
            Array.isArray(row.pages) &&
            row.pages.some(page =>
              typeof page === 'string' && page.trim()
            )
          )

          if (!pending.length) continue

          selected = {
            userId,
            kind,
            table,
            ids: pending.map(row => row.id),
            pages: pending.flatMap(row =>
              row.pages.filter(page =>
                typeof page === 'string' && page.trim()
              )
            )
          }

          break
        }

        // 3. 추천영화
        if (!selected) {
          const recommendation =
            await fetchHomeRecommendation(client, userId)

          if (recommendation) {
            selected = {
              userId,
              kind: 'recommendation',
              ids: [recommendation.id],
              recommendation
            }
          }
        }

        // 4. 랭킹 하락
        if (!selected && !cancelled) {
          try {
            const rank = await rankDropBatch(
              client, userId, () => cancelled
            )

            if (rank) {
              selected = {
                userId,
                kind: 'rank',
                ids: [],
                pages: rank.pages,
                acknowledge: rank.acknowledge
              }
            }
          } catch (error) {
            console.warn('[HomeAnnouncement] 랭킹 조회 실패', error)
          }
        }

        if (cancelled || popupShownToday(userId) || !selected) return

        markPopupShown(userId)
        setNotice(selected)

        if (selected.kind === 'recommendation') {
          try {
            await markRecommendationRead(
              client, userId, selected.recommendation.id
            )
          } catch (error) {
            console.warn('[HomeAnnouncement] 추천영화 이력 저장 실패', error)
          }
        }

      } catch (error) {
        if (!cancelled) {
          console.warn('[HomeAnnouncement] 조회 실패', error)
        }
      }
    }, 700)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [active, userId, client, resumeTick, notice])

  if (!active || !notice || notice.userId !== userId) return null

  return {
    ...notice,
    key: `${userId}:${notice.kind}:${notice.ids.join(',')}`,
    close: () => {
      setNotice(null)

      try {
        notice.acknowledge?.()
      } catch (error) {
        console.warn('[HomeAnnouncement] 랭킹 확인 저장 실패', error)
      }

      if (notice.kind === 'recommendation') return

      void Promise.all(notice.ids.map(async id => {
        try {
          const { error } = await client
            .from(notice.table)
            .insert({
              user_id: userId,
              announcement_id: id
            })

          if (error && error.code !== '23505') throw error

        } catch (error) {
          console.warn('[HomeAnnouncement] 확인 이력 저장 실패', error)
        }
      }))
    }
  }
}

export default function HomeAnnouncement({ pages, onClose }) {
  const [index, setIndex] = useState(0)
  const [closing, setClosing] = useState(false)
  const timer = useRef(null)
  const locked = useRef(false)
  const closeButton = useRef(null)
  const bubbleButton = useRef(null)
  const next = index < pages.length - 1
  function close() {
    if (locked.current || next) return
    locked.current = true
    setClosing(true)
    timer.current = setTimeout(onClose, 240)
  }
  useEffect(() => {
    const previous = document.activeElement
    return () => { clearTimeout(timer.current); previous?.focus?.({ preventScroll: true }) }
  }, [])
  useEffect(() => {
    (next ? bubbleButton.current : closeButton.current)?.focus({ preventScroll: true })
  }, [next])
  if (!pages.length) return null
  return <div className={`ha-overlay${closing ? ' ha-closing' : ''}`} role="dialog" aria-modal="true" aria-label="영맨의 안내" onClick={e => { e.stopPropagation() }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation() } if (e.key === 'Tab') { e.preventDefault(); (next || document.activeElement === closeButton.current ? bubbleButton.current : closeButton.current)?.focus() } }}>
    <div className="ha-stage">
      <img className="ha-character" src="/announcement/character_peek.webp" alt="" draggable={false} />
      <div className="ha-message">
        {!next && <button ref={closeButton} type="button" className="ha-close" onClick={e => { e.stopPropagation(); close() }}>닫기</button>}
        <button ref={bubbleButton} type="button" className="ha-bubble" onClick={e => { e.stopPropagation(); if (locked.current) return; if (next) setIndex(i => Math.min(i + 1, pages.length - 1)) }}>
          <span aria-live="polite">{pages[index]}</span>{next && <small aria-label="다음 메시지">▼</small>}
        </button>
      </div>
    </div>
  </div>
}
