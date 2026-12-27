import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'


const SOUND_MAP = {
  click: '/click.mp3',
  modeclick: '/modeclick.mp3',
  correct: '/correct.mp3',
  wrong: '/wrong.mp3',
  revival: '/revival.mp3',
  hint: '/hint.mp3',
  flip: '/flip.mp3',
  bgm: '/intro.mp3',
  mainBgm: '/mainbgm.mp3',
  worldcupIntro: '/cine-worldcup/worldcup_intro.mp3',
  roundStart: '/cine-worldcup/round_start.mp3',
  winnerReveal: '/cine-worldcup/winner_reveal.mp3',
  worldcupBgm: '/cine-worldcup/worldcup_bgm.mp3',
  worldcupResult: '/cine-worldcup/worldcup_result.mp3',
  posterImpact: '/cine-worldcup/poster_impact.mp3',
  videoShopBgm: '/video-shop/bgm.mp3',
  resultBgm: '/resultbgm.mp3',
  arrange: '/cardarrange.mp3',
  comboBgm: '/combo.mp3',
  castingBgm: '/castingbgm.mp3',
  castingClock: '/castingclock.mp3',
  horror_mode_bgm: '/horror_mode_bgm.mp3',
  horror_mode_combo: '/horror_mode_combo.mp3', 
  sf_mode_bgm: '/sf_mode_bgm.mp3',
  sf_mode_combo: '/sf_mode_combo.mp3',
  levelup: '/levelup.mp3',
  perfect: '/perfect.mp3',
  resultCard: '/result_card.mp3',
}

