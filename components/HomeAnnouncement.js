'use client'
import { useEffect, useState, useRef } from 'react'
import './HomeAnnouncement.css'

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
export function useHomeAnnouncement(active, userId, client) {
  const [queue, setQueue] = useState([])
  const dismissed = useRef(new Set())
  useEffect(() => {
    setQueue([])
    if (!active || !userId || !client) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const { data: sessionData, error: sessionError } = await client.auth.getSession()
        if (sessionError || sessionData?.session?.user?.id !== userId || cancelled) return
        const { data, error } = await client.from('home_announcements')
          .select('id,pages,notice_type').order('created_at', { ascending: true }).order('id', { ascending: true })
        if (error) throw error
        if (cancelled || !Array.isArray(data)) return
        const batches = await Promise.all(['guide', 'notice'].map(async kind => {
          const table = kind === 'guide' ? 'home_guide_reads' : 'home_announcement_reads'
          const rows = data.filter(row => row.notice_type === kind)
          if (!rows.length) return null
          const { data: reads, error: readError } = await client.from(table)
            .select('announcement_id').eq('user_id', userId).in('announcement_id', rows.map(row => row.id))
          if (readError) throw readError
          const seen = new Set((reads || []).map(row => row.announcement_id))
          const pending = rows.filter(row => !seen.has(row.id) && !dismissed.current.has(`${userId}:${kind}:${row.id}`)
            && Array.isArray(row.pages) && row.pages.some(page => typeof page === 'string' && page.trim()))
          if (!pending.length) return null
          return { userId, kind, table, ids: pending.map(row => row.id), pages: pending.flatMap(row => row.pages.filter(page => typeof page === 'string' && page.trim())) }
        }))
        let rank = null
        try { rank = await rankDropBatch(client, userId, () => cancelled) }
        catch (error) { console.warn('[HomeAnnouncement] 랭킹 조회 실패', error?.message || error) }
        if (!cancelled) {
          const pending = batches.filter(Boolean)
          if (rank) {
            const notice = pending.find(row => row.kind === 'notice')
            if (notice) { notice.pages.push(...rank.pages); notice.acknowledge = rank.acknowledge }
            else pending.push({userId, kind: 'rank', ids: [], pages: rank.pages, acknowledge: rank.acknowledge})
          }
          setQueue(pending)
        }
      } catch (error) {
        if (!cancelled) console.warn('[HomeAnnouncement] 조회 실패', error?.message || error)
      }
    }, 700)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [active, userId, client])

  const notice = queue[0]
  if (!active || !notice || notice.userId !== userId) return null
  return { key: `${userId}:${notice.kind}:${notice.ids.join(',')}`, pages: notice.pages, close: () => {
    const { ids, kind, table } = notice
    try { notice.acknowledge?.() } catch (error) { console.warn('[HomeAnnouncement] 랭킹 확인 저장 실패', error) }
    ids.forEach(id => dismissed.current.add(`${userId}:${kind}:${id}`))
    setQueue(previous => previous[0] === notice ? previous.slice(1) : previous)
    void Promise.all(ids.map(async id => {
      try {
        const { error } = await client.from(table).insert({ user_id: userId, announcement_id: id })
        if (error && error.code !== '23505') throw error
      } catch (error) {
        console.warn('[HomeAnnouncement] 확인 이력 저장 실패', error?.message || error)
      }
    }))
  } }

}

export default function HomeAnnouncement({ pages, onClose }) {
  const [index, setIndex] = useState(0)
  const [closing, setClosing] = useState(false)
  const timer = useRef(null)
  const locked = useRef(false)
  const closeButton = useRef(null)
  const next = index < pages.length - 1
  function close() {
    if (locked.current) return
    locked.current = true
    setClosing(true)
    timer.current = setTimeout(onClose, 240)
  }
  useEffect(() => {
    const previous = document.activeElement
    closeButton.current?.focus({ preventScroll: true })
    return () => { clearTimeout(timer.current); previous?.focus?.({ preventScroll: true }) }
  }, [])
  if (!pages.length) return null
  return <div className={`ha-overlay${closing ? ' ha-closing' : ''}`} role="dialog" aria-modal="true" aria-label="영맨의 안내" onClick={e => { e.stopPropagation() }} onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation() } if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === closeButton.current ? e.currentTarget.querySelector('.ha-bubble') : closeButton.current)?.focus() } }}>
    <div className="ha-stage">
      <img className="ha-character" src="/announcement/character_peek.webp" alt="" draggable={false} />
      <div className="ha-message">
        <button ref={closeButton} type="button" className="ha-close" onClick={e => { e.stopPropagation(); close() }}>닫기</button>
        <button type="button" className="ha-bubble" onClick={e => { e.stopPropagation(); if (locked.current) return; if (next) setIndex(i => Math.min(i + 1, pages.length - 1)) }}>
          <span aria-live="polite">{pages[index]}</span>{next && <small aria-label="다음 메시지">▼</small>}
        </button>
      </div>
    </div>
  </div>
}
