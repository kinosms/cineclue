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
}

const introAudioUrls = {}

export function getIntroAudioTasks() {
  return Object.entries(SOUND_MAP).filter(([name]) => name !== 'bgm').map(([name, src]) => async () => {
    if (introAudioUrls[src]) return
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(src, { signal: controller.signal })
      if (!response.ok) throw new Error(`Audio ${response.status}: ${src}`)
      const blob = await response.blob()
      if (!blob.size) throw new Error(`Empty audio: ${src}`)
      introAudioUrls[src] = URL.createObjectURL(blob)
    } finally { clearTimeout(timer) }
  })
}

const audioPools = {}
const poolIndex = {}

let bgmAudio = null
let currentBgm = null
let bgmEnabled = true
let sfxEnabled = true

function createAudio(src) {
  const audio = new Audio(introAudioUrls[src] || src)
  audio.preload = 'auto'
  audio.load()
  return audio
}

function getPool(name, count = 4) {
  if (typeof window === 'undefined') return []

  if (!SOUND_MAP[name]) return []

  if (!audioPools[name]) {
    audioPools[name] = Array.from(
      { length: count },
      () => createAudio(SOUND_MAP[name])
    )
    poolIndex[name] = 0
  }

  return audioPools[name]
}


export function setSfxEnabled(enabled) {

  sfxEnabled = enabled

}

export function isBgmEnabled() {

  return bgmEnabled

}

export function isSfxEnabled() {

  return sfxEnabled

}



export function setBgmSpeed(rate = 1) {

  if (!bgmAudio) return

  bgmAudio.playbackRate = rate

}



export function preloadSounds() {

  Object.keys(SOUND_MAP).forEach(name => {
    if (name === 'sf_mode_bgm') return
    getPool(name, name.includes('Bgm') ? 1 : 4)

  })

}

export function playSound(name, volume = 0.65) {

  if (typeof window === 'undefined') return

  if (

    name === 'wrong' &&

    Capacitor.isNativePlatform() &&

    localStorage.getItem('cineclue_vibration') !== 'off'

  ) {

    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})

  }

  if (!sfxEnabled) return

  const pool = getPool(name, 4)

  if (!pool.length) return

  const index = poolIndex[name] || 0

  const audio = pool[index]

  poolIndex[name] = (index + 1) % pool.length

  try {

    audio.pause()

    audio.currentTime = 0

    audio.volume = volume

    const p = audio.play()

    if (p) {

      p.catch(() => {

        // iOS에서 가끔 Audio 객체가 죽는 경우 대비

        delete audioPools[name]

        delete poolIndex[name]

        const newPool = getPool(name, 4)

        const retryAudio = newPool[0]

        if (!retryAudio) return

        try {

          retryAudio.currentTime = 0

          retryAudio.volume = volume

          retryAudio.play().catch(() => {})

        } catch (e) {}

      })

    }

  } catch (e) {}

}

export function playBgm(name = 'mainBgm', volume = 0.25) {

  if (typeof window === 'undefined') return
  if (!bgmEnabled) return

  const src = SOUND_MAP[name]

  if (!src) return

  if (bgmAudio && currentBgm === name) {
    bgmAudio.volume = volume
    if (bgmAudio.paused) bgmAudio.play().catch(() => {})
    return
  }

  // 같은 BGM이 이미 재생 중이면 그대로 유지

  if (bgmAudio && currentBgm === name && !bgmAudio.paused) return

  // 다른 BGM이 재생 중이면 정지

  if (bgmAudio) {

    bgmAudio.pause()

    bgmAudio.currentTime = 0

  }

  bgmAudio = new Audio(introAudioUrls[src] || src)

  bgmAudio.loop = true

  bgmAudio.preload = 'auto'

  bgmAudio.load()

  bgmAudio.volume = volume

  currentBgm = name

  bgmAudio.play().catch(() => {})

}


export function stopBgm() {
  if (!bgmAudio) return

  try {
    bgmAudio.pause()
    bgmAudio.currentTime = 0
  } catch (e) {}

  bgmAudio = null
  currentBgm = null
}

export function setBgmVolume(volume = 0.40) {
  if (!bgmAudio) return
  bgmAudio.volume = volume
}


export function setBgmEnabled(enabled) {

  bgmEnabled = enabled

  if (!enabled) {

    stopBgm()

  }

}

export function stopSound(name) {

  if (typeof window === 'undefined') return

  const pool = audioPools[name]

  if (!pool?.length) return

  pool.forEach(audio => {

    try {

      audio.pause()

      audio.currentTime = 0

    } catch (e) {}

  })

}


export function resumeBgm(name = 'mainBgm', volume = 0.25) {

  if (typeof window === 'undefined') return

  if (!bgmEnabled) return

  playBgm(name, volume)

}


export function resetSfxPool() {

  Object.keys(audioPools).forEach(name => {

    audioPools[name]?.forEach(audio => {

      try {

        audio.pause()

        audio.removeAttribute('src')

        audio.load()

      } catch (e) {}

    })

  })

  Object.keys(audioPools).forEach(name => {

    delete audioPools[name]

    delete poolIndex[name]

  })

  setTimeout(() => {

    preloadSounds()

  }, 50)

}



export function pauseBgmForVideo() {

  if (bgmAudio) {

    bgmAudio.pause()

  }

}



export function pauseAudioForBackground() {
  bgmAudio?.pause()
  Object.values(audioPools).forEach(pool => pool.forEach(audio => {
    try { audio.pause(); audio.currentTime = 0 } catch (e) {}
  }))
}