// Web Audio only: no HTMLAudioElement or MediaSession metadata.
let ctx, bgm = null, generation = 0, sfxEpoch = 0
let bgmEnabled = true, sfxEnabled = true, networkPaused = false
const buffers = new Map(), active = new Map(), epochs = new Map()
function context() {
  if (typeof window === 'undefined') return null
  const C = window.AudioContext || window.webkitAudioContext
  if (!C) return null
  if (!ctx) ctx = new C()
  return ctx
}
function load(name) {
  if (!SOUND_MAP[name]) return Promise.reject(new Error('Unknown audio'))
  if (!buffers.has(name)) {
    const task = (async () => {
      const c = context(); if (!c) throw new Error('Web Audio unavailable')
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 12000)
      try {
        const response = await fetch(SOUND_MAP[name], {signal: controller.signal})
        // iOS 로컬 오디오 파일 응답 처리
        const isIOSLocalResponse =
          Capacitor.getPlatform() === 'ios' && response.status === 0
        if (!response.ok && !isIOSLocalResponse) {
          throw new Error(`Audio ${response.status}`)
        }
        const data = await response.arrayBuffer()
        if (data.byteLength === 0) throw new Error('Empty audio data')
        return await c.decodeAudioData(data)
      } finally {
        clearTimeout(timer)
      }
    })()
    buffers.set(name, task)
    task.catch(() => { if (buffers.get(name) === task) buffers.delete(name) })
  }
  return buffers.get(name)
}
const WORLDCUP_AUDIO = ['worldcupIntro', 'worldcupBgm', 'worldcupResult', 'posterImpact', 'roundStart', 'winnerReveal']
export function preloadWorldcupAudio() { return Promise.allSettled(WORLDCUP_AUDIO.map(load)) }
export function getIntroAudioTasks() { return Object.keys(SOUND_MAP).filter(n => n !== 'bgm' && n !== 'videoShopBgm' && !WORLDCUP_AUDIO.includes(n)).map(n => () => load(n)) }
export function preloadSounds() { Object.keys(SOUND_MAP).filter(n => n !== 'videoShopBgm' && !WORLDCUP_AUDIO.includes(n)).forEach(n => load(n).catch(() => {})) }
function unlock() { const c = context(); if (c && c.state !== 'running') c.resume().catch(() => {}); return c }
function stopNode(node) { if (!node) return; try { node.stop() } catch {} }
function volume(v) { return Math.max(0, Math.min(1, Number(v) || 0)) }
export function isBgmEnabled() { return bgmEnabled }
export function isSfxEnabled() { return sfxEnabled }
export function setSfxEnabled(v) { sfxEnabled = !!v; if (!v) resetSfxPool() }
export function setBgmEnabled(v) { bgmEnabled = !!v; if (!v) stopBgm() }
export function playSound(name, vol = .65) {
  if (typeof window === 'undefined' || networkPaused || document.hidden) return
  if (name === 'wrong' && Capacitor.isNativePlatform() && localStorage.getItem('cineclue_vibration') !== 'off') Haptics.impact({style: (Capacitor.getPlatform() === 'ios' ? ImpactStyle.Heavy : ImpactStyle.Light)}).catch(() => {})
  if (!sfxEnabled) return
  const c = unlock(); if (!c) return
  const epoch = sfxEpoch, namedEpoch = epochs.get(name), requested = Date.now()
  load(name).then(buffer => {
    if (epoch !== sfxEpoch || namedEpoch !== epochs.get(name) || !sfxEnabled || networkPaused || document.hidden || c.state !== 'running' || Date.now()-requested > 1000) return
    const source = c.createBufferSource(), gain = c.createGain()
    source.buffer = buffer; gain.gain.value = volume(vol); source.connect(gain).connect(c.destination)
    const set = active.get(name) || new Set(); active.set(name,set)
    if (set.size >= 4) { const first = set.values().next().value; stopNode(first); set.delete(first) }
    set.add(source); source.onended = () => { set.delete(source); source.disconnect(); gain.disconnect() }; source.start()
  }).catch(console.warn)
}
export function stopSound(name) { epochs.set(name,(epochs.get(name)||0)+1); active.get(name)?.forEach(stopNode); active.delete(name) }
export function resetSfxPool() { sfxEpoch++; active.forEach(set => set.forEach(stopNode)); active.clear() }
function pauseTrack() {
  generation++
  if (!bgm) return
  if (bgm.source) {
    bgm.offset = (bgm.offset + (ctx.currentTime-bgm.started)*bgm.rate) % bgm.source.buffer.duration
    stopNode(bgm.source); bgm.source = null
  }
}
function startTrack() {
  if (!bgm || bgm.source || !bgmEnabled || networkPaused || bgm.paused || document.hidden) return
  const c = unlock(); if (!c) return
  const track = bgm, token = ++generation
  load(track.name).then(async buffer => {
    if (c.state !== 'running') { try { await c.resume() } catch { return } }
    if (token !== generation || track !== bgm || networkPaused || track.paused || document.hidden || !bgmEnabled || c.state !== 'running') return
    const source = c.createBufferSource(), gain = c.createGain()
    source.buffer = buffer; source.loop = true; source.playbackRate.value = track.rate; gain.gain.value = track.volume
    source.connect(gain).connect(c.destination); source.onended = () => { source.disconnect(); gain.disconnect() }
    track.source = source; track.gain = gain; track.started = c.currentTime; source.start(0,track.offset % buffer.duration)
  }).catch(console.warn)
}
export function playBgm(name='mainBgm', vol=.25) {
  if (typeof window === 'undefined' || !bgmEnabled || !SOUND_MAP[name]) return
  if (bgm?.name !== name) { stopBgm(); bgm = {name,volume:volume(vol),rate:1,offset:0,source:null,paused:false} }
  bgm.paused = false; setBgmVolume(vol); startTrack()
}
export function stopBgm() { pauseTrack(); bgm = null }
export function setBgmVolume(v=.4) { if (bgm) { bgm.volume=volume(v); if (bgm.source) bgm.gain.gain.value=bgm.volume } }
export function setBgmSpeed(rate=1) {
  if (!bgm || !Number.isFinite(rate) || rate<=0) return
  if (bgm.source) { bgm.offset=(bgm.offset+(ctx.currentTime-bgm.started)*bgm.rate)%bgm.source.buffer.duration; bgm.started=ctx.currentTime; bgm.source.playbackRate.value=rate }
  bgm.rate=rate
}
// iOS rewarded ads can leave a running but silent Web Audio context.
export function recoverAudioAfterAd() {
  if (Capacitor.getPlatform() !== 'ios' || typeof window === 'undefined') return
  pauseTrack()
  resetSfxPool()
  const previous = ctx
  ctx = null
  buffers.clear()
  if (previous && previous.state !== 'closed') previous.close().catch(() => {})
  unlock()
  startTrack()
}
export function resumeBgm(name='mainBgm',vol=.25) { playBgm(name,vol) }
export function pauseBgmForVideo() { if (bgm) bgm.paused=true; pauseTrack() }
export function pauseAudioForBackground() { pauseBgmForVideo(); resetSfxPool() }
export function setNetworkAudioPaused(value) { networkPaused=!!value; if (networkPaused) { pauseTrack(); resetSfxPool() } else startTrack() }
if (typeof window !== 'undefined') {
  const gesture = () => {
    if (!networkPaused && !document.hidden) {
      unlock()
      startTrack()
    }
  }

  window.addEventListener('pointerdown', gesture, { passive: true })
  window.addEventListener('keydown', gesture)

  // iOS 오디오 활성화 대응
  if (Capacitor.getPlatform() === 'ios') {
    const iosGesture = () => {
      if (networkPaused || document.hidden) return

      const c = context()
      if (!c) return

      c.resume()
        .then(() => startTrack())
        .catch(() => {})
    }

    window.addEventListener('touchend', iosGesture, { passive: true })
    window.addEventListener('click', iosGesture)
  }
}
