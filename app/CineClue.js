'use client'
import {posterSrc} from '../library/posters'
import { fetchMovieOtt } from '../library/movieOtt'
import { App } from '@capacitor/app'
import { useNativeRecordBackup } from '../library/nativeRecordBackup'
import RecordDialog from '../components/RecordDialog'
import SNSButton, { SNS_SERVICES } from '../components/SNSButton'
import { Browser } from '@capacitor/browser'
import { useState, useEffect, useRef } from 'react'
import { saveOnce, restorePendingWrites, pausePendingWrites, resumePendingWrites, discardPendingWrites } from '../library/pendingWrites'
import NetworkOverlay from '../components/NetworkOverlay'
import { watchNetwork, monitoredFetch, networkFailed, markNetworkFailure } from '../library/networkManager'
import { trackEvent, analyticsId } from '../library/analytics'
import { supabase, ENABLE_SOCIAL_LOGIN, LINK_TEST_USER, LINK_TEST_USERS, testProvider, getRestoreTestClient } from '../library/supabase'
import FlashLetterHint from './FlashLetterHint'
import IntroScreen from '../components/IntroScreen'
import AppVersionGate from '../components/AppVersionGate'
import { MODE_SKINS } from '../components/ModeSkins'
import CharacterScreen from '../components/CharacterScreen'
import ModeScreen from '../components/ModeScreen'
import VideoShop from './video-shop/VideoShop'
import { irisSwitch } from '../library/videoShopTransition'
import AppLaunchModal, { getMobileWebPlatform, AppRequiredModal, APP_ONLY_MODES } from '../components/AppLaunchModal'
import LoginModal from '../components/LoginModal'
import QuizScreen from '../components/QuizScreen'
import DeveloperMode from '../components/DeveloperMode'
import ResultScreen from '../components/ResultScreen'
import RankingScreen from '../components/RankingScreen'
import CastingQuiz from '../components/CastingQuiz'
import Collection from '../components/Collection'
import TrophyScreen from '../components/TrophyScreen'
import MovieFlipCard from '../components/MovieFlipCard'
import ProfileModal from '../components/ProfileModal'
import { Capacitor } from '@capacitor/core'
import { webAdsEnabled, requestWebReward, initWebAds } from '../library/webAdManager'
import { recordCompletedRound, requestReviewIfEligible } from '../library/reviewManager'
import ReviveOverlay from '../components/ReviveOverlay'
import {
  playSound,
  stopSound,
  playBgm,
  stopBgm,
  setBgmSpeed, 
  setBgmEnabled,
  setSfxEnabled, 
  pauseAudioForBackground,
  setNetworkAudioPaused,
  getIntroAudioTasks,
  recoverAudioAfterAd
} from '../library/audioManager'

import {
  isAndroidApp,
  isIOS,
  isAndroidMobile
} from '../utils/platform'

import {
  AdMob,
  RewardAdPluginEvents
} from '@capacitor-community/admob'

//안드로이드 광고
const REWARD_AD_ID = 'ca-app-pub-9833499589161859/2415476895'
const REWARD_LIFE_AD_ID = 'ca-app-pub-9833499589161859/5159566446'
// iOS 운영용 광고
const IOS_REWARD_AD_ID = 'ca-app-pub-9833499589161859/3561247031'
const IOS_REWARD_LIFE_AD_ID = 'ca-app-pub-9833499589161859/2375498730'

// iOS 테스트 광고
// const IOS_REWARD_AD_ID = 'ca-app-pub-3940256099942544/1712485313'
// const IOS_REWARD_LIFE_AD_ID = 'ca-app-pub-3940256099942544/1712485313'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || ''


const LEVEL_TITLES = {
  1: '스크린 입문자',
  2: '팝콘 감시자',
  3: '엔딩크레딧 관찰자',
  4: '예고편 수집가',
  5: '비디오 가게 단골',
  6: '리모컨 방랑자',
  7: '심야 영화 탐험가',
  8: '장면 수집가',
  9: '대사 따라하는 사람',
  10: '필름 탐정',
  11: '포스터 감별사',
  12: '극장 의자 감정사',
  13: '시네마 헌터',
  14: 'VHS 보관자',
  15: '기억의 큐레이터',
  16: '필름 냄새 감식자',
  17: '오프닝 시퀀스 중독자',
  18: '필름 아카이비스트',
  19: '숨은 명작 발굴자',
  20: '장르 횡단자',
  21: 'B급 영화 생존자',
  22: '자막 완독자',
  23: '흑백영화 체류자',
  24: 'OST 추적자',
  25: '감독 이름 외우는 사람',
  26: '영화관 골목 주민',
  27: '스포일러 회피 전문가',
  28: '필름 릴 수호자',
  29: '엔딩 여운 체류자',
  30: '장면 기억 증후군',
  31: '새벽 2시 관람객',
  32: '대사 암기자',
  33: '프레임 분석가',
  34: '크레딧 끝까지 보는 사람',
  35: '폐관 극장 탐험가',
  36: '시네마 노마드',
  37: '장르 왜곡자',
  38: '극장 좌석 철학자',
  39: '영화 대화 중독자',
  40: '필름 룸 거주자',
  41: 'VHS 복원가',
  42: '오래된 극장의 유령',
  43: '리메이크 감별사',
  44: '편집 리듬 분석가',
  45: '영화제 방랑자',
  46: '필름 더스트 수집가',
  47: '장면 해석자',
  48: '시네마 심문관',
  49: '기억 속 스크린 관리자',
  50: '장르 초월자',
  51: '대사 반응 감지자',
  52: '카메라 워킹 추적자',
  53: '영화 포스터 사냥꾼',
  54: '심야 상영관 관리자',
  55: '극장 폐인',
  56: '필름 심연 관측자',
  57: '사운드트랙 순례자',
  58: '고전영화 보존회 회원',
  59: '스틸컷 기억자',
  60: '장면 복원술사',
  61: '엔딩 후 체류자',
  62: '필름 미로 탐험가',
  63: '장르 해체자',
  64: '무삭제판 추적자',
  65: '대사 구조 분석가',
  66: '필름 시간여행자',
  67: '시네마 중독자',
  68: '장면 연결자',
  69: '영화관 야행성 주민',
  70: '스크린 심문관',
  71: '장르 포식자',
  72: '필름 유물 감정사',
  73: '크레딧 이후 생존자',
  74: '시네마 잠복자',
  75: '장면 예언자',
  76: '필름 감정 채굴자',
  77: '영화 기억 변환자',
  78: '시네마 코드 해독자',
  79: '숨겨진 명장면 목격자',
  80: '스크린 내부인',
  81: '필름 미학 연구자',
  82: '극장 잔광 수집가',
  83: '장면 지배자',
  84: '영화 시간 관리자',
  85: '시네마 환영 목격자',
  86: '프레임 사냥꾼',
  87: '필름 차원 이동자',
  88: '장르 파괴자',
  89: '영화 기억 아카이브',
  90: '극장 심층 거주자',
  91: '엔딩 이후의 사람',
  92: '스크린 환영체',
  93: '필름 세계 관찰자',
  94: '시네마 괴인',
  95: '기억 속 상영기사',
  96: '필름 차원 관리자',
  97: '장면의 지배자',
  98: '영화의 잔상',
  99: '스크린 너머의 존재',
  100: 'CineClue Grand Master'
}


const CHARS = [
  {
    id: 'yoda', name: '포스의 스승', movie: '스타워즈', color: '#5a9660',
    svg: <svg viewBox="0 0 80 80" fill="none"><ellipse cx="40" cy="52" rx="14" ry="11" fill="#4a7c4e" /><ellipse cx="40" cy="36" rx="16" ry="15" fill="#6aaa6e" /><ellipse cx="8" cy="34" rx="10" ry="5" fill="#5a9660" transform="rotate(-20 8 34)" /><ellipse cx="72" cy="34" rx="10" ry="5" fill="#5a9660" transform="rotate(20 72 34)" /><ellipse cx="34" cy="34" rx="4" ry="4.5" fill="#1a2a1a" /><ellipse cx="46" cy="34" rx="4" ry="4.5" fill="#1a2a1a" /><circle cx="33" cy="33" r="1.5" fill="#fff" opacity=".8" /><circle cx="45" cy="33" r="1.5" fill="#fff" opacity=".8" /><path d="M32 42 Q40 45 48 42" stroke="#3a6040" strokeWidth="1.5" fill="none" /><path d="M28 30 Q30 27 34 29" stroke="#3a6040" strokeWidth="1" fill="none" /><path d="M46 29 Q50 27 52 30" stroke="#3a6040" strokeWidth="1" fill="none" /></svg>
  },
  {
    id: 'immortan', name: '사막 독재자', movie: '매드맥스', color: '#4a90e8',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="20" y="50" width="40" height="22" rx="4" fill="#c8c0b0" /><ellipse cx="40" cy="36" rx="18" ry="17" fill="#d4cabb" /><rect x="24" y="38" width="32" height="18" rx="8" fill="#e8e8e8" stroke="#bbb" strokeWidth="1" /><rect x="27" y="41" width="26" height="12" rx="5" fill="#d0d0d0" />{[30, 34, 38, 42, 46].map(x => <line key={x} x1={x} y1="41" x2={x} y2="53" stroke="#bbb" strokeWidth="1" />)}<ellipse cx="32" cy="31" rx="5" ry="3.5" fill="#5588dd" opacity=".9" /><ellipse cx="48" cy="31" rx="5" ry="3.5" fill="#5588dd" opacity=".9" /><ellipse cx="32" cy="31" rx="3" ry="2.5" fill="#2255aa" /><ellipse cx="48" cy="31" rx="3" ry="2.5" fill="#2255aa" /><ellipse cx="40" cy="20" rx="16" ry="10" fill="#e8e4dc" /></svg>
  },
  {
    id: 'leon', name: '고독한 킬러', movie: '레옹', color: '#888',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="18" y="52" width="44" height="22" rx="4" fill="#2a2a2a" /><ellipse cx="40" cy="36" rx="17" ry="18" fill="#c8956a" /><rect x="22" y="24" width="36" height="7" rx="3" fill="#111" /><circle cx="31" cy="27" r="6" fill="#0a0a0a" stroke="#444" strokeWidth="1.5" /><circle cx="49" cy="27" r="6" fill="#0a0a0a" stroke="#444" strokeWidth="1.5" /><line x1="37" y1="27" x2="43" y2="27" stroke="#444" strokeWidth="1.5" /><path d="M33 44 Q40 47 47 44" stroke="#8a6040" strokeWidth="1.5" fill="none" /><ellipse cx="40" cy="20" rx="17" ry="8" fill="#1a1a1a" /></svg>
  },
  {
    id: 'morpheus', name: '각성의 안내자', movie: '매트릭스', color: '#8866cc',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="15" y="52" width="50" height="22" rx="4" fill="#111" /><ellipse cx="40" cy="36" rx="16" ry="17" fill="#7a5a3a" /><ellipse cx="31" cy="33" rx="7" ry="4.5" fill="#0a0a0a" stroke="#888" strokeWidth="1.5" /><ellipse cx="49" cy="33" rx="7" ry="4.5" fill="#0a0a0a" stroke="#888" strokeWidth="1.5" /><line x1="38" y1="33" x2="42" y2="33" stroke="#888" strokeWidth="1.5" /><path d="M33 45 Q40 49 47 45" stroke="#4a3020" strokeWidth="2" fill="none" /><ellipse cx="40" cy="21" rx="16" ry="9" fill="#5a3a1a" /><ellipse cx="28" cy="64" rx="4" ry="2.5" fill="#dd2222" /><ellipse cx="52" cy="64" rx="4" ry="2.5" fill="#2244cc" /></svg>
  },
  {
    id: 'pennywise', name: '공포먹는 삐에로', movie: '그것', color: '#e07020',
    svg: <svg viewBox="0 0 80 80" fill="none"><ellipse cx="40" cy="68" rx="22" ry="10" fill="#f0f0f0" /><circle cx="28" cy="64" r="4" fill="#dd4444" /><circle cx="40" cy="66" r="4" fill="#dd4444" /><circle cx="52" cy="64" r="4" fill="#dd4444" /><ellipse cx="40" cy="36" rx="18" ry="19" fill="#f5f0e8" /><ellipse cx="12" cy="26" rx="7" ry="10" fill="#dd6600" transform="rotate(-20 12 26)" /><ellipse cx="68" cy="26" rx="7" ry="10" fill="#dd6600" transform="rotate(20 68 26)" /><ellipse cx="31" cy="31" rx="5.5" ry="5.5" fill="#f5dd44" /><ellipse cx="49" cy="31" rx="5.5" ry="5.5" fill="#f5dd44" /><ellipse cx="31" cy="31" rx="3" ry="3.5" fill="#1a1a1a" /><ellipse cx="49" cy="31" rx="3" ry="3.5" fill="#1a1a1a" /><ellipse cx="40" cy="39" rx="4.5" ry="3.5" fill="#dd2222" /><path d="M24 46 Q28 51 40 53 Q52 51 56 46" stroke="#cc1111" strokeWidth="2.5" fill="none" /></svg>
  },
  {
    id: 'predator', name: '외계 포식자', movie: '프레데터', color: '#6a9a3a',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="16" y="52" width="48" height="22" rx="4" fill="#5a7a3a" /><ellipse cx="40" cy="36" rx="17" ry="18" fill="#6a8a4a" />{[-16, -8, 0, 8, 16].map((dx, i) => (<line key={i} x1={40 + dx} y1="20" x2={40 + dx * 1.5} y2="8" stroke="#4a6a2a" strokeWidth="3" strokeLinecap="round" />))}<ellipse cx="32" cy="32" rx="4" ry="3" fill="#aadd00" /><ellipse cx="48" cy="32" rx="4" ry="3" fill="#aadd00" /><ellipse cx="32" cy="32" rx="2" ry="2" fill="#88bb00" /><ellipse cx="48" cy="32" rx="2" ry="2" fill="#88bb00" /><path d="M30 43 L33 50 L36 43 L40 50 L44 43 L47 50 L50 43" stroke="#3a5a1a" strokeWidth="1.5" fill="none" /></svg>
  },
  {
    id: 'sparrow', name: '불멸의 해적', movie: '캐리비안의 해적', color: '#8a5a2a',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="18" y="52" width="44" height="22" rx="4" fill="#3a2a1a" /><ellipse cx="40" cy="37" rx="16" ry="17" fill="#c8906a" /><path d="M16 26 L40 8 L64 26 Z" fill="#1a1a1a" /><rect x="14" y="24" width="52" height="5" rx="2" fill="#2a2a2a" /><ellipse cx="32" cy="34" rx="4.5" ry="3.5" fill="#1a1a1a" /><ellipse cx="48" cy="34" rx="4.5" ry="3.5" fill="#1a1a1a" /><path d="M27 32 Q32 29 37 32" stroke="#1a1a1a" strokeWidth="1.5" fill="none" /><path d="M43 32 Q48 29 53 32" stroke="#1a1a1a" strokeWidth="1.5" fill="none" /><path d="M34 42 Q40 44 46 42" stroke="#5a3a1a" strokeWidth="2" fill="none" /><line x1="38" y1="43" x2="38" y2="48" stroke="#5a3a1a" strokeWidth="1.5" /><line x1="42" y1="43" x2="42" y2="48" stroke="#5a3a1a" strokeWidth="1.5" /><path d="M24 26 Q40 22 56 26 Q56 30 40 32 Q24 30 24 26" fill="#cc3322" /></svg>
  },
  {
    id: 'joker', name: '혼돈의 광대', movie: '다크나이트', color: '#5533aa',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="16" y="52" width="48" height="22" rx="4" fill="#5533aa" /><ellipse cx="40" cy="36" rx="17" ry="18" fill="#f0eeea" /><ellipse cx="31" cy="32" rx="5" ry="4" fill="#1a1a1a" opacity=".8" /><ellipse cx="49" cy="32" rx="5" ry="4" fill="#1a1a1a" opacity=".8" /><path d="M28 35 Q30 40 29 43" stroke="#1a1a1a" strokeWidth="1.5" fill="none" opacity=".6" /><path d="M52 35 Q50 40 51 43" stroke="#1a1a1a" strokeWidth="1.5" fill="none" opacity=".6" /><path d="M22 44 Q27 40 31 44 Q35 48 40 46 Q45 48 49 44 Q53 40 58 44" stroke="#dd2222" strokeWidth="2.5" fill="none" /><ellipse cx="40" cy="20" rx="17" ry="10" fill="#446622" />{[28, 33, 38, 43, 48, 53].map((x, i) => (<line key={i} x1={x} y1="20" x2={x + (i % 2 === 0 ? -2 : 2)} y2="10" stroke="#335511" strokeWidth="2.5" strokeLinecap="round" />))}</svg>
  },
  {
    id: 'sadako', name: '우물 귀신', movie: '링', color: '#444',
    svg: <svg viewBox="0 0 80 80" fill="none"><rect x="18" y="48" width="44" height="28" rx="4" fill="#f0f0f0" /><ellipse cx="40" cy="36" rx="16" ry="17" fill="#f5f0e8" /><path d="M24 20 Q20 36 18 56" stroke="#1a1a1a" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M28 18 Q24 34 22 52" stroke="#1a1a1a" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M34 17 Q30 32 28 50" stroke="#1a1a1a" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M40 16 Q38 30 36 50" stroke="#1a1a1a" strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M56 20 Q60 36 62 56" stroke="#1a1a1a" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M52 18 Q56 34 58 52" stroke="#1a1a1a" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M46 17 Q50 32 52 50" stroke="#1a1a1a" strokeWidth="6" fill="none" strokeLinecap="round" /><ellipse cx="40" cy="20" rx="17" ry="11" fill="#1a1a1a" /><ellipse cx="47" cy="35" rx="3" ry="3.5" fill="#0a0a0a" /><circle cx="48" cy="34" r="1" fill="#fff" opacity=".6" /></svg>
  },
]



function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const BP = 1000
const FBW = {
  1: ['힌트가 좀 어려웠지?', '아직 힌트 4개나 남았어', '처음부터 맞추면 재미없잖아'],
  2: ['아깝다. 좀 더 생각해봐', '거의 다 왔는데!', '느낌이 왔을 것 같은데...'],
  3: ['이걸 모른다고?', '이 영화 분명 본 적 있을걸?', '이거 모르면 영화 레벨 의심'],
  4: ['이건 맞추는 사람 많던데', '자존심 안 상해?'],
  5: ['포기 포기 😮‍💨', '오늘은 이 영화가 이겼어', '모르면 넘기기'],
}
const rFB = h => { const a = FBW[h] || FBW[5]; return a[Math.floor(Math.random() * a.length)] }

function normalize(s) {

  return String(s || '')

    .toLowerCase()

    .replace(/[\s:!"',.·~…()\[\]/\\-_]/g, '')

}
function lev(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0))
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
  return dp[m][n]
}
function isCorrect(inp, title, answers = []) {
  const a = normalize(inp)
  for (const c of [title, ...answers]) {
    const b = normalize(c)
    // 🔥 1️⃣ 숫자 4자리면 완전 일치만 허용
    if (/^\d{4}$/.test(b)) {
      if (a === b) return true
      continue
    }
    // 1️⃣ 완전 일치
    if (a === b) return true
    // 2️⃣ 짧은 단어 보호
    if (b.length < 4) continue
    // 3️⃣ 오타 1개 허용
    if (a.length === b.length && lev(a, b) <= 1) {
      return true
    }
  }
  return false
}


//스피너//
function CharacterSpinner({ fadeOut }) {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const t = setInterval(() => {
      setIdx(prev => (prev + 1) % CHARS.length)
    }, 180)
    return () => clearInterval(t)
  }, [])
  const char = CHARS[idx]
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(255,255,255,0.6)',
      backdropFilter: 'blur(1.5px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 999,
      opacity: fadeOut ? 0 : 1,
      transition: 'opacity 0.5s ease'
    }}>

      <div style={{
        width: 110,
        height: 110,
        borderRadius: '50%',
        background: '#fff',
        border: '2px solid #e8e4dd',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.08)'
      }}>

        <svg viewBox="0 0 80 80" style={{ width: 90, height: 90 }}>

          {char.svg.props.children}

        </svg>

      </div>

    </div>

  )

}




async function saveLog({
  supabase,
  userId,
  charId,
  movie,
  grade,
  hintUsed,
  score,
  comboMode,
  isCorrect,
  isSkip,
  userInput,
  nickname,
  genre,
  log_type = 'play',
  quizMode, 
  gameMode
}) {

  if (!supabase) {
    alert('❌ supabase 없음')
    return
  }

  const movieId = movie?.id ?? null

  // 1️⃣ 게임 로그 저장
  return await saveOnce(supabase, userId, log_type, {

        user_id: userId,

        character_id: charId,

        movie_id: movieId,

        hint_used: hintUsed,

        score_earned: score,

        combo_mode: comboMode,

        is_correct: isCorrect,

        is_skip: isSkip || false,

        nickname: nickname,

        user_input: userInput,

        genre: genre,

        log_type: log_type,

        mode: quizMode, 

        game_mode: gameMode ?? null

      })

}





async function getProfileStats(supabase, userId) {
  for (let attempt = 0; ; attempt++) {
    try { return await readProfileStats(supabase, userId) }
    catch (error) {
      if (!networkFailed() || attempt >= 1) throw error
      const deadline = Date.now() + 30000
      while (networkFailed() && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 500))
      if (networkFailed()) throw error
    }
  }
}

async function readProfileStats(supabase, userId) {
  const { data, error } = await safeQuery(
    supabase.rpc('cineclue_profile_stats_v2', { p_user_id: String(userId) }),
    'load profile stats'
  )
  if (error) throw error
  if (!data || !Array.isArray(data.genreStats)) {
    throw new Error('Invalid profile stats response')
  }
  return data
}


async function loadRanking({ supabase }) {
  const result = await safeQuery(
    supabase
      .from('characters')
      .select('id, auth_user_id, char_id, nickname, score, max_streak')
      .not('score', 'is', null)
      .order('score', { ascending: false }),
    'load ranking'
  )


  const { data = [] } = result

  return data.map((d, index) => ({
    user_id: d.auth_user_id,
    character_id: d.char_id,
    score: d.score || 0,
    max_streak: d.max_streak || 0,
    nickname: d.nickname,
    rank: index + 1
  }))
}






function CharAvatar({ charId, size = 40, innerScale = 1 }) {

  const c = CHARS.find(x => x.id === charId)

  if (!c) return <div style={{

    width: size,

    height: size,

    borderRadius: '50%',

    background: '#f0eeea',

    border: '1.5px solid #e0dcd4'

  }} />

  return (

    <div style={{

      width: size,

      height: size,

      borderRadius: '50%',

      background: '#f5f3ef',

      border: '1.5px solid #e8e4dd',

      display: 'flex',

      alignItems: 'center',

      justifyContent: 'center',

      overflow: 'hidden',

      flexShrink: 0

    }}>

      <svg

        viewBox="0 0 80 80"

        fill="none"

        style={{

          width: size * innerScale,

          height: size * innerScale

        }}

      >

        {c.svg.props.children}

      </svg>

    </div>

  )

}



function AppLayout({ children }) {
  return (
    <div style={{
      minHeight: '100dvh',
      background: '#f5f3ef',
      display: 'flex',
      justifyContent: 'center'
    }}>
      <div style={{
        width: '100%',
        maxWidth: 480,
        background: '#fff',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {children}
      </div>
    </div>
  )
}



//=====================================================================================================================================

//공통함수 만들기
//1️⃣ timeout wrapper
async function withTimeout(
  promise,
  label = 'request',
  ms = 10000
) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(
          new Error(`${label} timeout`)
        ),
        ms
      )
    )
  ])
}


//2️⃣ safe query wrapper
async function safeQuery(promise, label = 'query') {
  try {
    const result = await withTimeout(
      promise,
      label,
      5000
    )

    if (result.error) {
      console.error(
        `${label} error`,
        result.error
      )
      return {
        data: [],
        error: result.error
      }
    }

    return {

      ...result,

      data: result.data ?? []

    }

  } catch (e) {
    if (String(e?.message || "").endsWith(" timeout")) markNetworkFailure()
    return {
      data: [],
      error: e
    }
  }
}


//3️⃣ reconnect helper
async function recoverConnection() {
  try {
    const {
      data: { session }
    } = await supabase.auth.getSession()
    return !!session
  } catch (e) {
    console.error(
      'recoverConnection failed',
      e
    )
    return false
  }
}



function NetworkErrorGhostSvg() {
  const [dots, setDots] = useState('.')

  useEffect(() => {
    const seq = ['.', '..', '...']
    let idx = 0

    const timer = setInterval(() => {
      idx = (idx + 1) % seq.length
      setDots(seq[idx])
    }, 450)

    return () => clearInterval(timer)
  }, [])

  return (
    <svg
      viewBox="0 -25 320 285"
      className="network-error-image"
      role="img"
      aria-label="네트워크 오류"
    >
      <ellipse cx="160" cy="224" rx="62" ry="10" fill="#eeeeee" />

      {/* body */}
      <rect x="112" y="128" width="96" height="88" rx="22" fill="#f4f4f4" />
      <ellipse cx="160" cy="132" rx="42" ry="46" fill="#f7f7f7" />

      {/* hair */}
      <path d="M105 78 C115 42 145 35 166 42 C198 50 210 82 212 135 C214 170 207 199 198 205 C188 212 184 194 184 174 C178 198 166 206 160 191 C154 211 137 205 138 176 C132 198 116 207 110 195 C101 179 98 111 105 78Z" fill="#171717" />
      <path d="M140 70 C132 102 127 143 126 180" stroke="#101010" strokeWidth="10" strokeLinecap="round" />
      <path d="M160 62 C154 101 151 145 150 186" stroke="#101010" strokeWidth="9" strokeLinecap="round" />
      <path d="M184 72 C190 108 194 147 195 182" stroke="#101010" strokeWidth="10" strokeLinecap="round" />

      {/* face gap + eye */}
      <path d="M162 112 L184 116 L178 166 L158 166 Z" fill="#f7f7f7" />
      <ellipse cx="176" cy="126" rx="5" ry="7" fill="#111" />
      <circle cx="178" cy="123" r="1.5" fill="#fff" />

      {/* hands + phone */}
      <circle cx="132" cy="180" r="16" fill="#f7f7f7" />
      <circle cx="188" cy="180" r="16" fill="#f7f7f7" />
      <rect x="143" y="156" width="34" height="48" rx="6" fill="#333" />
      <circle cx="151" cy="164" r="3" fill="#777" />

      {/* speech bubble */}
      <path d="M203 34 H270 Q288 34 288 52 V91 Q288 109 270 109 H232 L211 128 L217 109 H203 Q185 109 185 91 V52 Q185 34 203 34Z" fill="#fffdf9" stroke="#e5ded5" strokeWidth="3" />

      {/* animated dots */}
      <text
        x="239"
        y="70"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="34"
        fontWeight="700"
        fill="#8d8d8d"
        letterSpacing="3"
      >
        {dots}
      </text>
      {/* floating wifi-off */}
      <g transform="translate(118 -10)">
        <path
          d="M18 20 Q40 2 62 20"
          fill="none"
          stroke="#a6a6a6"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M25 28 Q40 16 55 28"
          fill="none"
          stroke="#a6a6a6"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle
          cx="40"
          cy="38"
          r="3.5"
          fill="#000000"
        />
        <line
          x1="18"
          y1="50"
          x2="63"
          y2="0"
          stroke="#888"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}



function NetworkErrorScreen({ onRetry, retryCount, onHome })  {

  const retryMessages = [
    '네트워크가 연결되면 다시 만나요',
    '네트워크 연결을 확인해봐요',
    '네트워크를 먼저 체크해 주세요'
  ] 

  const [dots, setDots] = useState('.')

  useEffect(() => {
    const seq = ['.', '..', '...']
    let idx = 0

    const timer = setInterval(() => {
      idx = (idx + 1) % seq.length
      setDots(seq[idx])
    }, 550)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="network-error-screen">
      <div className="network-error-image-wrap">
        <svg viewBox="0 0 300 420" role="img" aria-label="네트워크 오류" className="network-error-image" xmlns="http://www.w3.org/2000/svg">
          <g fill="none" stroke="#171717" strokeWidth="11"><path d="M105 49 Q150 9 195 49 M119 65 Q150 37 181 65 M134 81 Q150 67 166 81"/><path d="M110 20 L190 108" stroke="#fff" strokeWidth="17"/><path d="M110 20 L190 108"/></g>
          <ellipse cx="150" cy="389" rx="132" ry="17" fill="#eee"/>
          <path d="M53 348 Q48 280 72 204 Q95 145 150 145 Q222 145 244 225 L250 354 Q248 392 150 393 Q52 391 53 348" fill="#f2f2f2"/>
          <path d="M36 342 L48 218 Q57 120 150 120 Q240 120 252 219 L267 343 Q270 370 253 360 L232 321 Q221 356 208 328 L184 220 L167 224 L156 316 Q145 342 134 313 L132 220 L118 217 L106 324 Q95 350 82 327 L64 359 Q36 375 36 342" fill="#202020"/>
          <ellipse cx="181" cy="254" rx="14" ry="16" fill="#222"/><circle cx="185" cy="258" r="5" fill="#fff"/>
          <rect x="128" y="294" width="65" height="79" rx="10" fill="#333"/><circle cx="142" cy="309" r="5" fill="#777"/>
          <ellipse cx="119" cy="353" rx="23" ry="20" fill="#f5f5f5"/><ellipse cx="200" cy="353" rx="23" ry="20" fill="#f5f5f5"/>
        </svg>

        <span className="network-error-bubble-dots">
          {dots}
        </span>
      </div>

      <p className="network-error-title">
        통신이 안 되는 것 같아요
      </p>

      <p className="network-error-desc">
        {retryMessages[Math.min(retryCount, retryMessages.length - 1)]}
      </p>

      <button onClick={onRetry} className="network-error-button">
        다시 시도
      </button>
      {onHome && <button className="network-error-button" style={{marginTop:12}} onClick={onHome}>연결 복구 후 홈으로</button>}
    </div>
  )
}




//=====================================================================================================================================



export default function CineClue() {
  if (!Capacitor.isNativePlatform()) {
    return <CineClueGame />
  }

  return (
    <AppVersionGate>
      <CineClueGame />
    </AppVersionGate>
  )
}

function CineClueGame() {
  const nativeRecord = useNativeRecordBackup()
  // Local web test only; production recovery UI is not enabled yet.
  const [sessionBlocked, setSessionBlocked] = useState(false)
  const [authConnectionLost, setAuthConnectionLost] = useState(false)
  const AUTH_OWNER_KEY = 'cineclue_auth_owner'
  const [recoveryBusy, setRecoveryBusy] = useState(false)
  const [newGameConfirm, setNewGameConfirm] = useState(false)
  const recoveryLock = useRef(false)

  useEffect(() => {
    if (!authConnectionLost && !sessionBlocked) return

    const owner = localStorage.getItem(AUTH_OWNER_KEY)
    if (!owner) return

    void pausePendingWrites(owner).catch(error => {
      console.warn('Pending writes pause failed:', error)
    })
  }, [authConnectionLost, sessionBlocked])
  const recoveryMarker = 'cineclue_blocked_recovery_test'
  const localRecovery = () => !Capacitor.isNativePlatform() && ['localhost','127.0.0.1','[::1]'].includes(window.location.hostname)
  const clearRecoverySnapshot = () => {
    for (const key of ['cineclue_session','cineclue_current_session','cineclue_app_snapshot']) localStorage.removeItem(key)
  }
  async function retryAuthConnection() {
    if (recoveryLock.current || nativeRecord.isBusy()) return
    recoveryLock.current = true
    setRecoveryBusy(true)

    try {
      const owner = localStorage.getItem(AUTH_OWNER_KEY)
      if (!owner) throw new Error('기존 계정을 확인할 수 없습니다.')

      const {data, error} = await supabase.auth.getUser()
      console.warn('[AUTH QA]', JSON.stringify({
        owner,
        actualUser: data?.user?.id ?? null,
        errorMessage: error?.message ?? null,
        errorCode: error?.code ?? null,
        errorStatus: error?.status ?? null
      }))
      if (error || data?.user?.id !== owner) {
        throw new Error('기존 계정의 연결을 확인하지 못했습니다.')
      }

      const check = await supabase.rpc('cineclue_check_session')
      if (check.error) throw check.error

      if (check.data === false) {
        setSessionBlocked(true)
        return
      }

      if (check.data !== true) {
        throw new Error('인증 상태를 확인하지 못했습니다.')
      }

      await pausePendingWrites(owner)
      resumePendingWrites(owner)
      await restorePendingWrites(supabase, owner)

      clearRecoverySnapshot()
      window.location.reload()
    } catch(e) {
      const owner = localStorage.getItem(AUTH_OWNER_KEY)
      if (owner) await pausePendingWrites(owner)

      alert('연결을 복구하지 못했습니다. 잠시 후 다시 시도해 주세요.')
      console.warn('Auth recovery failed:', e)
    } finally {
      recoveryLock.current = false
      setRecoveryBusy(false)
    }
  }

  async function recoverBlockedSession() {
    if (recoveryLock.current || !localRecovery()) return
    recoveryLock.current = true; setRecoveryBusy(true)
    try {
      const {data,error} = await supabase.auth.getUser()
      if (error || !LINK_TEST_USERS.includes(data?.user?.id)) throw error || new Error('테스트 계정이 아닙니다.')
      sessionStorage.setItem(recoveryMarker, data.user.id)
      const result = await getRestoreTestClient().auth.signInWithOAuth({provider:testProvider(data.user.id),options:{redirectTo:window.location.origin+'/',skipBrowserRedirect:true,queryParams:testProvider(data.user.id)==='google'?{prompt:'select_account'}:{}}})
      if (result.error || !result.data?.url) throw result.error || new Error('인증 URL 없음')
      window.location.assign(result.data.url)
    } catch(e) { sessionStorage.removeItem(recoveryMarker); alert(e.message); recoveryLock.current=false; setRecoveryBusy(false) }
  }
  async function startBlockedNewGame() {
    if (recoveryLock.current || (!localRecovery() && !Capacitor.isNativePlatform())) return
    recoveryLock.current=true; setRecoveryBusy(true)
    try {
      const {data,error} = await supabase.auth.getUser()
      if (error || (!data?.user || (!Capacitor.isNativePlatform() && !LINK_TEST_USERS.includes(data.user.id)))) throw error || new Error('테스트 계정이 아닙니다.')
      const check = await supabase.rpc('cineclue_check_session')
      if (check.error || check.data !== false) throw check.error || new Error('비활성 세션이 아닙니다.')
      const result = await supabase.auth.signOut({scope:'local'})
      if (result.error) throw result.error
      localStorage.removeItem(AUTH_OWNER_KEY)
      clearRecoverySnapshot()
      window.location.reload()
    } catch(e) { alert(e.message); recoveryLock.current=false; setRecoveryBusy(false) }
  }
  useEffect(() => {
    if (!localRecovery() || !LINK_TEST_USERS.includes(sessionStorage.getItem(recoveryMarker))) return
    const url = new URL(window.location.href)
    const code = url.searchParams.get('code')
    if (!code && !url.searchParams.has('error') && !url.searchParams.has('error_code')) return
    if (recoveryLock.current) return
    recoveryLock.current=true; setRecoveryBusy(true); setSessionBlocked(true)
    const targetId=sessionStorage.getItem(recoveryMarker)
    sessionStorage.removeItem(recoveryMarker)
    async function finish() {
      const isolated=getRestoreTestClient()
      let switched=false
      try {
        const current=await supabase.auth.getUser()
        if (current.error || current.data?.user?.id!==targetId || !code) throw new Error('인증이 취소되었거나 계정이 변경되었습니다.')
        const {data,error}=await isolated.auth.exchangeCodeForSession(code)
        if (error || data?.user?.id!==targetId || data.user.is_anonymous) throw error || new Error('지정된 SNS 계정이 아닙니다.')
        const profile=await isolated.from('characters').select('nickname,score').eq('auth_user_id',targetId).single()
        if (profile.error) throw profile.error
        if (!window.confirm(`기존 게임 기록\n닉네임: ${profile.data.nickname}\n점수: ${profile.data.score}점\n\n불러오시겠습니까?`)) return
        const activation=await isolated.rpc('cineclue_activate_session')
        if (activation.error || activation.data!==true) throw activation.error || new Error('활성 세션 등록 실패')
        const result=await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token})
        if (result.error) throw result.error
        clearRecoverySnapshot(); switched=true
      } catch(e) { alert('기록 불러오기 실패: '+e.message) }
      finally {
        sessionStorage.removeItem('cineclue-restore-test-auth')
        sessionStorage.removeItem('cineclue-restore-test-auth-code-verifier')
        for (const key of ['code','error','error_code','error_description']) url.searchParams.delete(key)
        window.history.replaceState(null,'',url.pathname+url.search+url.hash)
        recoveryLock.current=false; setRecoveryBusy(false)
        if (switched) window.location.reload()
      }
    }
    void finish()
  }, [])
  useEffect(() => {
    if (!localRecovery() && !Capacitor.isNativePlatform()) return
    let disposed=false, checking=false
    async function check() {
      if (disposed || checking || recoveryLock.current || nativeRecord.isBusy()) return
      checking=true
      try {
        const {data}=await supabase.auth.getSession()
        if (!data?.session?.user) {
          if (!disposed && !nativeRecord.isBusy() && localStorage.getItem(AUTH_OWNER_KEY)) {
            setAuthConnectionLost(true)
          }
          return
        }
        if (disposed || recoveryLock.current || nativeRecord.isBusy()) return

        const owner = localStorage.getItem(AUTH_OWNER_KEY)
        if (owner && data.session.user.id !== owner) {
          setAuthConnectionLost(true)
          return
        }

        if (!Capacitor.isNativePlatform() && !LINK_TEST_USERS.includes(data.session.user.id)) return
        const result=await supabase.rpc('cineclue_check_session')
        if (!disposed && !recoveryLock.current && !nativeRecord.isBusy() && !result.error && result.data===false) setSessionBlocked(true)
      } catch(e) { console.warn('Session check:',e) }
      finally { checking=false }
    }
    const timer=setInterval(check,5000)
    window.addEventListener('focus',check)
    window.addEventListener('cineclue-auth-recheck',check)
    void check()
    return ()=>{
      disposed=true
      clearInterval(timer)
      window.removeEventListener('focus',check)
      window.removeEventListener('cineclue-auth-recheck',check)
    }
  }, [])

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return
    document.documentElement.classList.add('native-android')
    return () => document.documentElement.classList.remove('native-android')
  }, [])

  // iOS AdMob SDK 초기화

useEffect(() => {

  if (Capacitor.getPlatform() !== 'ios') return

  AdMob.initialize()

    .then(() => {

      console.log('[AdMob iOS] 초기화 성공')

    })

    .catch(error => {

      console.error('[AdMob iOS] 초기화 실패', error?.message)

    })

}, [])
  const [developerOpen, setDeveloperOpen] = useState(false)

const [retryCount, setRetryCount] = useState(0)
const [hasNetworkError, setHasNetworkError] = useState(false)
const [networkSince, setNetworkSince] = useState(null)
const [networkLong, setNetworkLong] = useState(false)
const networkWatcher = useRef(null)
const homeAfterRecovery = useRef(false)
const networkBlocked = networkSince !== null || authConnectionLost || sessionBlocked
const [isSubmitting, setIsSubmitting] = useState(false)
const submitLock = useRef(false)
const clockHold = useRef(null)
useEffect(() => {
  const watcher = watchNetwork({url: SUPABASE_URL, key: SUPABASE_KEY, onChange: value => { setNetworkSince(value); if (value === null && homeAfterRecovery.current) { homeAfterRecovery.current = false; localStorage.removeItem("cineclue_app_snapshot"); localStorage.removeItem("cineclue_current_session"); window.location.reload() } }})
  networkWatcher.current = watcher
  return () => { watcher.dispose(); networkWatcher.current = null; setNetworkAudioPaused(false) }
}, [])
useEffect(() => {
  setNetworkAudioPaused(networkBlocked)
  setNetworkLong(false)
  if (networkSince === null) return
  const timeout = setTimeout(() => setNetworkLong(true), Math.max(0, 30000 - (Date.now() - networkSince)))
  return () => clearTimeout(timeout)
}, [networkBlocked, networkSince])


  const infoBox = {
    background: '#fff',
    border: '1px solid #e8e4dd',
    borderRadius: 12,
    padding: '10px 12px'
  }

  const label = {
    fontSize: '0.65rem',
    color: '#aaa',
    marginBottom: 4
  }

  const value = {
    fontSize: '0.9rem',
    fontWeight: 700,
    color: '#fff'
  }

  async function fetchAllMovies() {
    const all = []
    const pageSize = 1000
    let from = 0

    while (true) {
      const { data = [] } = await safeQuery(

        supabase

          .from('movies')

          .select('id, title')

          .range(

            from,

            from + pageSize - 1

          ),

        `fetch all movies ${from}`

      )

      if (data.length === 0) break

      all.push(...data)
      if (data.length < pageSize) break
      from += pageSize
    }
    return all
  }


  const MODES = [
    { key: '2020s', label: '2020년대', type: 'era', image: '/mode/20s.webp' },
    { key: '2010s', label: '2010년대', type: 'era', image: '/mode/10s.webp' },
    { key: '2000s', label: '2000년대', type: 'era', image: '/mode/00s.webp' },
    { key: '1990s', label: '1990년대', type: 'era', image: '/mode/90s.webp' },
    { key: 'old', label: 'CLASSIC MOVIES', type: 'era', image: '/mode/old.webp' },
    { key: 'all', label: 'ALL MOVIES', type: 'era', image: '/mode/all.webp' },
    { key: 'action', label: '액션 클럽', type: 'theme', image: '/mode/action.webp' },
    { key: 'romance', label: '로맨틱 아일랜드', type: 'theme', image: '/mode/romance.webp' },
    { key: 'comedy', label: '코메디 중독', type: 'theme', image: '/mode/comedy.webp' },
    { key: 'horror', label: '호러파티', type: 'theme', image: '/mode/horror.webp' },
    { key: 'hk', label: '아시아영화 매니아', type: 'theme', image: '/mode/hk.webp' },
    { key: 'sf', label: 'SF환상특급', type: 'theme', image: '/mode/sf.webp' },
    { key: 'kr', label: '한국영화 따라잡기', type: 'theme', image: '/mode/kr.webp' },
    { key: 'anime', label: '오로지 애니', type: 'theme', image: '/mode/anime.webp' },
    { key: 'thriller', label: '미스테리&스릴러', type: 'theme', image: '/mode/thriller.webp' }
  ]

  const MODE_IMAGES = [
    '/mode/20s.webp',
    '/mode/10s.webp',
    '/mode/00s.webp',
    '/mode/90s.webp',
    '/mode/old.webp',
    '/mode/all.webp',
    '/mode/romance.webp',
    '/mode/action.webp',
    '/mode/comedy.webp',
    '/mode/horror.webp',
    '/mode/hk.webp',
    '/mode/sf.webp',
    '/mode/kr.webp',
    '/mode/anime.webp',
    '/mode/thriller.webp'
  ]


  const TMDB_GENRE_MAP = {
    '애니메이션': [16],
    'SF': [878],
    'SF공포': [878, 27],
    'SF액션': [878, 28],
    '판타지': [14],
    '판타지액션': [14, 28],
    '공포': [27],
    '미스터리/스릴러': [9648, 53],
    '액션': [28],
    '코미디': [35],
    '로맨스': [10749],
    '드라마': [18]
  }



  const TMDB_KEY = process.env.NEXT_PUBLIC_TMDB_KEY
  const KMDB_KEY = process.env.NEXT_PUBLIC_KMDB_KEY

  const [showRecommendCard, setShowRecommendCard]
    = useState(false)
  const [recommendCard, setRecommendCard]
    = useState(null)
  const [showMovieCard, setShowMovieCard]
    = useState(false)
  const [movieCard, setMovieCard]
    = useState(null)
  const [movieCardFlipped, setMovieCardFlipped]
    = useState(false)



  const [showLogin, setShowLogin] = useState(false)
  const [authUser, setAuthUser] = useState(null)
  // 자동 익명 인증 중복 실행 방지
  const isEnteringRef = useRef(false)
  const [isEntering, setIsEntering] = useState(false)
  const modePreloadRef = useRef(null)
  const [introProgress, setIntroProgress] = useState(0)
  const [introReady, setIntroReady] = useState(false)
  const introRunRef = useRef(false)
  const entryErrorRef = useRef(false)


  function isNativeApp() {

  return (

    typeof window !== 'undefined' &&

    window.Capacitor?.isNativePlatform?.()

  )

}

function blockWebLogin() {

  if (!isNativeApp()) {
    return true

  }

  return false

}

const ACCOUNT_MERGE_KEY = 'cineclue_account_merge_token'

const oauthCallbackRef = useRef(false)

// SNS 로그인 비활성화 시 기존 OAuth 관련 저장값 정리

useEffect(() => {

  if (ENABLE_SOCIAL_LOGIN) return

  localStorage.removeItem(ACCOUNT_MERGE_KEY)

  localStorage.removeItem('cineclue_oauth_start')

  oauthCallbackRef.current = false

}, [])

function cancelOAuthLogin() {

  localStorage.removeItem(ACCOUNT_MERGE_KEY)

  localStorage.removeItem('cineclue_oauth_start')

  localStorage.removeItem('cineclue_session')

  setIsRestoring(false)

  setShowLogin(false)

}

// 소셜 로그인 전 익명 계정 통합 토큰 발급
async function prepareAccountMerge() {
  if (!ENABLE_SOCIAL_LOGIN) return
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  const user = data?.session?.user

  if (!user?.is_anonymous) return

  // 이전 로그인 시도에서 남은 토큰 제거
  localStorage.removeItem(ACCOUNT_MERGE_KEY)

  // 통합할 캐릭터가 있는지 확인
  const { data: character, error: characterError } =
    await supabase
      .from('characters')
      .select('id')
      .eq('auth_user_id', user.id)
      .maybeSingle()

  if (characterError) throw characterError

  // 캐릭터가 없으면 일반 소셜 로그인 진행
  if (!character) return

  const { data: token, error: mergeError } =
    await supabase.rpc('prepare_account_merge')

  if (mergeError) throw mergeError

  if (!token) {
    throw new Error('Merge token missing')
  }

  localStorage.setItem(ACCOUNT_MERGE_KEY, token)
}

// 소셜 로그인 성공 후 계정 통합
const accountMergePromiseRef = useRef(null)

async function completeAccountMerge(user) {
  if (!ENABLE_SOCIAL_LOGIN) return null
  if (!user || user.is_anonymous) return null

  const token = localStorage.getItem(ACCOUNT_MERGE_KEY)

  if (!token) return null

  if (accountMergePromiseRef.current) {
    return await accountMergePromiseRef.current
  }

  accountMergePromiseRef.current = (async () => {

    let data = null
    let lastError = null

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const result = await supabase.rpc(
          'complete_account_merge',
          { p_token: token }
        )

        if (result.error) throw result.error

        if (!result.data?.success) {
          throw new Error('Account merge failed')
        }

        data = result.data
        lastError = null
        break

      } catch (e) {
        lastError = e

        console.warn(
          `[Account Merge] 시도 ${attempt + 1}/3 실패`,
          e
        )

        // DB에서 반환한 명시적인 통합 오류는 재시도하지 않음
        if (e?.code === 'P0001') break

        if (attempt < 2) {
          await new Promise(resolve =>
            setTimeout(resolve, 1000 * (attempt + 1))
          )
        }
      }
    }

    if (lastError) throw lastError

    if (!data?.success) {
      throw new Error('Account merge failed')
}

    localStorage.removeItem(ACCOUNT_MERGE_KEY)
    localStorage.removeItem('cineclue_session')
    localStorage.removeItem('cineclue_current_session')
    localStorage.removeItem('cineclue_app_snapshot')
      // 이전 계정의 프로필 정보 초기화
      setProfileUser(null)
      setProfileStats(null)
      setCollectionTargetUserId(null)
      setSelChar(null)
      setTempChar(null)
      setNickname('')

      setRanking([])

      // 이전 계정의 게임 데이터 초기화

      setUsers([])

      setScore(0)

      setRoundStartScore(0)

      setDisplayScore(0)

      setResults([])

      setComboStreak(0)

      setCrazyStreak(0)

      setMode(null)

      setPool([])

      setQi(0)

      setSh(1)

      answerDifficultyRequestRef.current = null

      setAnswerDifficulty(null)

      setAnswered(false)

      resultSavedRef.current = false
      // 통합된 계정으로 다시 게임 진입
      setScreen('intro')
      setIntroAnimationDone(true)
    return data
  })()

  try {
    return await accountMergePromiseRef.current
  } finally {
    accountMergePromiseRef.current = null
  }
}

  const loginGoogle = async () => {
    if (!ENABLE_SOCIAL_LOGIN) return
    oauthCallbackRef.current = false
    try {
      await prepareAccountMerge()
    } catch (e) {
      console.error('prepare account merge failed', e)
      showAppToast('계정 연동 준비에 실패했습니다.')
      return
    }

    setShowLogin(false)

    localStorage.setItem(
      'cineclue_oauth_start',
      'true'
    )
    localStorage.setItem('cineclue_intro_done', 'true')
    setIntroAnimationDone(true)
    saveCurrentSession({
      screen,
      selChar
    })
    const isNativeApp =
      window.Capacitor?.isNativePlatform?.()

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: isNativeApp
        ? {
            redirectTo: 'com.cineclue.app://auth',
            skipBrowserRedirect: true
          }
        : {
            redirectTo: window.location.origin
          }
    })
    if (error) {
      console.error('google oauth login error', error)
      localStorage.removeItem(ACCOUNT_MERGE_KEY)
      localStorage.removeItem('cineclue_oauth_start')
      setIsRestoring(false)
      showAppToast('로그인에 실패했습니다.')
      return
    }
    if (isNativeApp && data?.url) {
      await Browser.open({
        url: data.url
      })
    }
  }

  const loginKakao = async () => {
    if (!ENABLE_SOCIAL_LOGIN) return
    oauthCallbackRef.current = false
    try {
      await prepareAccountMerge()
    } catch (e) {
      console.error('prepare account merge failed', e)
      showAppToast('계정 연동 준비에 실패했습니다.')
      return
    }

    setShowLogin(false)

    localStorage.setItem(
      'cineclue_oauth_start',
      'true'
    )
    localStorage.setItem('cineclue_intro_done', 'true')
    setIntroAnimationDone(true)
    saveCurrentSession({
      screen,
      selChar
    })

    const isNativeApp =
    window.Capacitor?.isNativePlatform?.()

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'kakao',
      options: isNativeApp
      ? {
          redirectTo: 'com.cineclue.app://auth',
          skipBrowserRedirect: true
        }
      : {
          redirectTo: window.location.origin
        }
    })

    if (error) {

      console.error('kakao oauth login error', error)

      localStorage.removeItem(ACCOUNT_MERGE_KEY)

      localStorage.removeItem('cineclue_oauth_start')

      setIsRestoring(false)

      showAppToast('로그인에 실패했습니다.')

      return

    }
    if (isNativeApp && data?.url) {
      await Browser.open({
        url: data.url
      })
    }
  }

  const isGuestLocked = () => false
  const isGuestLockedChar = () => false

  const menuItems = [

    '소개',

    '게임 규칙',

    '이메일',

    '개인정보 처리방침',

    '영화데이터 사용안내',

    '신고하기',

    '설정',

    '버전정보',
  ]

  const logout = async () => {

  if (!ENABLE_SOCIAL_LOGIN) return

  isLoggingOutRef.current = true
    setIsLoggingOut(true)

    try {
        await supabase.auth.signOut()
      } catch (e) {
        console.error('logout failed', e)
      }

      setAuthUser(null)
      setUsers([])
      setPosterCount(0)


      // 이전 계정의 게임 데이터 초기화

      setScore(0)

      setRoundStartScore(0)

      setDisplayScore(0)

      setResults([])

      setComboStreak(0)

      setCrazyStreak(0)

      setMode(null)

      setPool([])

      setQi(0)

      setSh(1)

      answerDifficultyRequestRef.current = null

      setAnswerDifficulty(null)

      setAnswered(false)

      setRanking([])

      resultSavedRef.current = false
      setSelChar(null)
      setTempChar(null)
      setNickname('')
      setScreen('intro')
      setShowLogin(false)
      setShowNameModal(false)
      setShowMergeModal(false)
      setProfileUser(null)
      setProfileStats(null)
      setCollectionTargetUserId(null)

      isPausedRef.current = false
      setIsRestoring(false)
      localStorage.removeItem(ACCOUNT_MERGE_KEY)
      localStorage.removeItem('cineclue_oauth_start')
      localStorage.removeItem('cineclue_session')
      localStorage.removeItem('cineclue_current_session')
      localStorage.removeItem('cineclue_app_snapshot')
      localStorage.removeItem('cineclue_intro_done')
      setIntroAnimationDone(false)

      sessionStorage.clear()

      setTimeout(() => {
        isLoggingOutRef.current = false
        setIsLoggingOut(false)
      }, 500)
  }

  const [isPreparingAd, setIsPreparingAd] = useState(false)
  const [isPreparingLifeAd, setIsPreparingLifeAd] = useState(false)

  const isAndroidMobileWeb = () => {

    if (typeof window === 'undefined') return false

    const ua = navigator.userAgent || ''

    const isAndroid = /Android/i.test(ua)

    const isMobile = /Mobile/i.test(ua)

    const isCapacitor = !!window.Capacitor

    return isAndroid && isMobile && !isCapacitor

  }

  const shouldUseAppGate = isAndroidMobileWeb()

  const [authChecked, setAuthChecked] = useState(false)
  const [showMergeModal, setShowMergeModal] = useState(false)

  const SNAPSHOT_KEY = 'cineclue_app_snapshot'
  const [isRestoring, setIsRestoring] = useState(false)
  const isPausedRef = useRef(false)
  const forceCharOnResumeRef = useRef(false)
  const backgroundStartedAtRef = useRef(null)
  const lifecycleRef = useRef(null)
  const nativeInactiveRef = useRef(false)
  const [resumePending, setResumePending] = useState(false)
  const [resumeNotice, setResumeNotice] = useState(false)
  const BACKGROUND_LIMIT_MS = 60000

  function saveCurrentSession({
    screen,
    selChar
  }) {
    localStorage.setItem(
      'cineclue_session',
      JSON.stringify({
        screen,
        selChar
      })
    )
  }

  function saveAppSnapshot() {
  const snapshot = {
    screen: screen === 'quiz' ? 'grade' : screen === 'videoShop' ? 'grade' : screen,
    selChar,
    users,
    selGrade,
    pool,
    qi,
    sh,
    score,
    answered,
    fb,
    fbt,
    input,
    mode,
    comboStreak,
    crazyStreak,
    roundStartScore,
    results,
    perfectReward,
    quizMode,
    choices,
    progress,
    buttonActive,
    timerStartedAt,
    questionReady,
    savedAt: Date.now()
  }

  localStorage.setItem(
    SNAPSHOT_KEY,
    JSON.stringify(snapshot)
  )
}

function restoreAppSnapshot(options = {}) {
  const { keepUsers = false } = options

  const saved = localStorage.getItem(SNAPSHOT_KEY)
  if (!saved) return

  try {
    const s = JSON.parse(saved)

    if (s.screen) {
      const restoreScreen =
        ['quiz', 'castingQuiz', 'char'].includes(s.screen)
          ? 'grade'
          : s.screen

      setScreen(restoreScreen)
    }
    const shouldSkipQuizRestore =
      s.screen === 'quiz' || s.screen === 'castingQuiz'
    if (s.selChar) setSelChar(s.selChar)

    if (!keepUsers && Array.isArray(s.users)) {
      setUsers(s.users)
    }
    
    if (s.selGrade) setSelGrade(s.selGrade)
    if (Array.isArray(s.pool)) setPool(s.pool)

    setQi(s.qi ?? 0)
    setSh(s.sh ?? 1)
    setScore(s.score ?? 0)
    answerDifficultyRequestRef.current = null
    setAnswerDifficulty(null)
    setAnswered(s.answered ?? false)
    setFb(s.fb ?? '')
    setFbt(s.fbt ?? '')
    setInput(s.input ?? '')
    setMode(s.mode ?? null)
    setComboStreak(s.comboStreak ?? 0)
    setCrazyStreak(s.crazyStreak ?? 0)
    setRoundStartScore(s.roundStartScore ?? 0)
    setResults(Array.isArray(s.results) ? s.results : [])
    setPerfectReward(s.screen === 'result' ? (s.perfectReward ?? null) : null)
    setQuizMode(s.quizMode ?? 'subjective')
    setChoices(Array.isArray(s.choices) ? s.choices : [])
    setProgress(s.progress ?? 0)
    setButtonActive(s.buttonActive ?? false)
    setTimerStartedAt(s.timerStartedAt ?? null)
    setQuestionReady(s.questionReady ?? false)
  } catch (e) {
    console.error('restore snapshot failed', e)
  }
}



  const [isFlashing, setIsFlashing] = useState(false)
  const inputRef = useRef(null)
  const isAdShowingRef = useRef(false)
  const [showReportToast, setShowReportToast] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsPage, setSettingsPage] = useState(null)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const [toastPosition, setToastPosition] = useState('bottom')
  const appToastTimer = useRef(null)

  useEffect(() => {
    return () => clearTimeout(appToastTimer.current)
  }, [])

  const showAppToast = (message, duration = 1600, position = 'bottom') => {
    setToastPosition(position)
    clearTimeout(appToastTimer.current)
    setToastMessage(message)
    setShowToast(true)
    appToastTimer.current = setTimeout(() => {
      setShowToast(false)
    }, duration)
  }
  const [selectedSuggestion, setSelectedSuggestion] = useState(-1)
  const [profileStats, setProfileStats] = useState(null)
  const ERA_MODES = MODES.filter(m => m.type === 'era')
  const THEME_MODES = MODES.filter(m => m.type === 'theme')
  const [screen, setScreen] = useState('intro')
  const reviewRoundCounted = useRef(false)
  const perfectRewardLock = useRef(false)
  const [perfectReward, setPerfectReward] = useState(null)
  const reviewHomePending = useRef(false)
  useEffect(() => {
    if (screen !== 'grade' || !reviewHomePending.current || networkBlocked || showSettings || settingsPage) return
    const timer = setTimeout(() => {
      if (document.hidden) return
      reviewHomePending.current = false
      void requestReviewIfEligible()
    }, 800)
    return () => clearTimeout(timer)
  }, [screen, networkBlocked, showSettings, settingsPage])
  const [launchPlatform, setLaunchPlatform] = useState(null)
  const [showAppRequired, setShowAppRequired] = useState(false)
  const requireMobileApp = () => setShowAppRequired(true)
  useEffect(() => {
    const platform = getMobileWebPlatform()
    if (!platform) return
    try {
      if (Number(localStorage.getItem('cineclue_app_prompt_until')) > Date.now()) return
    } catch {}
    setLaunchPlatform(platform)
  }, [])
  const dismissAppLaunch = () => setLaunchPlatform(null)

  const [showTrophy, setShowTrophy] = useState(false)
  useEffect(() => { if (screen !== 'grade' || !authUser) setShowTrophy(false) }, [screen, authUser?.id])

  
  const closeTrailer = () => {

  setTrailerKey(null)

  const isHorror = selGrade === 'horror' || quizMode === 'horror'

  const isSciFi = selGrade === 'sf' || quizMode === 'sf'

  if (screen === 'quiz') {

    if (mode) {

      playBgm(

        isHorror

          ? 'horror_mode_combo'

          : isSciFi

            ? 'sf_mode_combo'

            : 'comboBgm',

        0.25

      )

    } else {

      playBgm(

        isHorror ? 'horror_mode_bgm' :

        isSciFi ? 'sf_mode_bgm' :

        'mainBgm',

        0.25

      )

    }

    return

  }

  if (screen === 'result') {

    playBgm('resultBgm', 0.25)

    return

  }

  playBgm('mainBgm', 0.25)

}

  const [bgmOn, setBgmOn] = useState(true)
  const [sfxOn, setSfxOn] = useState(true)
  const [collectionNotice, setCollectionNotice] = useState(false)

  useEffect(() => {
    let bgm = true, sfx = true
    try {
      bgm = localStorage.getItem('cineclue_bgm') !== 'off'
      sfx = localStorage.getItem('cineclue_sfx') !== 'off'
    } catch (e) { console.error('settings restore', e) }
    setBgmEnabled(bgm)
    setSfxEnabled(sfx)
    setBgmOn(bgm)
    setSfxOn(sfx)
  }, [])

  function handleCollectionFailure() {
    setSharedCollection(null)
    setRankingOrigin(null)
    setCollectionTargetUserId(null)
    setScreen('grade')
    setCollectionNotice(true)
  }

  const [introAnimationDone, setIntroAnimationDone] = useState(false)

  const [selChar, setSelChar] = useState(null)
  const [users, setUsers] = useState([])
  const [resumeTick, setResumeTick] = useState(0)

  const [skipResultAnimation, setSkipResultAnimation] = useState(false)
  const [collectionReturnScreen, setCollectionReturnScreen] = useState('result')

  const [posterCount, setPosterCount] = useState(0)
  const [trophyData, setTrophyData] = useState({ userId: null, rows: [], status: 'loading' })
  const [trophyRetry, setTrophyRetry] = useState(0)
  const [trophyRedeeming, setTrophyRedeeming] = useState(false)
  const [trophyClock, setTrophyClock] = useState(Date.now())
  const answerRevealLock = useRef(false)
  const trophyRedeemLock = useRef(false)
  const [trophyWallet, setTrophyWallet] = useState({
    userId: null,
    status: 'loading',
    data: null
  })

  useEffect(() => {
    const userId = authUser?.id
    if (!Capacitor.isNativePlatform() || !userId ||
        networkBlocked ||
        !['intro', 'grade', 'result', 'quiz'].includes(screen)) return

    let active = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)

    setTrophyWallet(prev => prev.userId === userId
      ? { ...prev, status: 'loading' }
      : { userId, status: 'loading', data: null })

    async function loadWallet() {
      try {
        const { data, error } = await supabase
          .rpc('cineclue_trophy_wallet')
          .abortSignal(controller.signal)

        if (error) throw error

        if (!data ||
            !Number.isFinite(Number(data.available_trophies)) ||
            data.available_trophies == null) {
          throw new Error('Invalid trophy wallet')
        }

        if (active) {
          setTrophyWallet({
            userId,
            status: 'ready',
            data: {
              ...data,
              clock_offset_ms: Date.parse(data.server_time) - Date.now()
            }
          })
        }
      } catch (error) {
        console.error('[Trophy wallet]', error)
        if (active) {
          setTrophyWallet(prev => ({
            userId,
            status: 'error',
            data: prev.userId === userId ? prev.data : null
          }))
        }
      } finally {
        clearTimeout(timer)
      }
    }

    loadWallet()

    return () => {
      active = false
      clearTimeout(timer)
      controller.abort()
    }
  }, [authUser?.id, screen, posterCount, showTrophy, trophyRetry, networkBlocked])

  const walletReady =
    trophyWallet.userId === authUser?.id &&
    trophyWallet.status === 'ready'

  const walletData =
    trophyWallet.userId === authUser?.id
      ? trophyWallet.data
      : null

  function instantAnswerRemaining(now = Date.now()) {
    if (!Capacitor.isNativePlatform() ||
        !walletData?.instant_answer_until) return 0

    const until = Date.parse(walletData.instant_answer_until)
    const offset = Number(walletData.clock_offset_ms || 0)
    if (!Number.isFinite(until)) return 0

    return Math.max(0, Math.ceil((until - now - offset) / 1000))
  }

  const instantAnswerSeconds = instantAnswerRemaining(trophyClock)
  const instantAnswerActive = instantAnswerSeconds > 0
  const instantAnswerLabel =
    String(Math.floor(instantAnswerSeconds / 60)).padStart(2, '0') +
    ':' +
    String(instantAnswerSeconds % 60).padStart(2, '0')

  useEffect(() => {
    setTrophyClock(Date.now())
    if (!walletData?.instant_answer_until) return

    const tick = () => setTrophyClock(Date.now())
    const timer = setInterval(tick, 1000)

    document.addEventListener('visibilitychange', tick)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [walletData?.instant_answer_until, walletData?.clock_offset_ms])

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !authUser?.id) return

    const refresh = () => {
      if (document.visibilityState === 'visible') {
        setTrophyClock(Date.now())
        setTrophyRetry(v => v + 1)
      }
    }

    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [authUser?.id])

  useEffect(() => {
    const userId = authUser?.id
    if (!Capacitor.isNativePlatform() || !userId ||
        networkBlocked || !['intro', 'grade'].includes(screen)) return
    let active = true
    const controller = new AbortController()
    setTrophyData(prev => prev.userId === userId
      ? { ...prev, status: 'loading' }
      : { userId, rows: [], status: 'loading' })
    const timer = setTimeout(() => controller.abort(), 5000)
    async function loadTrophies() {
      try {
        const { data, error } = await supabase.rpc('cineclue_trophy_missions_v2').abortSignal(controller.signal)
        if (error) throw error
        if (!Array.isArray(data?.missions) || !Array.isArray(data?.unlocked_modes)) throw new Error('Invalid trophy response')
        if (active) setTrophyData({ userId, rows: data.missions, total: data.total_trophies, unlocked: data.unlocked_modes, status: 'ready' })
      } catch (error) {
        if (active) setTrophyData(prev => prev.userId === userId
          ? { ...prev, status: 'error' }
          : { userId, rows: [], status: 'error' })
      } finally { clearTimeout(timer) }
    }
    loadTrophies()
    return () => { active = false; clearTimeout(timer); controller.abort() }
  }, [authUser?.id, screen, posterCount, showTrophy, trophyRetry, networkBlocked])
  const unlockReady = trophyData.userId === authUser?.id && Array.isArray(trophyData.unlocked)
  const trophyReady = trophyData.userId === authUser?.id && trophyData.status === 'ready'
  const unlockPending = Capacitor.isNativePlatform() && !!authUser?.id && !unlockReady
  useEffect(() => {
    if (!unlockPending || networkBlocked || !['intro','grade'].includes(screen) || trophyData.status !== 'error') return
    const timer = setTimeout(() => setTrophyRetry(v => v + 1), 3000)
    return () => clearTimeout(timer)
  }, [unlockPending, networkBlocked, screen, trophyData.status])
  useEffect(() => {
    if (!Capacitor.isNativePlatform() ||
        !authUser?.id || !showTrophy ||
        networkBlocked || trophyRedeeming) return

    if (trophyWallet.status !== 'error' &&
        trophyData.status !== 'error') return

    const timer = setTimeout(() => {
      setTrophyRetry(v => v + 1)
    }, 3000)

    return () => clearTimeout(timer)
  }, [authUser?.id, showTrophy, networkBlocked,
      trophyRedeeming, trophyWallet.status,
      trophyData.status, trophyRetry])

  async function redeemTrophy(benefitType, currency = 'real') {
    if (!Capacitor.isNativePlatform()) return false
    if (!['real', 'fake'].includes(currency)) return false
    if (!authUser?.id || !walletReady ||
        trophyRedeemLock.current || networkBlocked) return false

    const userId = authUser.id
    trophyRedeemLock.current = true
    setTrophyRedeeming(true)

    try {
      const result = await saveOnce(
        supabase,
        userId,
        currency === 'fake'
          ? 'fake_trophy_redeem'
          : 'trophy_redeem',
        { benefit_type: benefitType }
      )

      if (!result?.success) {
        const messages = {
          INSUFFICIENT_TROPHIES: '트로피가 부족합니다.',
          INSUFFICIENT_FAKE_TROPHIES: '모형 트로피가 부족합니다.',
          BENEFIT_ALREADY_ACTIVE: '이미 혜택을 이용 중입니다.',
          LIVES_ALREADY_FULL: '이미 생명이 가득 차 있습니다.',
          ALREADY_EXPANDED: '이미 최대 생명이 20개입니다.',
          CHARACTER_DEAD: '부활 후 이용해 주세요.'
        }

        showAppToast(
          messages[result?.error] || '교환하지 못했습니다.'
        )
        return false
      }

      const { data: sessionData } =
        await supabase.auth.getSession()

      if (sessionData?.session?.user?.id !== userId) {
        return false
      }

      // 재시도 응답이 과거 기록일 수 있으므로
      // 서버의 최신 상태를 다시 조회한다.
      const { data: latest, error } =
        await supabase.rpc('cineclue_trophy_wallet')

      if (error || !latest) {
        setTrophyWallet(prev => prev.userId === userId
          ? { ...prev, status: 'error' }
          : prev)
        showAppToast('교환되었습니다. 최신 정보를 다시 확인해 주세요.')
        return true
      }

      const { data: verifiedSession } =
        await supabase.auth.getSession()

      if (verifiedSession?.session?.user?.id !== userId) {
        return false
      }

      setTrophyWallet({
        userId,
        status: 'ready',
        data: {
          ...latest,
          clock_offset_ms: Date.parse(latest.server_time) - Date.now()
        }
      })
      setTrophyClock(Date.now())

      setUsers(prev => prev.map(u =>
        u.userId === userId
          ? {
              ...u,
              lives: Number(latest.lives),
              isDead: Number(latest.lives) <= 0
            }
          : u
      ))

      showAppToast(currency === 'fake'
        ? '모형 트로피 교환 완료'
        : '트로피 교환 완료')
      return {
        success: true,
        lives: Number(latest.lives),
        maxLives: Number(latest.max_lives)
      }

    } catch (error) {
      console.error('[Trophy redemption]', error)
      setTrophyWallet(prev => prev.userId === userId
        ? { ...prev, status: 'error' }
        : prev)
      showAppToast('교환 결과를 확인하지 못했습니다.')
      return false
    } finally {
      setTrophyRetry(v => v + 1)
      trophyRedeemLock.current = false
      setTrophyRedeeming(false)
    }
  }

  const trophyStorageKey = authUser?.id ? `cineclue_seen_trophies_${authUser.id}` : null
  const [seenTrophies, setSeenTrophies] = useState(null)
  useEffect(() => {
    if (!trophyStorageKey) { setSeenTrophies(null); return }
    let count = 0
    try { count = Number(localStorage.getItem(trophyStorageKey) || 0) || 0 } catch {}
    setSeenTrophies({ key: trophyStorageKey, count })
  }, [trophyStorageKey])
  const trophyTotal = Number(trophyData.total)



  const newTrophyCount =
    trophyReady &&
    trophyStorageKey &&
    seenTrophies?.key === trophyStorageKey &&
    Number.isFinite(trophyTotal)
      ? Math.max(0, trophyTotal - seenTrophies.count)
      : 0

  function confirmTrophyAcquisition(count) {
    if (!trophyStorageKey || !Number.isFinite(count)) return

    try {
      localStorage.setItem(trophyStorageKey, String(count))
    } catch {}

    setSeenTrophies({
      key: trophyStorageKey,
      count
    })
  }
  const fakeTrophyStorageKey = trophyStorageKey
    ? `${trophyStorageKey}_fake_v1`
    : null

  const fakeTrophyTotal = Number(walletData?.earned_fake_trophies)
  const [seenFakeTrophies, setSeenFakeTrophies] = useState(null)

  useEffect(() => {
    if (!fakeTrophyStorageKey) {
      setSeenFakeTrophies(null)
      return
    }

    if (!walletReady ||
        walletData?.earned_fake_trophies == null ||
        !Number.isFinite(fakeTrophyTotal)) return

    if (seenFakeTrophies?.key === fakeTrophyStorageKey) {
      if (seenFakeTrophies.count > fakeTrophyTotal) {
        confirmFakeTrophyAcquisition(fakeTrophyTotal)
      }
      return
    }

    let count = fakeTrophyTotal

    try {
      const stored = localStorage.getItem(fakeTrophyStorageKey)

      if (stored !== null &&
          Number.isFinite(Number(stored)) &&
          Number(stored) >= 0) {
        count = Math.min(Number(stored), fakeTrophyTotal)
      }

      localStorage.setItem(fakeTrophyStorageKey, String(count))
    } catch {}

    setSeenFakeTrophies({
      key: fakeTrophyStorageKey,
      count
    })
  }, [fakeTrophyStorageKey, fakeTrophyTotal,
      walletReady, seenFakeTrophies])

  const newFakeTrophyCount =
    walletReady &&
    walletData?.earned_fake_trophies != null &&
    seenFakeTrophies?.key === fakeTrophyStorageKey &&
    Number.isFinite(fakeTrophyTotal)
      ? Math.max(0, fakeTrophyTotal - seenFakeTrophies.count)
      : 0

  function confirmFakeTrophyAcquisition(count) {
    if (!fakeTrophyStorageKey || !Number.isFinite(count)) return

    try {
      localStorage.setItem(fakeTrophyStorageKey, String(count))
    } catch {}

    setSeenFakeTrophies({
      key: fakeTrophyStorageKey,
      count
    })
  }

  const missionStorageKey = trophyStorageKey ? `${trophyStorageKey}_missions_v1` : null
  const [seenMissions, setSeenMissions] = useState(null)
  const [visibleMissionAlerts, setVisibleMissionAlerts] = useState({ key: null, ids: [] })
  useEffect(() => {
    let rows = {}
    try { rows = JSON.parse(localStorage.getItem(missionStorageKey) || '{}') || {} } catch {}
    setSeenMissions({ key: missionStorageKey, rows })
    setVisibleMissionAlerts({ key: missionStorageKey, ids: [] })
  }, [missionStorageKey])
  const missionSnapshot = Object.fromEntries(trophyData.rows.map(m => [String(m.id), {
    // Collection-count missions notify only on registration and completion.
    count: m.mission_type === 'collection_count' ? 0 : Number(m.current_count || 0), completed: m.completed === true,
    owned: (m.slots || []).filter(s => s.owned).map(s => String(s.movie_id))
  }]))
  const pendingMissionIds = trophyReady && missionStorageKey && seenMissions?.key === missionStorageKey
    ? Object.keys(missionSnapshot).filter(id => {
        const prev = seenMissions.rows[id], next = missionSnapshot[id]
        return !prev || next.count > prev.count || (next.completed && !prev.completed) ||
          next.owned.some(movieId => !(prev.owned || []).includes(movieId))
      }) : []
  const missionSnapshotJson = JSON.stringify(missionSnapshot)
  const hasNewTrophy = !!trophyStorageKey && trophyReady && (
    pendingMissionIds.length > 0 || (Number.isFinite(trophyTotal) &&
    seenTrophies?.key === trophyStorageKey && trophyTotal > seenTrophies.count))
  useEffect(() => {
    if (!showTrophy || screen !== 'grade') {
      setVisibleMissionAlerts(prev => prev.ids.length ? { key: missionStorageKey, ids: [] } : prev)
      return
    }
    if (!trophyReady || !missionStorageKey || seenMissions?.key !== missionStorageKey) return
    const snapshot = JSON.parse(missionSnapshotJson)
    if (pendingMissionIds.length) {
      setVisibleMissionAlerts(prev => ({ key: missionStorageKey,
        ids: [...new Set([...(prev.key === missionStorageKey ? prev.ids : []), ...pendingMissionIds])] }))
    }
    if (JSON.stringify(seenMissions.rows) !== missionSnapshotJson) {
      try { localStorage.setItem(missionStorageKey, missionSnapshotJson) } catch {}
      setSeenMissions({ key: missionStorageKey, rows: snapshot })
    }
    if (Number.isFinite(trophyTotal) && seenTrophies?.key === trophyStorageKey && seenTrophies.count > trophyTotal) {
      confirmTrophyAcquisition(trophyTotal)
    }
  }, [showTrophy, screen, trophyReady, missionStorageKey, missionSnapshotJson, seenMissions, trophyStorageKey, trophyTotal, seenTrophies])




  const [castingQuiz, setCastingQuiz] = useState(null)
  const [castingRevealedCount, setCastingRevealedCount] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const nextCastingQuizRef = useRef(null)
  const preloadingRef = useRef(false)

  const preloadNextCastingQuiz = async () => {
    if (preloadingRef.current || nextCastingQuizRef.current) return
    preloadingRef.current = true
    try {
      nextCastingQuizRef.current = await createCastingQuiz()
    } catch (e) {
      console.error('다음 캐스팅 퀴즈 preload 실패', e)
    } finally {
      preloadingRef.current = false
    }
  }
  const handleSelectCastingAnswer = (answer) => {
    setSelectedAnswer(answer)
  }

  useEffect(() => {
    if (castingQuiz) {
      preloadNextCastingQuiz()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [castingQuiz?.answerMovie?.id])

  const [mode, setMode] = useState(null)
  const [isLoadingCastingQuiz, setIsLoadingCastingQuiz] = useState(false)
  const [selGrade, setSelGrade] = useState(null)
  const [quizMode, setQuizMode] = useState('objective') // 객관식 주관식 바꾸기

  const selGradeRef = useRef(selGrade)
  const quizModeRef = useRef(quizMode)
  useEffect(() => {
    screenRef.current = screen
  }, [screen])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    selGradeRef.current = selGrade
  }, [selGrade])
  useEffect(() => {
    quizModeRef.current = quizMode
  }, [quizMode])

  
  const [pool, setPool] = useState([])
  const [qi, setQi] = useState(0)
  const [sh, setSh] = useState(1)
  const [score, setScore] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [answerDifficulty, setAnswerDifficulty] = useState(null)
  const answerDifficultyRequestRef = useRef(null)
  const [fb, setFb] = useState('')
  const [fbt, setFbt] = useState('')
  const [input, setInput] = useState('')
  const [comboStreak, setComboStreak] = useState(0)
  const [crazyStreak, setCrazyStreak] = useState(0)
  const [roundStartScore, setRoundStartScore] = useState(0)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [visibleResults, setVisibleResults] = useState(0)
  const [displayScore, setDisplayScore] = useState(0)
  const [ready, setReady] = useState(false)
  const [showSpinner, setShowSpinner] = useState(false)
  const safeUsers = Array.isArray(users) ? users : []
  const currentUser = safeUsers.find(u =>
    u.userId === authUser?.id
  ) || null
  // 레벨업 타이틀 확인 상태 관리
const [lastSeenLevel, setLastSeenLevel] = useState(null)

const levelUserId = currentUser?.userId

const currentLevel =
  Math.floor((currentUser?.score ?? 0) / 50000) + 1

const levelStorageKey = levelUserId
  ? `cineclue_seen_level_${levelUserId}`
  : null

useEffect(() => {
  if (!levelStorageKey) {
    setLastSeenLevel(null)
    return
  }

  const saved = localStorage.getItem(levelStorageKey)

  if (saved === null) {
    localStorage.setItem(
      levelStorageKey,
      String(currentLevel)
    )
    setLastSeenLevel(currentLevel)
  } else {
    setLastSeenLevel(Number(saved))
  }
}, [levelStorageKey, currentLevel])

// 새로운 타이틀 획득 여부
const hasNewLevelTitle =
  !!levelStorageKey &&
  lastSeenLevel !== null &&
  Math.min(currentLevel, 100) >
    Math.min(lastSeenLevel, 100)

// 레벨업 연출 완료 후 호출
function confirmLevelTitle() {
  if (!levelStorageKey) return

  localStorage.setItem(
    levelStorageKey,
    String(currentLevel)
  )

  setLastSeenLevel(currentLevel)
}

  // 내 프로필 정보 변경
  const updateMyProfile = async (changes) => {
    if (!Capacitor.isNativePlatform()) { requireMobileApp(); return }
    if (!currentUser || !authUser) {
      throw new Error('사용자 정보 없음')
    }
    const userId = currentUser.userId
    const dbChanges = {}
    if (changes.charId !== undefined) {
      dbChanges.char_id = changes.charId
    }
    if (changes.nickname !== undefined) {
      dbChanges.nickname = changes.nickname
    }

    // Supabase 프로필 업데이트
    const { data, error } = await supabase
      .from('characters')
      .update(dbChanges)
      .eq('auth_user_id', userId)
      .select()
      .single()
    if (error) throw error

    // 화면에 변경 정보 반영
    setUsers(prev => prev.map(u =>
      u.userId === userId
        ? {
            ...u,
            charId: data.char_id,
            nickname: data.nickname
          }
        : u
    ))

    // 선택 캐릭터 동기화
    if (changes.charId !== undefined) {
      setSelChar(data.char_id)
    }
  }


  // 사용자별 메모리 캐시 및 저장 중인 플레이 로그 추적
  const [profileCache, setProfileCache] = useState(null)
  const profileCacheRef = useRef(new Map())
  const profileRequestsRef = useRef(new Map())
  const profileVersionsRef = useRef(new Map())
  const pendingPlayLogsRef = useRef(new Map())
  const isHomeProfile = settingsPage === '프로필' && !!currentUser
  const homeProfileStats = profileCache?.userId === String(currentUser?.userId)
    ? profileCache.stats : null

  function savePlayLog(args) {
    const id = String(args.userId)
    const pending = pendingPlayLogsRef.current.get(id) || new Set()
    pendingPlayLogsRef.current.set(id, pending)
    profileVersionsRef.current.set(id, (profileVersionsRef.current.get(id) || 0) + 1)
    const task = saveLog(args)
    pending.add(task)
    const cleanup = () => pending.delete(task)
    task.then(cleanup, cleanup)
    return task
  }

  async function refreshHomeProfile(userId) {
    if (!userId) return
    const id = String(userId)
    const existing = profileRequestsRef.current.get(id)
    if (existing) return existing
    const task = (async () => {
      while (true) {
        const pending = pendingPlayLogsRef.current.get(id)
        if (pending?.size) await Promise.allSettled([...pending])
        const version = profileVersionsRef.current.get(id) || 0
        const cached = profileCacheRef.current.get(id)
        if (cached?.version === version) {
          setProfileCache(cached)
          return cached.stats
        }
        const stats = await getProfileStats(supabase, id)
        if (version !== (profileVersionsRef.current.get(id) || 0)) continue
        const entry = { userId: id, version, stats }
        profileCacheRef.current.set(id, entry)
        setProfileCache(entry)
        return stats
      }
    })()
    profileRequestsRef.current.set(id, task)
    try { return await task }
    finally {
      if (profileRequestsRef.current.get(id) === task) profileRequestsRef.current.delete(id)
    }
  }

  useEffect(() => {
    if (!currentUser?.userId || !authUser?.id ||
        String(currentUser.userId) !== String(authUser.id)) return
    if (!isHomeProfile && screen !== 'grade' && screen !== 'result') return
    if (networkBlocked) return
    let cancelled = false
    refreshHomeProfile(currentUser.userId).catch(error => {
      console.error('profile stats refresh failed', error)
      if (!cancelled && isHomeProfile && !homeProfileStats) {
        showAppToast('프로필 통계를 불러오지 못했습니다')
      }
    })
    return () => { cancelled = true }
  }, [isHomeProfile, currentUser?.userId, authUser?.id, screen, networkBlocked])

  // Record visits and refresh activity every five minutes during gameplay.
  useEffect(() => {
    if (!authUser?.id || !currentUser?.userId || networkBlocked || !supabase || String(authUser.id) !== String(currentUser.userId)) return
    let disposed = false
    let busy = false
    let nativeActive = true
    const touch = async () => {
      if (disposed || busy || !nativeActive || document.visibilityState === 'hidden') return
      busy = true
      try {
        const { error } = Capacitor.isNativePlatform() ? await supabase.rpc('cineclue_touch_activity') : {}
        if (error) console.warn('activity update failed', error)
      } catch (error) {
        console.warn('activity update failed', error)
      } finally { busy = false }
    }
    void touch()
    const timer = (screen === 'quiz' || screen === 'castingQuiz')
      ? setInterval(() => void touch(), 5 * 60 * 1000) : null
    const visibility = () => { if (document.visibilityState === 'visible') void touch() }
    document.addEventListener('visibilitychange', visibility)
    let listener
    if (Capacitor.isNativePlatform()) {
      App.addListener('appStateChange', ({ isActive }) => {
        nativeActive = isActive
        if (isActive) void touch()
      }).then(handle => {
        if (disposed) void handle.remove()
        else listener = handle
      }).catch(error => console.warn('activity listener failed', error))
    }
    return () => {
      disposed = true
      if (timer !== null) clearInterval(timer)
      document.removeEventListener('visibilitychange', visibility)
      if (listener) void listener.remove()
    }
  }, [authUser?.id, currentUser?.userId, networkBlocked, screen])

  const currentUserId = currentUser?.userId
  const lives = currentUser?.lives ?? 20
  const isDead = currentUser?.isDead ?? false
  const [showNameModal, setShowNameModal] = useState(false)
  const [resultView, setResultView] = useState('score')
  const [forceFill, setForceFill] = useState(false)
  const [tempChar, setTempChar] = useState(null)
  const [nickname, setNickname] = useState('')
  const [collectionTargetUserId, setCollectionTargetUserId] = useState(null)
  const [sharedCollection, setSharedCollection] = useState(null)
  const [collectionSharing, setCollectionSharing] = useState(null)
  const [sharingBusy, setSharingBusy] = useState(false)
  useEffect(() => {
    let active = true
    setCollectionSharing(null)
    if (authUser?.id) supabase.rpc('cineclue_get_sharing').then(({data,error}) => {
      if (active && !error) setCollectionSharing(data === true)
    })
    return () => { active = false }
  }, [authUser?.id])
  async function changeCollectionSharing(value) {
    if (!Capacitor.isNativePlatform()) { requireMobileApp(); return }
    if (!authUser || sharingBusy) return
    setSharingBusy(true)
    try {
      const {error} = await supabase.rpc('cineclue_set_sharing', {enabled:value})
      if (error) throw error
      setCollectionSharing(value)
    } catch (e) { showAppToast('공유 설정 저장 실패') }
    finally { setSharingBusy(false) }
  }

  // 게임 모드별 플레이 통계
  const [modeStats, setModeStats] = useState({})
  const [resetVersion, setResetVersion] = useState(0)
  const [resetBusy, setResetBusy] = useState(false)
  const resetLock = useRef(false)
  async function resetRecords() {
    if (resetLock.current || screen !== 'grade' || !currentUser || !authUser?.id) return false
    const id = authUser.id
    resetLock.current = true
    setResetBusy(true)
    let deleted = false
    try {
      await pausePendingWrites(id)
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      if (sessionError || sessionData?.session?.user?.id !== id) throw new Error('Account changed')
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 30000)
      try {
        const { data, error } = await supabase.rpc('cineclue_delete_account').abortSignal(controller.signal)
        if (error) throw error
        if (data?.success !== true) throw new Error('Deletion not confirmed')
        deleted = true
      } finally { clearTimeout(timer) }
      return true
    } catch (e) {
      console.error('account deletion failed', e)
      showAppToast('계정 삭제를 확인하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.')
      return false
    } finally {
      if (deleted) {
        isLoggingOutRef.current = true
        try {
          discardPendingWrites(id)
          await supabase.auth.stopAutoRefresh()
          await Promise.race([
            supabase.auth.signOut({ scope: 'local' }).catch(console.error),
            new Promise(resolve => setTimeout(resolve, 3000))
          ])
        } finally {
          // Preserve device-level sound and vibration preferences only.
          const keep = new Set(['cineclue_bgm','cineclue_sfx','cineclue_vibration'])
          const authKey = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
          for (const key of Object.keys(localStorage)) {
            if ((key.startsWith('cineclue_') && !keep.has(key)) || key === authKey || key.startsWith(authKey + '-')) localStorage.removeItem(key)
          }
          for (const key of Object.keys(sessionStorage)) {
            if (key.startsWith('cineclue_')) sessionStorage.removeItem(key)
          }
          window.location.reload()
        }
      } else {
        resumePendingWrites(id)
        resetLock.current = false
        setResetBusy(false)
      }
    }
  }
  useEffect(() => {
    if (!supabase || !authUser?.id) {
      setModeStats({})
      return
    }

    if (screen !== 'grade') {
      setModeStats({})
      return
    }

    if (networkBlocked) return
    let cancelled = false

    async function loadModeStats() {
      try {
        const { data, error } = await supabase.rpc(
          'cineclue_mode_stats'
        )

        if (error) throw error
        if (cancelled) return

        const stats = Object.fromEntries(
          (data || []).map(row => [
            row.game_mode,
            {
              totalMovies: Number(row.total_movies),
              playedMovies: Number(row.played_movies),
              correctMovies: Number(row.correct_movies),
              accuracy: Number(row.accuracy),
              progress: Number(row.progress)
            }
          ])
        )

        setModeStats(stats)

        console.log('Mode stats:', stats)

      } catch (error) {
        console.error('Mode stats load failed:', error)
      }
    }

    loadModeStats()

    return () => {
      cancelled = true
    }

  }, [supabase, authUser?.id, screen, networkBlocked, resetVersion])


  const [ranking, setRanking] = useState([])
  const [rankingOrigin, setRankingOrigin] = useState(null)
  const [rankingLoading, setRankingLoading] = useState(false)
  const [rankingError, setRankingError] = useState(false)
  const [fullRanking, setFullRanking] = useState([])
  const rankRiseUsedRef = useRef(false)
  const collectionRoundRef = useRef(null)
  const [collectionRankRise, setCollectionRankRise] = useState(null)
  function consumeCollectionRise(rise) {
    const round = collectionRoundRef.current
    if (round && round === rise.round) round.shown = Math.max(round.shown, rise.acquired)
  }
  const [rankRise, setRankRise] = useState(null)
  const rankingRequestRef = useRef(0)
  async function openRanking(origin) {
    const request = ++rankingRequestRef.current
    setRankRise(null)
    setCollectionRankRise(null)
    setRankingOrigin(origin)
    setRankingLoading(true)
    setRankingError(false)
    try {
      const round = collectionRoundRef.current
      if (origin === 'result' && round?.userId === String(currentUser?.userId)) {
        await Promise.allSettled([...round.pending])
      }
      if (request !== rankingRequestRef.current) return
      const rows = []
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await safeQuery(supabase.rpc('cineclue_shared_ranking_v4').range(offset, offset + 499), 'full ranking')
        if (error) throw error
        rows.push(...data)
        if (data.length < 500) break
      }
      if (request !== rankingRequestRef.current) return
      setFullRanking(rows)
      if (origin === 'result' && round && round === collectionRoundRef.current && round.userId === String(currentUser?.userId)) {
        const id = round.userId
        const acquired = round.acquired
        const count = Number(rows.find(r => String(r.user_id) === id)?.poster_count || 0)
        const before = Math.max(0, count - (acquired - round.shown))
        const rankAt = value => rows.map(r => String(r.user_id) === id ? {...r, poster_count: value} : r)
          .filter(r => Number(r.poster_count) > 0)
          .sort((a,b) => Number(b.poster_count || 0) - Number(a.poster_count || 0) ||
            (Date.parse(b.last_played || '') || 0) - (Date.parse(a.last_played || '') || 0) || String(a.user_id).localeCompare(String(b.user_id)))
          .findIndex(r => String(r.user_id) === id) + 1
        const from = rankAt(before)
        const to = rankAt(count)
        const firstEntry = before === 0 && count > 0 && from === 0
        if (acquired > round.shown && to > 0 && (firstEntry || from > to)) {
          const startRank = firstEntry ? rows.filter(r => Number(r.poster_count) > 0).length + 1 : from
          setCollectionRankRise({from: startRank, to, round, acquired, firstEntry})
        }
      }
      if (origin === 'result' && !rankRiseUsedRef.current && score > roundStartScore) {
        const id = String(currentUser?.userId)
        const rankAt = value => [...rows].map(r => String(r.user_id) === id ? {...r, score: value} : r)
          .sort((a,b) => Number(b.score || 0) - Number(a.score || 0) ||
            (Date.parse(b.last_played || '') || 0) - (Date.parse(a.last_played || '') || 0) || String(a.user_id).localeCompare(String(b.user_id)))
          .findIndex(r => String(r.user_id) === id) + 1
        const from = rankAt(roundStartScore)
        const to = rankAt(score)
        if (to > 0 && from > to) setRankRise({from, to})
        rankRiseUsedRef.current = true
      }
    } catch (error) {
      console.error('full ranking error', error)
      if (request === rankingRequestRef.current) setRankingError(true)
    } finally { if (request === rankingRequestRef.current) setRankingLoading(false) }
  }
  useEffect(() => { rankingRequestRef.current++; setRankingOrigin(null); setSharedCollection(null); setRankRise(null); setCollectionRankRise(null); if (screen !== 'result') rankRiseUsedRef.current = false }, [screen])
  useEffect(() => {
    if (!networkBlocked && rankingOrigin && rankingError && !rankingLoading) void openRanking(rankingOrigin)
  }, [networkBlocked])


    async function loadRanking({ supabase } = {}) {

      if (!supabase) return []

      const { data = [] } = await safeQuery(

        supabase

          .from('characters')

          .select('id, auth_user_id, char_id, nickname, score, max_streak')

          .not('score', 'is', null)

          .order('score', { ascending: false }),

        'load ranking'

      )

      return data.map((d, index) => ({

        user_id: String(d.auth_user_id),

        character_id: d.char_id,

        score: d.score || 0,
        max_streak: d.max_streak || 0,

        nickname: d.nickname,

        rank: index + 1

      }))

    }

  const [watchProviders, setWatchProviders] = useState([])

  const modeRef = useRef(mode)
  const screenRef = useRef(screen)
    useEffect(() => {
      modeRef.current = mode
    }, [mode])
    useEffect(() => {
      screenRef.current = screen
    }, [screen])

  const isLoggingOutRef = useRef(false)
  const [isLoadingCharacters, setIsLoadingCharacters] = useState(false)
  const resultSavedRef = useRef(false)
  const [hitEffect, setHitEffect] = useState(null)
  const scrollRef = useRef(null)
  const [wrongCount, setWrongCount] = useState(0)
  const [lockChoice, setLockChoice] = useState(false)
  const [selectedChoice, setSelectedChoice] = useState(null)
  const [choices, setChoices] = useState([])
  const [genreStats, setGenreStats] = useState([])
  const [showProfile, setShowProfile] = useState(false)
  const skipLockRef = useRef(false)
  const [isLoadingRecommend, setIsLoadingRecommend] = useState(false)
  const [loadingDots, setLoadingDots] = useState('.')
  const [profileUser, setProfileUser] = useState(null)
  const [rankingRevealDone, setRankingRevealDone] = useState(false)
  const primaryGrade = selGrade || null
  const [progress, setProgress] = useState(0); // 0 ~ 100
  const [skipTimerAnimation, setSkipTimerAnimation] = useState(false)
  const duration = quizMode === 'objective' ? 15 : 30; // 총 30초
  const skipTime = 30; // 30초에 자동 실행
  const [buttonActive, setButtonActive] = useState(false)
  const [recommendStatus, setRecommendStatus] = useState('idle')
  const [scoreFlash, setScoreFlash] = useState(false)
  const timerRef = useRef(null)
  const [mounted, setMounted] = useState(false)
    useEffect(() => {
    setMounted(true)
  }, [])
  const [suggestions, setSuggestions] = useState([])
  const [allMovies, setAllMovies] = useState([])
  const [showAnswers, setShowAnswers] = useState([])
  const [lifeDelta, setLifeDelta] = useState(null)
  const [deathMessage, setDeathMessage] = useState(false)
  const [isReviving, setIsReviving] = useState(false)
  const [isRevived, setIsRevived] = useState(false)
  const reviveLockRef = useRef(false) 
  const [pendingLifeDelta, setPendingLifeDelta] = useState(null)
  const [showSynopsis, setShowSynopsis] = useState(false)
  const [showRecommendModal, setShowRecommendModal] = useState(false)
  const [recommendMovie, setRecommendMovie] = useState(null)
  const [timerStartedAt, setTimerStartedAt] = useState(null)
  const [questionReady, setQuestionReady] = useState(false)
  const analyticsRound = useRef(null)
  useEffect(() => {
    if (authUser?.id) trackEvent('app_visit', {userId: authUser.id, forceVisit: true})
  }, [authUser?.id, resumeTick])
  useEffect(() => {
    const r = analyticsRound.current
    if (!r || r.userId !== authUser?.id) return
    if (screen === 'result' && r.started && !r.completed) {
      r.completed = true
      trackEvent('mode_complete', {userId:r.userId, roundId:r.id, mode:r.mode})
    }
    if (screen !== 'quiz' || !questionReady || loading || !pool[qi]?.id || !isValidQuizData(pool[qi])) return
    if (!r.started) {
      r.started = true
      trackEvent('mode_start', {userId:r.userId, roundId:r.id, mode:r.mode})
    }
    if (!r.questions.has(qi)) {
      const questionId = analyticsId()
      r.questions.set(qi, {id:questionId, movieId:pool[qi].id, answered:false})
      trackEvent('question_view', {userId:r.userId, roundId:r.id, questionId, mode:r.mode, movieId:pool[qi].id})
    }
  }, [screen, questionReady, loading, pool, qi, authUser?.id])
  function analyticsAnswer(movie, correct) {
    const r = analyticsRound.current, q = r?.questions.get(qi)
    if (!q || q.answered || q.movieId !== movie.id || r.userId !== authUser?.id) return
    q.answered = true
    trackEvent('question_answer', {userId:r.userId, roundId:r.id, questionId:q.id, mode:r.mode, movieId:movie.id, correct})
  }

  const [trailerKey, setTrailerKey] = useState(null)
  const [animateStats, setAnimateStats]
    = useState(false)
  const UI = {
    surface: '#ffffff',
    border: '#e8e4dd',
    textMain: '#1a1814',
    textSub: '#888',
    textWeak: '#b0aaa3',
    accent: '#ff6b7a'
  }

  const [isLoggingOut, setIsLoggingOut] = useState(false)


  useEffect(() => {
    if (isPausedRef.current || isAdShowingRef.current || screen === 'videoShop') return
    if (screen === 'intro') {
      stopBgm()
      return
    }

    if (screen === 'castingQuiz') {
      playBgm('castingBgm', 0.25)
      return
    }

    if (screen === 'quiz') {
      const isHorror = selGrade === 'horror' || quizMode === 'horror'
      const isSciFi = selGrade === 'sf' || quizMode === 'sf'
      if (mode) {
        playBgm(

          isHorror

            ? 'horror_mode_combo'

            : isSciFi

              ? 'sf_mode_combo'

              : 'comboBgm',

          0.25

        )
      } else {
        playBgm(
          isHorror ? 'horror_mode_bgm' :
          isSciFi ? 'sf_mode_bgm' :
          'mainBgm',
          0.25
        )
      }
      return
    }

    if (screen === 'result') {
      playBgm('resultBgm', 0.25)
      return
    }

    if (screen === 'collection') {
      if (collectionReturnScreen === 'result') {
        playBgm('resultBgm', 0.25)
      } else {
        playBgm('mainBgm', 0.25)
      }
      return
    }

    playBgm('mainBgm', 0.25)
  }, [screen, mode, selGrade, quizMode, collectionReturnScreen, resumeTick])





  const level =
    Math.floor(score / 50000) + 1
  const title =
    LEVEL_TITLES[Math.min(level, 100)]




  async function openMovieRecommend() {
    setShowMovieCard(false)
    setMovieCard(null)
    setIsLoadingRecommend(true)
    setRecommendStatus('loading')
    const TMDB_KEY =
      process.env.NEXT_PUBLIC_TMDB_KEY
    try {

      // Top3 장르
      const topGenres =
        [...(profileStats?.genreStats || [])]
          .sort((a, b) => b.percent - a.percent)
          .slice(0, 3)
      // 랜덤 장르 하나 선택

      const pickedGenre =
        topGenres[
          Math.floor(Math.random() * topGenres.length)
        ]?.genre

      // TMDB 장르 id 변환

      const genreIds =
        TMDB_GENRE_MAP[pickedGenre]
      if (!genreIds) {
        setRecommendStatus('fail')
        setTimeout(() => {
          setRecommendStatus('idle')
        }, 1500)
        return
      }

      // discover 호출

      const randomPage = Math.floor(Math.random() * 20) + 1

      const res = await fetch(
        `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_KEY}` +
        `&language=ko-KR` +
        `&sort_by=vote_average.desc` +
        `&vote_average.gte=7.0` +
        `&vote_count.gte=100` +
        `&with_genres=${genreIds.join(',')}` +
        `&page=${randomPage}`
      )


      const data = await res.json()
      if (!data.results?.length) {
        setRecommendStatus('fail')
        setTimeout(() => {
          setRecommendStatus('idle')
        }, 2200)
        return
      }

      // 랜덤 영화

      const randomMovie =
        data.results[
        Math.floor(Math.random() * data.results.length)
        ]


      // detail + credits

      const detailRes = await fetch(
        `https://api.themoviedb.org/3/movie/${randomMovie.id}?api_key=${TMDB_KEY}&language=ko-KR&append_to_response=credits,videos`
      )

      const detail =
        await detailRes.json()

      const trailer =
        detail.videos?.results?.find(v =>
          v.site === 'YouTube' &&
          v.type === 'Trailer'
        ) ||
        detail.videos?.results?.find(v =>
          v.site === 'YouTube'
        )
      const youtubeKey =
        trailer?.key || null

      const movieData = {
        ...detail,
        youtubeKey
      }
      const posterUrl =
        posterSrc(movieData, "w500")
      if (posterUrl) {
        const img = new Image()
        img.src = posterUrl
        img.onload = () => {
          setRecommendMovie(movieData)
          setShowRecommendModal(true)
          setRecommendStatus('idle')
        }
        img.onerror = () => {
          setRecommendMovie(movieData)
          setShowRecommendModal(true)
          setRecommendStatus('idle')
        }
      } else {
        setRecommendMovie(movieData)
        setShowRecommendModal(true)
        setRecommendStatus('idle')
      }
    } catch (e) {
      console.error(e)
    }
    finally {
      setIsLoadingRecommend(false)
    }
  }


  function loadUsers(authUser) {

    if (authUser) {
      return []
    } else {

      const saved =
        sessionStorage.getItem(
          'cineclue_guest_users'
        )

      return saved
        ? JSON.parse(saved)
        : []
    }
  }

  async function prepareIntroProfile() {

  if (
    !authChecked ||
    isEnteringRef.current ||
    isRestoring
  ) return

  isEnteringRef.current = true
  setIsEntering(true)
  setIsLoadingCharacters(true)

  try {

    // 1. 기존 인증 세션 확인
    const {
      data: sessionData,
      error: sessionError
    } = await supabase.auth.getSession()

    if (sessionError) throw sessionError

    let user = sessionData?.session?.user ?? null

    // 기존 계정의 인증 소실을 신규 설치와 구분
    if (!user && localStorage.getItem(AUTH_OWNER_KEY)) {
      setAuthConnectionLost(true)
      throw new Error('AUTH_CONNECTION_LOST')
    }

    // 2. 기존 인증 세션이 없으면 익명 인증
    if (!user) {

      const { data, error } =
        await supabase.auth.signInAnonymously()

      if (error) throw error

      user = data?.session?.user ?? null

      if (!user) {
        throw new Error('Anonymous authentication failed')
      }
    }

    const owner = localStorage.getItem(AUTH_OWNER_KEY)

    if (owner && user.id !== owner) {
      setAuthConnectionLost(true)
      throw new Error('AUTH_OWNER_MISMATCH')
    }

    // 계정 통합 완료 후 게임 진입

    if (ENABLE_SOCIAL_LOGIN && user && !user.is_anonymous) {

      await completeAccountMerge(user)

    }
    // 3. 인증 사용자 설정
    localStorage.setItem(AUTH_OWNER_KEY, user.id)
    setAuthUser(user)

    await restorePendingWrites(supabase, user.id)

    // 4. 기존 캐릭터 데이터 조회
    const { data, error } = await supabase
      .from('characters')
      .select('*')
      .eq('auth_user_id', user.id)

    if (error) throw error

    const loadedUsers = (data || []).map(c => ({
      charId: c.char_id,
      nickname: c.nickname,
      score: c.score || 0,
      lives: c.lives ?? 20,
      userId: c.auth_user_id,
      isGuest: false,
      isDead: (c.lives ?? 20) <= 0
    }))

    // 기존 사용자 불러오기 (사망 상태 포함)
let activeUser = loadedUsers[0]
const webOnly = !Capacitor.isNativePlatform()
// Preserve existing score and lives; never delete legacy rows.
if (webOnly && activeUser) {
  if (loadedUsers.length !== 1) throw new Error('Legacy web account has multiple characters; migration required')
  if (activeUser.charId !== 'sadako' || activeUser.nickname !== '외로운웹유저') {
    const { error: migrationError } = await supabase.from('characters')
      .update({ char_id: 'sadako', nickname: '외로운웹유저' })
      .eq('auth_user_id', user.id).eq('char_id', activeUser.charId)
    if (migrationError) throw migrationError
    activeUser = { ...activeUser, charId: 'sadako', nickname: '외로운웹유저' }
  }
}

// 실제 신규 사용자만 프로필 생성
if (!activeUser) {

  const initialChar = webOnly ? CHARS.find(c => c.id === 'sadako') : CHARS[Math.floor(Math.random() * CHARS.length)]
  const initialNickname = webOnly ? '외로운웹유저' : initialChar.name

  const defaultProfile = {
    auth_user_id: user.id,
    char_id: initialChar.id,
    nickname: initialNickname,
    score: 0,
    lives: 20
  }

  const { error: profileError } = await supabase
    .from('characters')
    .insert(defaultProfile)

  if (profileError) throw profileError

  activeUser = {
    charId: initialChar.id,
    nickname: initialNickname,
    score: 0,
    lives: 20,
    userId: user.id,
    isGuest: false,
    isDead: false
  }
}


    // 선택된 프로필 적용
    setUsers([activeUser])
    setSelChar(activeUser.charId)

    // DB 점수를 기준으로 모든 점수 상태 동기화

    const baseScore = activeUser.score || 0

    setScore(baseScore)

    setRoundStartScore(baseScore)

    setDisplayScore(baseScore)

    setResults([])

    resultSavedRef.current = false

    // 통계는 선택 리소스: 실패해도 게임 진입 허용
    const profilePrefetch = refreshHomeProfile(user.id).catch(error => {
      console.error('intro profile stats failed', error)
    })

    // 5. 컬렉션 수 조회
    const { count, error: collectionError } = await supabase
      .from('collections')
      .select('*', {
        count: 'exact',
        head: true
      })
      .eq('user_id', user.id)

    if (!collectionError) {
      setPosterCount(count || 0)
    }

    await withTimeout(profilePrefetch, 'intro profile stats', 2000).catch(() => {})
    return true

  } catch (e) {
    console.error('prepareIntroProfile failed', e)
    throw e

  } finally {

    isEnteringRef.current = false
    setIsEntering(false)
    setIsLoadingCharacters(false)
    setShowSpinner(false)

  }
}



function resumeBgmByScreen() {
  if (isAdShowingRef.current) return
  const currentScreen = screenRef.current
  const currentMode = modeRef.current
  const currentSelGrade = selGradeRef.current
  const currentQuizMode = quizModeRef.current
  const isHorror =
    currentSelGrade === 'horror' || currentQuizMode === 'horror'
  const isSciFi =
    currentSelGrade === 'sf' || currentQuizMode === 'sf'
  if (currentScreen === 'intro' || currentScreen === 'videoShop') return
  if (currentScreen === 'quiz') {
    if (currentMode) {
      playBgm(

        isHorror

          ? 'horror_mode_combo'

          : isSciFi

            ? 'sf_mode_combo'

            : 'comboBgm',

        0.25

      )
    } else {
      playBgm(
        isHorror ? 'horror_mode_bgm' :
        isSciFi ? 'sf_mode_bgm' :
        'mainBgm',
        0.25
      )
    }
    return
  }
  if (currentScreen === 'result') {
    playBgm('resultBgm', 0.25)
    return
  }
  playBgm('mainBgm', 0.25)
}


// 딥링크 복귀시 세션처리 //
useEffect(() => {

  if (!ENABLE_SOCIAL_LOGIN) return

  const setupDeepLinkLogin = async () => {
    const listener = await App.addListener('appUrlOpen', async (event) => {

      if (!event.url?.startsWith('com.cineclue.app://auth')) {
        return
      }
      oauthCallbackRef.current = true

      setShowLogin(false)
      setIsLoggingOut(false)
      isPausedRef.current = false

      localStorage.removeItem('cineclue_current_session')

      const url = new URL(event.url)
      const code = url.searchParams.get('code')

      if (!code) {
        cancelOAuthLogin()
        Browser.close().catch(() => {})
        return
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) {
          console.error('OAuth session exchange failed', error)
          cancelOAuthLogin()
          Browser.close().catch(() => {})
          showAppToast('로그인에 실패했습니다.')
          return
        }

      const { data } = await supabase.auth.getSession()
    const user = data?.session?.user ?? null

    if (user && !user.is_anonymous) {
      setIsRestoring(true)

      try {
        await completeAccountMerge(user)
      } catch (e) {
        console.error('[Account Merge] 실패', e)
        setIsRestoring(false)
        Browser.close().catch(() => {})
        alert('게임 기록 통합에 실패했습니다. 앱을 다시 실행해 주세요.')
        return
      }
    }

    setAuthUser(user)

    if (user) {
      const result = await supabase
        .from('characters')
          .select('*')
          .eq('auth_user_id', user.id)

        const loadedUsers = (result.data || []).map(c => ({
          charId: c.char_id,
          nickname: c.nickname,
          score: c.score || 0,
          lives: c.lives ?? 20,
          userId: c.auth_user_id,
          isGuest: false,
          isDead: (c.lives ?? 20) <= 0
        }))

        setUsers(loadedUsers)

        localStorage.removeItem('cineclue_oauth_start')

        setIntroAnimationDone(true)
        setScreen('intro')
        setIsRestoring(false)
      }

      Browser.close().catch(() => {})
    })

    return listener
  }

  let listener

  setupDeepLinkLogin().then((l) => {
    listener = l
  })

  return () => {
    listener?.remove?.()
  }
}, [])

// 소셜 로그인 브라우저 닫기 감지
useEffect(() => {
  if (!ENABLE_SOCIAL_LOGIN) return
  if (!Capacitor.isNativePlatform()) return

  let listener
  let timer
  let disposed = false

  Browser.addListener('browserFinished', () => {

    clearTimeout(timer)

    timer = setTimeout(async () => {

      if (disposed) return
      if (oauthCallbackRef.current) return

      if (
        localStorage.getItem('cineclue_oauth_start') !== 'true'
      ) return

      const { data, error } =
        await supabase.auth.getSession()

      if (disposed || error) return
      if (oauthCallbackRef.current) return

      const user = data?.session?.user

      // 소셜 로그인 성공 상태라면 취소하지 않음
      if (user && !user.is_anonymous) return

      cancelOAuthLogin()

      showAppToast('로그인이 취소되었습니다.')

    }, 1500)

  }).then(l => {
    if (disposed) {
      l.remove()
    } else {
      listener = l
    }
  })

  return () => {
    disposed = true
    clearTimeout(timer)
    listener?.remove?.()
  }
}, [])









  // 로그인 //
  useEffect(() => {
    if (!supabase) return

    const { data: { subscription } } =

    supabase.auth.onAuthStateChange(

      (_event, session) => {

        setTimeout(async () => {

          const user = session?.user ?? null

          // 웹 OAuth 취소 또는 인증 실패 처리
          if (
            ENABLE_SOCIAL_LOGIN &&
            !Capacitor.isNativePlatform() &&
            _event === 'INITIAL_SESSION' &&
            localStorage.getItem('cineclue_oauth_start') === 'true' &&
            (!user || user.is_anonymous)
          ) {
            cancelOAuthLogin()
            showAppToast('로그인이 완료되지 않았습니다.')
          }

          // 소셜 로그인 성공 시 익명 계정 통합
          if (
            ENABLE_SOCIAL_LOGIN &&
            user &&
            !user.is_anonymous &&
            localStorage.getItem(ACCOUNT_MERGE_KEY)
          ) {
            setIsRestoring(true)

            try {
              await completeAccountMerge(user)
            } catch (e) {
              console.error('[Account Merge] 실패', e)

              setIsRestoring(false)

              alert(
                '게임 기록 통합에 실패했습니다. 앱을 다시 실행해 주세요.'
              )

              return
            }
          }

          setAuthChecked(true)

          if (!user && localStorage.getItem(AUTH_OWNER_KEY) && !isLoggingOutRef.current) {
            if (!recoveryLock.current && !nativeRecord.isBusy()) {
              setAuthConnectionLost(true)
            }
            return
          }

          if (nativeRecord.isBusy() || recoveryLock.current) return

          const owner = localStorage.getItem(AUTH_OWNER_KEY)

          if (user && owner && user.id !== owner) {
            setAuthConnectionLost(true)
            return
          }

          if (user && !owner) {
            localStorage.setItem(AUTH_OWNER_KEY, user.id)
          }

          setAuthUser(user)
          // 들어가기 과정에서 발생한 인증 이벤트는
          // enterCharacterScreen에서 직접 처리
          if (isEnteringRef.current || screenRef.current === 'intro') return

          if (user) {
            const oauthStart = ENABLE_SOCIAL_LOGIN

            ? localStorage.getItem('cineclue_oauth_start')

            : null
              
              if (

                screenRef.current === 'quiz' ||

                screenRef.current === 'castingQuiz'

              ) {
              console.warn('퀴즈 중 auth characters 로드 생략')
              return
            }

            const currentScreen = screenRef.current

              if (

                oauthStart === 'true' &&

                currentScreen === 'char'

              ) {

                setIsRestoring(true)

              }

            const result =
              await safeQuery(
                supabase
                  .from('characters')
                  .select('*')
                  .eq('auth_user_id', user.id),
                'load auth characters'
              )

            if (result?.error) {
              setIsRestoring(false)
              return
            }
            const data = result?.data || []
            if (data.length === 0) {
            if (
              screenRef.current !== 'quiz' &&
              screenRef.current !== 'castingQuiz'
            ) {
              setUsers([])
            }
            setPosterCount(0)
            if (ENABLE_SOCIAL_LOGIN && !user.is_anonymous) {
              localStorage.removeItem('cineclue_oauth_start')
              localStorage.removeItem('cineclue_session')
              setShowLogin(false)
            }
            setIsRestoring(false)
            return
          }

            const { count } = await supabase
              .from('collections')
              .select('*', {
                count: 'exact',
                head: true
              })
              .eq('user_id', user.id)
            setPosterCount(count || 0)

            const loadedUsers = await Promise.all(
              data.map(async c => {
                return {
                  charId: c.char_id,
                  nickname: c.nickname,
                  score: c.score || 0,
                  lives: c.lives ?? 20,
                  userId: c.auth_user_id,
                  isGuest: false, 
                  isDead: (c.lives ?? 20) <= 0
                }
              })
            )

            setUsers(loadedUsers)
            if (

              oauthStart === 'true' &&

              screenRef.current === 'char'

            ) {

              setIsRestoring(false)

            }
            setIsRestoring(false)

            if (
              _event === 'SIGNED_IN' &&
              oauthStart === 'true'
            ) {
              localStorage.removeItem('cineclue_oauth_start')
              setShowLogin(false)
            }
            return
          }

          if (!user) {

            if (isLoggingOutRef.current) return

            const sessionResult = await supabase.auth.getSession()

            const sessionUser =

              sessionResult?.data?.session?.user

            if (sessionUser) return

            const loadedUsers = loadUsers(null)

            setUsers(loadedUsers)

          }
        }, 0)
        }
      )

    return () =>
      subscription.unsubscribe()

  }, [supabase])


  useEffect(() => {
    if (!authChecked) return

    const saved =
      localStorage.getItem(
        'cineclue_current_session'
      )
    if (!saved) return
    try {
      const parsed = JSON.parse(saved)

      // 🔥 users 준비 안됐으면 복원 금지
      if (
        parsed.selChar &&
        users.some(
          u => u.charId === parsed.selChar
        )
      ) {
        setSelChar(parsed.selChar)
      }
      if (screenRef.current !== 'intro' && screenRef.current !== 'videoShop' && parsed.screen && parsed.screen !== 'intro') {

  setScreen(parsed.screen === 'char' ? 'grade' : parsed.screen)

}
    } catch (e) {
      console.error(e)
    }
  }, [authChecked, users])






  function saveUsers(users) {
    sessionStorage.setItem(
      'cineclue_guest_users',
      JSON.stringify(users)
    )
  }




  async function saveCharacterLivesToDb(nextLives) {
  if (!authUser?.id) return
  if (!currentUser?.userId) return
  const safeLives = Math.max(0, Math.min(nextLives, 20))
  await saveOnce(supabase, authUser.id, 'lives', { lives: safeLives })
}





  // 퀴즈 시작 종료시 현재 세션에 저장
  useEffect(() => {
    if (screen !== 'intro') {

    
      saveCurrentSession({
        screen: screen === 'quiz' ? 'grade' : screen === 'videoShop' ? 'grade' : screen,
        selChar
      })
    }
    if (screen === 'result') {
      saveCurrentSession({
        screen: 'result',
        selChar
      })
    }
  }, [screen, selChar])



  useEffect(() => {
    if (!isLoadingRecommend) return
    const seq = ['.', '..', '...']
    let idx = 0
    const t = setInterval(() => {
      idx = (idx + 1) % seq.length
      setLoadingDots(seq[idx])
    }, 320)
    return () => clearInterval(t)
  }, [isLoadingRecommend])




  useEffect(() => {
    if (lifeDelta === null) return
    const t = setTimeout(() => {
      setLifeDelta(null)
    }, 1000)   // 👉 시간 늘려도 됨
    return () => clearTimeout(t)
  }, [lifeDelta])



  useEffect(() => {
    if (showProfile) {
      setAnimateStats(false)
      setTimeout(() => {
        setAnimateStats(true)
      }, 60)
    }
  }, [showProfile, profileUser])



  useEffect(() => {
    setSelectedSuggestion(-1)
  }, [suggestions])




  async function prepareIntro() {
    if (introRunRef.current || nativeRecord.isBusy()) return
    introRunRef.current = true
    setIntroReady(false)
    setIntroProgress(0)
    const home = ['/icons/collection.webp', '/icons/trophy.webp',
      '/icons/ranking.webp', '/icons/settings.webp', ...MODE_IMAGES]
    const skinImages = Object.values(MODE_SKINS).flatMap(s => [
      s.background, s.failStamp, ...(s.hints || []),
      ...(['horror', 'sf', 'kr', 'anime', 'hk', 'thriller', 'action', 'romance', 'comedy'].includes(s.key)
        ? [...(s.answers || []), s.answerSelected, s.buttons.common, s.buttons.skipFill]
        : [s.buttons.common])
    ]).filter(Boolean)
    const required = new Set(home)
    const images = [...new Set([...home, '/no_poster.webp', ...skinImages])]
    const tasks = images.map(src => ({ required: required.has(src), run: async () => {
      const img = new Image()
      img.src = src
      await withTimeout(img.decode(), src, 12000)
    }}))
    tasks.push(...getIntroAudioTasks().map(run => ({ required: false, run })))
    const total = tasks.length + 1
    let done = 0
    let failed = false
    const tick = () => setIntroProgress(Math.round(++done * 100 / total))
    const profile = prepareIntroProfile().then(ok => { if (!ok) failed = true })
      .catch(e => { failed = true; if ((localRecovery() || Capacitor.isNativePlatform()) && /SESSION_NOT_ACTIVE|SESSION_REAUTH_REQUIRED/.test(e?.message || '')) setSessionBlocked(true); console.warn(e) }).finally(tick)
    let cursor = 0
    const worker = async () => {
      while (cursor < tasks.length) {
        const task = tasks[cursor++]
        try { await task.run() }
        catch (e) { if (task.required) failed = true; console.warn('Intro asset:', e) }
        finally { tick() }
      }
    }
    try {
      await Promise.all([profile, ...Array.from({length: 6}, worker)])
      if (failed) throw new Error('Required intro resources failed')
      entryErrorRef.current = false
      setIntroReady(true)
    } catch (e) {
      entryErrorRef.current = true
      setHasNetworkError(true)
    } finally {
      introRunRef.current = false
    }
  }

  useEffect(() => {
    if (!nativeRecord.handoffRecovering && !nativeRecord.isBusy() && !sessionBlocked && !authConnectionLost && screen === 'intro' && authChecked && !isRestoring && !hasNetworkError && !introReady) {
      prepareIntro()
    }
    if (screen !== 'intro') setIntroReady(false)
  }, [screen, authChecked, isRestoring, hasNetworkError, introReady, sessionBlocked, authConnectionLost, nativeRecord.handoffRecovering, nativeRecord.busy])

  function enterCharacterScreen() {
    if (!introReady || unlockPending || isEnteringRef.current || nativeRecord.isBusy()) return
    setScreen('grade')
  }



/*
  useEffect(() => {
    if (!showProfile) return
    if (!supabase || !selChar) return
    const targetCharId = profileTarget || selChar
    let cancelled = false
      setProfileStats(null)
    const run = async () => {
      const profile = await getProfileStats(
        supabase,
        targetCharId
      )
      if (!cancelled) {
        setProfileStats(profile)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [showProfile, supabase, selChar, profileTarget])
  */



  useEffect(() => {
    if (pendingLifeDelta !== null) {
      setLifeDelta(pendingLifeDelta)
      setPendingLifeDelta(null)
    }
  }, [qi])



  // 자동입력시 전체영화 로딩
  useEffect(() => {
    if (!supabase) return
    if (screen !== 'quiz') return
    if (quizMode !== 'subjective') return
    if (allMovies.length > 0) return
    fetchAllMovies().then(data => {
      setAllMovies(data)
    })
  }, [supabase, screen, quizMode, allMovies.length])




  useEffect(() => {
    setSuggestions([])
    setInput('')
  }, [qi])


  useEffect(() => {
    if (screen !== 'quiz') return
    if (quizMode !== 'objective') return
    if (!pool[qi]) return
    setChoices(pool[qi].choices || [])
  }, [screen, qi, quizMode, pool])


  

  useEffect(() => {
    const t = setTimeout(() => {
      setReady(true)
    }, 1200) // 🔥 여기 숫자로 타이밍 조절
    return () => clearTimeout(t)
  }, [])


  useEffect(() => {
    if (screen !== 'result') return
    if (!currentUserId || !selChar) return
    fetchGenreStats(currentUserId, selChar)
      .then(setGenreStats)
  }, [screen, currentUserId, selChar])


  useEffect(() => {
    if (screen === 'result' && resultView === 'ranking') {
      setRankingRevealDone(false)
      const t = setTimeout(() => {
        setRankingRevealDone(true)
      }, 650)
      return () => clearTimeout(t)
    }
  }, [screen, resultView])


  useEffect(() => {
    if (screen === 'result') {
      setShowProfile(false)   // 🔥 무조건 초기화
    }
  }, [screen])


  useEffect(() => {
    setWrongCount(0)
    setLockChoice(false)
    setSelectedChoice(null)
    setProgress(0)
    setButtonActive(false)
  }, [qi])


  const restoreAuthCharacters = async () => {
    if (!supabase) return

    const sessionResult = await supabase.auth.getSession()
    const user = sessionResult?.data?.session?.user

    if (!user) return false

    if (
      ENABLE_SOCIAL_LOGIN &&
      !user.is_anonymous &&
      localStorage.getItem(ACCOUNT_MERGE_KEY)
    ) {
      try {
        await completeAccountMerge(user)
      } catch (e) {
        console.error('[Account Merge] 복귀 처리 실패', e)
        return false
      }
    }
    setAuthUser(user)

    if (screen === 'quiz' || screen === 'castingQuiz' || screen === 'result') {
      console.warn('게임 중 auth characters 로드 생략')
      return

    }

    const result = await safeQuery(
      supabase
        .from('characters')
        .select('*')
        .eq('auth_user_id', user.id),
      'restore auth characters'
    )

    if (!result || result.error) {
      console.warn('복귀 캐릭터 로드 실패 - 기존 users 유지')
      return false
    }

    const data = result.data || []

    if (data.length === 0) {
      console.warn('복귀 캐릭터 없음 - 기존 users 유지')
      return false
    }

    setUsers(data.map(c => ({
      charId: c.char_id,
      nickname: c.nickname,
      score: c.score || 0,
      lives: c.lives ?? 20,
      userId: c.auth_user_id,
      isGuest: false, 
      isDead: (c.lives ?? 20) <= 0
    })))

    return true
  }

  // Keep listeners stable; callbacks always see the latest committed game state.
  lifecycleRef.current = {
    pause() {
      if (isAdShowingRef.current || backgroundStartedAtRef.current !== null) return
      backgroundStartedAtRef.current = Date.now()
      isPausedRef.current = true
      pauseAudioForBackground()
      clearInterval(timerRef.current)
      timerRef.current = null
      if (screen !== 'quiz' && screen !== 'castingQuiz' && !deathMessage && (!ENABLE_SOCIAL_LOGIN || localStorage.getItem('cineclue_oauth_start') !== 'true')) {
        try { saveAppSnapshot() } catch (e) { console.warn('snapshot failed', e) }
      }
      setResumeNotice(false)
      if (screen === 'quiz' || screen === 'castingQuiz') setResumePending(true)
    },
    resume() {
      if (document.hidden || nativeInactiveRef.current || backgroundStartedAtRef.current === null) return
      const elapsed = Date.now() - backgroundStartedAtRef.current
      backgroundStartedAtRef.current = null
      forceCharOnResumeRef.current = false
      isPausedRef.current = false
      if (isAdShowingRef.current || deathMessage || reviveLockRef.current ||
          (ENABLE_SOCIAL_LOGIN && localStorage.getItem('cineclue_oauth_start') === 'true')) {
        setResumePending(false)
        return
      }
      if (elapsed >= BACKGROUND_LIMIT_MS && currentUser && screen !== 'intro' && screen !== 'videoShop') {
            setTrailerKey(null)
            setShowMovieCard(false)
            setMovieCard(null)
            setShowRecommendModal(false)
            setRecommendMovie(null)

            setPool([])
            setQi(0)
            setSh(1)
            answerDifficultyRequestRef.current = null
            setAnswerDifficulty(null)
            setAnswered(false)
            setFb('')
            setFbt('')
            setInput('')
            setMode(null)
            setComboStreak(0)
            setCrazyStreak(0)
            setResults([])
            setProgress(0)
            setButtonActive(false)
            setTimerStartedAt(null)
            setQuestionReady(false)

            setCastingQuiz(null)
            setSelectedAnswer(null)
            setCastingRevealedCount(1)

            setShowSettings(false)
            setSettingsPage(null)
            setShowProfile(false)
            setShowLogin(false)
            setScreen('grade')
        setIsRestoring(false)
        setResumePending(false)
        setResumeTick(v => v + 1)
        return
      }
      if (screen === 'quiz' && questionReady && !answered && timerStartedAt && !networkFailed() && !clockHold.current) {
        const percent = Math.min(100, (Date.now() - timerStartedAt) / (duration * 1000) * 100)
        setSkipTimerAnimation(true)
        setProgress(percent)
        setButtonActive(percent >= 100)
      }
      setResumeTick(v => v + 1)
      if (screen !== 'quiz' && screen !== 'castingQuiz') setResumePending(false)
    }
  }

  useEffect(() => {
    const pause = () => lifecycleRef.current?.pause()
    const resume = () => lifecycleRef.current?.resume()
    const visibility = () => document.hidden ? pause() : resume()
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', resume)
    window.addEventListener('focus', resume)
    let disposed = false
    let listener
    if (Capacitor.isNativePlatform()) {
      App.addListener('appStateChange', ({ isActive }) => {
        nativeInactiveRef.current = !isActive
        if (isActive) resume(); else pause()
      }).then(handle => { if (disposed) handle.remove(); else listener = handle }).catch(console.error)
    }
    return () => {
      disposed = true
      listener?.remove()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', pause)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('focus', resume)
    }
  }, [])

  useEffect(() => {
    if (!resumePending || isPausedRef.current || networkBlocked || clockHold.current) return
    const timer = setTimeout(() => setResumeNotice(true), 200)
    return () => clearTimeout(timer)
  }, [resumePending, resumeTick])




 useEffect(() => {
  if (screen !== 'quiz' || answered || !questionReady) { clockHold.current = null; return }
  if (networkBlocked || isSubmitting) {
    if (!clockHold.current) clockHold.current = { qi, at: Date.now() }
    clearInterval(timerRef.current); timerRef.current = null
  } else if (clockHold.current) {
    const hold = clockHold.current; clockHold.current = null
    if (hold.qi === qi && timerStartedAt) setTimerStartedAt(timerStartedAt + Math.max(0, Date.now() - hold.at))
  }
}, [networkBlocked, isSubmitting, screen, qi, answered, questionReady, timerStartedAt])

 useEffect(() => {
  if (networkBlocked || isSubmitting || clockHold.current) return
  if (screen !== 'quiz') return
  if (deathMessage) return
  if (!questionReady) return
  if (answered) return
  if (isPausedRef.current) return
  if (isRestoring || resumePending) return
  clearInterval(timerRef.current)
  timerRef.current = null
  const start = timerStartedAt || Date.now()
  if (!timerStartedAt) {
    setTimerStartedAt(start)
    }
    timerRef.current = setInterval(() => {
      if (isPausedRef.current || networkFailed() || submitLock.current || clockHold.current) return
      if (isRestoring) return
      const elapsed = (Date.now() - start) / 1000
      const percent = Math.min(
        (elapsed / duration) * 100,
        100
      )
      setProgress(percent)
      setButtonActive(percent >= 100)
      if (elapsed >= duration) {
        if (!answered) {
          doSkip()
        }
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }, 100)
    return () => {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [
    qi,
    screen,
    quizMode,
    answered,
    questionReady,
    resumeTick,
    resumePending,
    timerStartedAt,
    isRestoring, 
    deathMessage, networkBlocked, isSubmitting
  ])


  async function saveCollection(movie) {
    if (!Capacitor.isNativePlatform()) return
    if (!authUser) return
    if (!supabase) return
    // 포스터 없으면 컬렉션 저장 안 함
    if (!movie?.poster_path) {
      return
    }
    try {
      const round = collectionRoundRef.current
      const tracked = round?.userId === String(authUser.id) ? round : null
      const write = saveOnce(supabase, authUser.id, 'collection', {
        movie_id: movie.id, movie_title: movie.title,
        movie_data: Object.fromEntries(Object.entries(movie).filter(([key]) => key !== 'roundWatchProviders')),
        viewed_at: new Date().toISOString()
      })
      const task = write.then(data => {
        if (data?.inserted) {
          if (tracked) tracked.acquired += Number(data.inserted)
          setPosterCount(prev => prev + data.inserted)
        }
      })
      if (tracked) tracked.pending.add(task)
      try { await task } finally { tracked?.pending.delete(task) }
    } catch (err) {
      console.error('collection save error', err)
    }
  }




  async function fetchGenreStats(user_id, character_id) {

    const result =

      await safeQuery(

        supabase

          .from('user_genre_stats')

          .select(

            'genre, attempt_count, correct_count, total_score'

          )

          .eq('user_id', user_id)

          .eq('character_id', character_id),

        'fetch genre stats'

      )

    return result?.data || []

  }

  //객관식 선택지 생성 함수
  function buildChoices(correctMovie, allMovies) {
    const pool = allMovies.filter(m => m.id !== correctMovie.id)
    const shuffled = [...pool].sort(() => Math.random() - 0.5)
    const wrong = shuffled.slice(0, Math.min(3, pool.length))
    // 👉 여기까지 먼저 만들고
    const options = [...wrong, correctMovie].map(m => m.title)
    // 👉 그 다음 셔플
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
        ;[options[i], options[j]] = [options[j], options[i]]
    }
    return options
  }


  async function fetchWatchProviders(movieId) {
    return fetchMovieOtt(movieId)
  }

  async function preloadMovieOtt(movieId) {
    let timer
    try {
      return await Promise.race([
        fetchMovieOtt(movieId),
        new Promise(resolve => {
          timer = setTimeout(() => resolve([]), 2000)
        })
      ])
    } finally {
      clearTimeout(timer)
    }
  }

  // Home movie lookup: no collection or gameplay writes.
  async function openSearchMovie(id, signal) {
    const { data: movie, error } = await supabase.from('movies')
      .select('*').eq('id', id).abortSignal(signal).single()
    if (error || !movie || signal.aborted) throw error || new Error('Movie unavailable')
    const card = {
      ...movie,
      credits: movie.tmdb_credits || movie.credits || null,
      production_countries: movie.tmdb_production_countries || movie.production_countries || [],
      genres: Array.isArray(movie.genres) ? movie.genres : [],
      youtubeKey: movie.youtube_key || movie.youtubeKey || null
    }
    const urls = [posterSrc(card, "w500"),
      card.backdrop_path ? `https://image.tmdb.org/t/p/w780${card.backdrop_path}` : null].filter(Boolean)
    const warm = url => new Promise(resolve => {
      const img = new Image()
      const done = () => { clearTimeout(timer); signal.removeEventListener('abort', done); img.onload = img.onerror = null; resolve() }
      const timer = setTimeout(done, 2500)
      signal.addEventListener('abort', done, { once: true })
      img.onload = img.onerror = done
      img.src = url
    })
    const [providers] = await Promise.all([
      preloadMovieOtt(card.id),
      Promise.all(urls.map(warm))
    ])
    if (signal.aborted) return
    setWatchProviders(providers)
    setMovieCard(card)
    setMovieCardFlipped(false)
    setShowMovieCard(true)
  }

  async function loadMovieDetail(movie) {
    setShowRecommendModal(false)

    const watchProviders = await preloadMovieOtt(movie.id)
    setWatchProviders(watchProviders)

    setMovieCard(movie)
    setMovieCardFlipped(false)
    setShowMovieCard(true)
  }

  async function loadTMDB(movie) {

    // DB 상세 메타데이터가 동기화된 경우 API 호출 생략
    if (movie.tmdb_id && movie.tmdb_detail_synced_at) {
      return {
        id: movie.tmdb_id,
        media_type: movie.tmdb_media_type || 'movie',
        poster_path: movie.poster_path || null,
        backdrop_path: movie.backdrop_path || null,
        overview: movie.overview || '',
        release_date: movie.release_date || '',
        vote_average: movie.vote_average ?? null,
        credits: movie.tmdb_credits || null,
        production_countries:
          movie.tmdb_production_countries || [],
        youtubeKey: movie.youtube_key || null
      }
    }
    const TMDB_KEY =
      process.env.NEXT_PUBLIC_TMDB_KEY
    try {

      async function searchTMDB(type) {

        const res = await fetch(
          `https://api.themoviedb.org/3/search/${type}?api_key=${TMDB_KEY}&query=${encodeURIComponent(movie.title)}&language=ko-KR`
        )

        if (!res.ok) return null
        const data = await res.json()
        const countryLangMap = {
          한국: 'ko',
          미국: 'en',
          일본: 'ja',
          중국: 'zh',
          홍콩: 'zh',
          프랑스: 'fr',
          영국: 'en'
        }
        return data.results?.find(tmdb => {
          const tmdbYear =
            (tmdb.release_date || tmdb.first_air_date)
              ?.slice(0, 4)
          const yearDiff =
            Math.abs(Number(tmdbYear) - Number(movie.year))
          const nearYear =
            yearDiff <= 3
          const movieLang =
            countryLangMap[movie.country]
          const sameLang =
            !movieLang || tmdb.original_language === movieLang
          return nearYear && sameLang
        }) || null

     }

    let mediaType = movie.tmdb_media_type || 'movie'

    let found = movie.tmdb_id

      ? { id: movie.tmdb_id }

      : await searchTMDB(mediaType)

    if (!found && mediaType === 'movie') {

      mediaType = 'tv'

      found = await searchTMDB('tv')

    }

    if (!found) {
      return {}
    }

    const detailRes = await fetch(
      `https://api.themoviedb.org/3/${mediaType}/${found.id}?api_key=${TMDB_KEY}&language=ko-KR&append_to_response=credits,videos`
    )

    if (!detailRes.ok) {
      return {
        ...found,
        media_type: mediaType
      }
    }

    const detail = await detailRes.json()

    const trailer =
      detail.videos?.results?.find(v =>
        v.site === 'YouTube' &&
        v.type === 'Trailer'
      ) ||
      detail.videos?.results?.find(v =>
        v.site === 'YouTube'
      )

    const youtubeKey =
      trailer?.key || null

    return {
      ...detail,
      media_type: mediaType,
      youtubeKey
    }

  } catch (e) {

    console.error(
      'TMDB preload 실패',
      e
    )

    return {}

  }

}



  function formatPlayTime(sec) {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    if (h > 0) return `${h}시간 ${m}분`
    return `${m}분`
  }


  function triggerDeath() {
    clearInterval(timerRef.current)
    timerRef.current = null
    inputRef.current?.blur()
    isPausedRef.current = true
    setIsRevived(false)
    setDeathMessage(true)
  }

  async function handleRevive() {
    if (!Capacitor.isNativePlatform()) { requireMobileApp(); return }

    if (!deathMessage || reviveLockRef.current) return
    if (!authUser?.id) return

    reviveLockRef.current = true
    setIsReviving(true)

    try {

      // OFF 상태에서는 기존 웹 무료 부활 유지
      if (Capacitor.isNativePlatform() || webAdsEnabled) {
        const success = await showRewardedLifeAd()

        if (!success) return
      }

      // 부활 시 생명 10개
      const revivedLives = 10

      // DB에 생명 저장
      await saveOnce(supabase, authUser.id, 'revive', {})
      setTrophyWallet(prev => prev.userId === authUser.id && prev.data
        ? { ...prev, data: { ...prev.data, lives: 10, max_lives: 10 } }
        : prev)
      setTrophyRetry(v => v + 1)

      // 현재 사용자 상태 복원
      setUsers(prev => prev.map(u =>
        u.userId === authUser.id
          ? {
              ...u,
              lives: revivedLives,
              isDead: false
            }
          : u
      ))

      setLifeDelta(revivedLives)

      // 무덤 → 캐릭터 전환
      setIsRevived(true)
      playSound('revival')

      await new Promise(resolve =>
        setTimeout(resolve, 2500)
      )

      // 부활 연출 종료
      setDeathMessage(false)
      setIsRevived(false)
      forceCharOnResumeRef.current = false
      isPausedRef.current = false
      // 퀴즈 진행 중 사망한 경우에만 퀴즈 재개
      if (screen === 'quiz') {
        setResumeTick(v => v + 1)
      }
      resumeBgmByScreen()

    } catch (error) {

      console.error('revive failed', error)
      showAppToast('부활하지 못했습니다. 다시 시도해 주세요.')

    } finally {

      setIsReviving(false)
      reviveLockRef.current = false

    }
  }

  async function handleRestart() {
    if (!deathMessage || reviveLockRef.current) return
    if (!authUser?.id) return

    reviveLockRef.current = true
    setIsReviving(true)

    try {
      // DB 점수 초기화 및 생명 회복
      await saveOnce(supabase, authUser.id, 'restart', {})
      setTrophyWallet(prev => prev.userId === authUser.id && prev.data
        ? { ...prev, data: { ...prev.data, lives: 20, max_lives: 20 } }
        : prev)
      setTrophyRetry(v => v + 1)

      // 사용자 상태 초기화
      setUsers(prev => prev.map(u =>
        u.userId === authUser.id
          ? {
              ...u,
              score: 0,
              lives: 20,
              isDead: false
            }
          : u
      ))

      // 타이머 정지
      clearInterval(timerRef.current)
      timerRef.current = null

      // 점수 초기화
      setScore(0)
      setRoundStartScore(0)

      // 기존 퀴즈 초기화
      setPool([])
      setResults([])
      setQi(0)
      setSh(1)
      answerDifficultyRequestRef.current = null
      setAnswerDifficulty(null)
      setAnswered(false)
      setInput('')
      setFb('')
      setFbt('')
      setQuestionReady(false)
      setIsSubmitting(false)

      // 일시정지 상태 해제
      isPausedRef.current = false
      forceCharOnResumeRef.current = false
      skipLockRef.current = false

      // 사망 오버레이 종료
      setDeathMessage(false)
      setIsRevived(false)

      // 모드 선택 화면으로 이동
      setScreen('grade')

    } catch (error) {
      console.error('restart failed', error)
      showAppToast('초기화하지 못했습니다. 다시 시도해 주세요.')

    } finally {
      setIsReviving(false)
      reviveLockRef.current = false
    }
  }


  function toggleGrade(id) {
    setSelGrade(id)
  }

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      initWebAds(bgmOn || sfxOn)
    }
  }, [bgmOn, sfxOn])

  async function showWebReward(name, setPreparing, rewardText) {
    if (!webAdsEnabled) {
      showAppToast('웹 이용은 준비 중입니다')
      return false
    }
    if (isAdShowingRef.current) return false
    isAdShowingRef.current = true
    setPreparing(true)
    let paused = false
    try {
      const result = await requestWebReward(name, rewardText, () => {
        setPreparing(false)
        paused = true
        stopBgm()
      })
      if (result === 'unavailable') showAppToast('광고를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
      return result === 'rewarded'
    } catch (error) {
      console.error('[Web Ads]', error)
      showAppToast('광고를 불러오지 못했습니다')
      return false
    } finally {
      setPreparing(false)
      isAdShowingRef.current = false
      if (paused) resumeBgmByScreen()
    }
  }

  async function showRewardedAd() {
    if (!Capacitor.isNativePlatform()) return showWebReward('reveal-answers', setIsPreparingAd, '정답 공개 및 포스터 획득')
    if (isAdShowingRef.current) return false
    isAdShowingRef.current = true
    stopBgm()
    setIsPreparingAd(true)

    return new Promise(async (resolve) => {
      let rewardListener
      let closeListener
      let rewarded = false
      let resolved = false

      const finish = (success = rewarded) => {
        if (resolved) return
        resolved = true

        rewardListener?.remove()
        closeListener?.remove()

        setIsPreparingAd(false)     
        isAdShowingRef.current = false   
        recoverAudioAfterAd()
        resumeBgmByScreen()

        resolve(success)
      }

      try {
        rewardListener = await AdMob.addListener(
          RewardAdPluginEvents.Rewarded,
          () => {
            rewarded = true
            // Wait for Dismissed on both native platforms before resuming BGM.
          }
        )

        closeListener = await AdMob.addListener(
          RewardAdPluginEvents.Dismissed,
          () => {
            finish()
          }
        )

        await AdMob.prepareRewardVideoAd({

          adId: Capacitor.getPlatform() === 'ios'

            ? IOS_REWARD_AD_ID

            : REWARD_AD_ID,

          npa: Capacitor.getPlatform() === 'ios'

        })

        setIsPreparingAd(false)

        await AdMob.showRewardVideoAd()

      } catch (error) {

        console.error('[AdMob Error]', JSON.stringify(error), error?.message)

        showAppToast('광고를 불러오지 못했습니다')

        finish(false)

      }
    })
  }

  
async function showRewardedLifeAd() {
  if (!Capacitor.isNativePlatform()) { requireMobileApp(); return false }
  if (isAdShowingRef.current) return false
  isAdShowingRef.current = true
  stopBgm()
  setIsPreparingLifeAd(true)

  return new Promise(async (resolve) => {
    let rewardListener
    let closeListener
    let rewarded = false
    let resolved = false

    const finish = (success = rewarded) => {
      if (resolved) return
      resolved = true

      rewardListener?.remove()
      closeListener?.remove()

      setIsPreparingLifeAd(false)
      isAdShowingRef.current = false
      recoverAudioAfterAd()
      resumeBgmByScreen()

      resolve(success)
    }

    try {
      rewardListener = await AdMob.addListener(
        RewardAdPluginEvents.Rewarded,
        () => {
          rewarded = true
        }
      )

      closeListener = await AdMob.addListener(
        RewardAdPluginEvents.Dismissed,
        () => {
          finish()
        }
      )

      await AdMob.prepareRewardVideoAd({
        adId: Capacitor.getPlatform() === 'ios'
          ? IOS_REWARD_LIFE_AD_ID
          : REWARD_LIFE_AD_ID,
        npa: Capacitor.getPlatform() === 'ios'
      })

      setIsPreparingLifeAd(false)

      await AdMob.showRewardVideoAd()

    } catch (error) {

  console.error('[AdMob Error]', JSON.stringify(error), error?.message)

  showAppToast('광고를 불러오지 못했습니다')

  finish(false)

}
  })
}

async function purchaseFakeTrophies() {
  if (!Capacitor.isNativePlatform()) return { status: 'unavailable' }
  if (!authUser?.id || networkBlocked || isAdShowingRef.current) {
    return { status: 'unavailable' }
  }

  const userId = authUser.id
  const platform = Capacitor.getPlatform()

  if (!['ios', 'android'].includes(platform)) {
    return { status: 'unavailable' }
  }

  isAdShowingRef.current = true
  stopBgm()

  let requestId = null
  let rewarded = false
  let adShown = false
  const listeners = []

  try {
    const { data, error } = await supabase
      .rpc('cineclue_begin_fake_trophy_ad', {
        p_platform: platform
      })
      .abortSignal(AbortSignal.timeout(8000))

    if (error || !data) {
      throw error || new Error('Missing ad request')
    }

    requestId = data

    const { data: session } = await supabase.auth.getSession()
    if (session?.session?.user?.id !== userId) {
      return { status: 'unavailable' }
    }

    await new Promise(async (resolve, reject) => {
      let settled = false

      const finish = error => {
        if (settled) return
        settled = true
        if (error) reject(error)
        else resolve()
      }

      try {
        listeners.push(await AdMob.addListener(
          RewardAdPluginEvents.Rewarded,
          () => { rewarded = true }
        ))

        listeners.push(await AdMob.addListener(
          RewardAdPluginEvents.Showed,
          () => { adShown = true }
        ))

        listeners.push(await AdMob.addListener(
          RewardAdPluginEvents.Dismissed,
          () => finish()
        ))

        listeners.push(await AdMob.addListener(
          RewardAdPluginEvents.FailedToShow,
          () => finish(new Error('Ad failed to show'))
        ))

        await AdMob.prepareRewardVideoAd({
          adId: platform === 'ios'
            ? 'ca-app-pub-9833499589161859/3196500084'
            : 'ca-app-pub-9833499589161859/3004928396',
          npa: platform === 'ios',
          ssv: {
            userId: userId,
            customData: requestId
          }
        })

        await AdMob.showRewardVideoAd()

      } catch (error) {
        finish(error)
      }
    })

  } catch (error) {
    console.error('[Fake trophy ad]', error)
    if (!adShown && !rewarded) {
      return { status: 'error' }
    }

  } finally {
    await Promise.allSettled(
      listeners.map(listener => listener.remove())
    )

    isAdShowingRef.current = false
    recoverAudioAfterAd()
    resumeBgmByScreen()
  }

  if (!requestId) return { status: 'error' }

  // The client reward event never grants trophies.
  // Only a verified server record can confirm the reward.
  const attempts = rewarded ? 15 : 2

  for (let i = 0; i < attempts; i++) {
    try {
      const { data: session } = await supabase.auth.getSession()

      if (session?.session?.user?.id !== userId) {
        return { status: 'pending' }
      }

      const { data, error } = await supabase
        .rpc('cineclue_fake_trophy_ad_status', {
          p_request_id: requestId
        })
        .abortSignal(AbortSignal.timeout(5000))

      if (!error && data?.verified === true) {
        setTrophyRetry(v => v + 1)

        return {
          status: 'verified',
          granted: Number(data.granted),
          available: Number(data.available_fake_trophies)
        }
      }

    } catch (error) {
      console.warn('[Fake trophy status]', error)
    }

    if (i < attempts - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }

  setTrophyRetry(v => v + 1)

  return {
    status: rewarded ? 'pending' : 'cancelled'
  }
}


async function handleShowAnswers() {
  if (!Capacitor.isNativePlatform()) { requireMobileApp(); return }
  const hiddenMovies = results.filter(r => r.correct !== true && r.id != null && !showAnswers.includes(r.id))
  if (!hiddenMovies.length || isAdShowingRef.current ||
      answerRevealLock.current || networkFailed()) return

  answerRevealLock.current = true

  try {
    if (instantAnswerRemaining() <= 0) {
      showAppToast("트로피 획득 후 '오답 바로 보기'를 이용하세요.")
      return
    }

    setShowAnswers(prev => [...new Set([...prev, ...hiddenMovies.map(r => r.id)])])
    await Promise.all([...new Map(hiddenMovies.map(r => [r.id, r])).values()].map(saveCollection))
  } catch (e) {
    showAppToast('정답을 공개하지 못했습니다')
  } finally {
    answerRevealLock.current = false
  }
}


  useEffect(() => {
    if (screen !== 'result') {
      resultSavedRef.current = false
      return
    }
    

    if (!supabase || !results?.length) return

    if (resultSavedRef.current) return

    if (!currentUser?.userId) return

    // 계정 전환 및 복원 중에는 점수 저장 금지

    if (isRestoring || isLoggingOutRef.current) return

    if (ENABLE_SOCIAL_LOGIN) {
      if (accountMergePromiseRef.current) return

      if (localStorage.getItem(ACCOUNT_MERGE_KEY)) return

      if (localStorage.getItem('cineclue_oauth_start') === 'true') return
    }
    // 현재 캐릭터와 인증 계정 일치 확인

    if (!authUser?.id) return

    if (String(currentUser.userId) !== String(authUser.id)) return

    resultSavedRef.current = true

    const safeNickname = currentUser?.nickname || nickname || 'USER'
    const userId = String(currentUser?.userId)
    const run = async () => {
      await saveLog({
        supabase,
        userId,
        charId: selChar,
        movie: { id: null },
        hintUsed: 0,
        score: score - roundStartScore,
        comboMode: null,
        isCorrect: true,
        nickname: currentUser.nickname,
        log_type: 'result',
        quizMode
      })

      profileVersionsRef.current.set(userId, (profileVersionsRef.current.get(userId) || 0) + 1)
      if (Capacitor.isNativePlatform()) setTrophyRetry(v => v + 1)
      const data = await loadRanking({ supabase })
      setRanking(data)
    }
    run().catch(error => { console.error('result save failed', error); showAppToast('결과 저장 실패. 콘솔을 확인해 주세요.') })
  }, [screen, supabase, users, selChar, selGrade, nickname, roundStartScore, results])

  useEffect(() => {
    if (!resumePending || isPausedRef.current || networkBlocked || clockHold.current) return
    if (screen === 'quiz') {
      if (loading || !questionReady || !pool?.[qi] || isSubmitting || skipLockRef.current || showSpinner) return
      if (!answered && timerStartedAt && Date.now() - timerStartedAt >= duration * 1000) {
        void doSkip()
        return
      }
    }
    setResumePending(false)
    setResumeNotice(false)
    setSkipTimerAnimation(false)
  }, [resumePending, resumeTick, screen, loading, questionReady, pool, qi, answered, isSubmitting, showSpinner, timerStartedAt, duration, networkBlocked])

  const [isLevelCompleted, setIsLevelCompleted] = useState(false)
  const char = CHARS.find(c => c.id === selChar)





  // 결과 화면 순차 노출 + 점수 카운트
useEffect(() => {
  if (screen !== 'result') return
  if (results.length === 0) return

  setResultView('score')

  if (skipResultAnimation) {
    setDisplayScore(score)
    setVisibleResults(results.length + 1)
    return
  }

  setDisplayScore(roundStartScore)
  setVisibleResults(0)

  const timers = []

  results.forEach((r, i) => {
    const landingTime = 520 + i * 220

    timers.push(setTimeout(() => {
      setVisibleResults(i + 1)
    }, landingTime))
  })

  // 모든 점수 이동 완료 후 하단 버튼 노출
  timers.push(setTimeout(() => {
    setDisplayScore(score)
    setVisibleResults(results.length + 1)
  }, 520 + (results.length - 1) * 220 + 2000))

  return () => {
    timers.forEach(clearTimeout)
  }
}, [screen, results, skipResultAnimation])


  useEffect(() => {
    if (screen !== 'result' || resultView !== 'ranking') return
    if (!supabase) return
    const run = async () => {
      const data = await loadRanking({ supabase })
      setRanking(data)
    }
    run()
  }, [screen, resultView, supabase])



  function handleCharClick(charId) {


    const target = users.find(u => u.charId === charId)

    // 🔥 1. 기존 캐릭터 있음
    if (target) {
      // 👉 죽은 캐릭터 → 부활 팝업
      if (target?.isDead) {
        return
      }
      // 👉 살아있는 캐릭터 → 선택
      setSelChar(charId)
      return
    }
    // 🔥 2. 신규 캐릭터 (기존 로직 유지)
    setSelChar(charId)
    setTempChar(charId)
    setShowNameModal(true)
  }


  async function getRandomMovieByCountry(country) {
    if (!supabase) return null
    let query = supabase

      .from('movies')

      .select('*')

      .not('poster_path', 'is', null)

      .neq('poster_path', '')
    switch (country) {
      case '미국':
        query = query.ilike('country', '%미국%')
        break
      case '한국':
        query = query.ilike('country', '%한국%')
        break
      case '일본':
        query = query.ilike('country', '%일본%')
        break
      case '홍콩':
        query = query.or(
          'country.ilike.%홍콩%,country.ilike.%중국%,country.ilike.%대만%'
        )
        break
      case '영국':
        query = query.ilike('country', '%영국%')
        break
      case '프랑스':
        query = query.ilike('country', '%프랑스%')
        break
      default:
        break
    }
    const { data, error } = await safeQuery(
      query,
      `getRandomMovieByCountry(${country})`
    )
    if (error || !data?.length) return null
    return shuffle(data.filter(m => m.poster_path?.trim()))[0] || null
  }


  function getCastingRandomCountry() {
    const r = Math.random()
    if (r < 0.68) return '미국'
    if (r < 0.93) return '한국'
    if (r < 0.96) return '일본'
    if (r < 0.98) return '영국'
    if (r < 0.99) return '중국'
    return '영국'
  }

  async function getRandomMovie(selGrade) {
  if (!supabase) return null

  let query = supabase

    .from('movies')

    .select('*')

    .not('poster_path', 'is', null)

    .neq('poster_path', '')

  // 캐스팅 퀴즈는 일단 전체 영화 기준
  if (selGrade !== 'casting' && selGrade !== 'all') {
    const g = selGrade

    if (g === '2020s') query = query.gte('year', 2020)
    if (g === '2010s') query = query.gte('year', 2010).lt('year', 2020)
    if (g === '2000s') query = query.gte('year', 2000).lt('year', 2010)
    if (g === '1990s') query = query.gte('year', 1990).lt('year', 2000)
    if (g === 'old') query = query.lt('year', 1990)
    if (g === 'horror') query = query.ilike('final_genre', '%공포%')
    if (g === 'hk') query = query.or('country.ilike.%홍콩%,country.ilike.%중국%,country.ilike.%대만%,country.ilike.%일본%')
    if (g === 'sf') query = query.ilike('final_genre', '%SF%')
    if (g === 'kr') query = query.ilike('country', '%한국%')
    if (g === 'anime') query = query.eq('final_genre', '애니메이션')
    if (g === 'thriller') query = query.eq('final_genre', '미스터리/스릴러')
    if (g === 'romance') query = query.eq('final_genre', '로맨스')
    if (g === 'action') query = query.ilike('final_genre', '%액션%')
    if (g === 'comedy') query = query.ilike('final_genre', '%코미디%')
  }

  const from = Math.floor(Math.random() * 500)

  const { data = [] } = await safeQuery(
    query.range(from, from + 30),
    'get random movie'
  )

  if (!data.length) return null

  return shuffle(data.filter(m => m.poster_path?.trim()))[0] || null
}

function isKoreanOrEnglishName(name = '') {

  return /[가-힣A-Za-z]/.test(name)

}

async function getActorsFromMovie(movie) {

  if (!movie) return []

  const tmdb = await loadTMDB(movie)

  return tmdb?.credits?.cast

    ?.filter(a =>

      a.profile_path &&

      isKoreanOrEnglishName(a.name || a.original_name)

    )

    ?.slice(0, 12)

    ?.map(a => ({

      id: a.id,

      name: a.name || a.original_name,

      profile: `https://image.tmdb.org/t/p/w185${a.profile_path}`

    })) || []

}

async function createCastingQuiz() {
  let movie = null
  let hintActors = []

  for (let i = 0; i < 15; i++) {
    const country = getCastingRandomCountry()
    const candidate = await getRandomMovieByCountry(country)
    if (!candidate) continue
    const tmdb = await loadTMDB(candidate)
    const actors = await getActorsFromMovie(candidate)

    if (actors.length >= 3 && tmdb?.poster_path) {
      movie = {
        ...candidate,
        ...tmdb,
        id: candidate.id,
        tmdb_id: tmdb.id,
        poster_path: tmdb.poster_path,
        backdrop_path: tmdb.backdrop_path,
        overview: tmdb.overview,
        vote_average: tmdb.vote_average,
        genres: tmdb.genres,
        release_date: tmdb.release_date || candidate.year,
      }
      hintActors = actors.slice(0, 3)
      break
    }
  }

  if (!movie || hintActors.length < 3) {
    throw new Error('배우 프로필 데이터가 부족합니다')
  }

  let decoyActors = []

  for (let i = 0; i < 20; i++) {
    const decoyMovie = await getRandomMovie('all')
    const actors = await getActorsFromMovie(decoyMovie)

    const candidates = actors.filter(a =>
      !hintActors.some(h => h.id === a.id) &&
      !decoyActors.some(d => d.id === a.id)
    )

    decoyActors = [...decoyActors, ...candidates].slice(0, 6)

    if (decoyActors.length >= 6) break
  }

  if (decoyActors.length < 6) {
    throw new Error('오답 배우 데이터가 부족합니다')
  }

  let decoyMovies = []

  for (const actor of hintActors) {
    for (let i = 0; i < 8; i++) {
      const candidate = await getRandomMovie('all')
      const actors = await getActorsFromMovie(candidate)
      const hasSameActor = actors.some(a => a.id === actor.id)

      if (
        candidate &&
        candidate.id !== movie.id &&
        hasSameActor &&
        !decoyMovies.some(m => m.id === candidate.id)
      ) {
        decoyMovies.push(candidate)
      }

      if (decoyMovies.length >= 3) break
    }

    if (decoyMovies.length >= 3) break
  }

  for (let i = 0; i < 40; i++) {
    if (decoyMovies.length >= 3) break

    const candidate = await getRandomMovie('all')
    if (!candidate || candidate.id === movie.id) continue
    if (decoyMovies.some(m => m.id === candidate.id)) continue

    const sameCountry =
      movie.country &&
      candidate.country &&
      candidate.country === movie.country

    const nearYear =
      movie.year &&
      candidate.year &&
      Math.abs(Number(candidate.year) - Number(movie.year)) <= 8

    const sameGenre =
      movie.final_genre &&
      candidate.final_genre === movie.final_genre

    if (sameCountry || nearYear || sameGenre) {
      decoyMovies.push(candidate)
    }
  }

  for (let i = 0; i < 30; i++) {
    if (decoyMovies.length >= 3) break

    const candidate = await getRandomMovie('all')
    if (!candidate || candidate.id === movie.id) continue
    if (decoyMovies.some(m => m.id === candidate.id)) continue

    decoyMovies.push(candidate)
  }

  if (decoyMovies.length < 3) {
    throw new Error('오답 영화 데이터가 부족합니다')
  }

  const answerMovieForCard = {
    ...movie,
    poster_path:
      movie.poster_path ||
      movie.posterPath ||
      movie.poster ||
      movie.poster_url ||
      movie.posterUrl
  }

  const preloadImage = src =>
  new Promise(resolve => {
    if (!src) return resolve()
    const img = new Image()
    img.src = src
    img.onload = resolve
    img.onerror = resolve
  })
    const actorImageUrls = [
      ...hintActors,
      ...decoyActors
    ].map(a => a.profile)
    const posterUrl = posterSrc(answerMovieForCard, "w500")
    await Promise.all([
      ...actorImageUrls.map(preloadImage),
      preloadImage(posterUrl)
    ])

  return {
    answerMovie: answerMovieForCard,
    hintActors,
    decoyActors,
    options: shuffle([
      {
        id: answerMovieForCard.id,
        title: answerMovieForCard.title,
        movie: answerMovieForCard
      },
      ...decoyMovies.map(m => ({
        id: m.id,
        title: m.title,
        movie: m
      }))
    ])
  }
}

async function loadCastingQuiz() {
  setIsLoadingCastingQuiz(true)

  try {
    const quiz = await createCastingQuiz()

    setCastingQuiz(quiz)
    setCastingRevealedCount(0)
    setSelectedAnswer(null)
    setScreen('castingQuiz')
  } catch (e) {
    console.error(e)
    alert(e.message || '캐스팅 퀴즈를 불러오지 못했습니다')
  } finally {
    setIsLoadingCastingQuiz(false)
  }
}

const goNextCastingQuiz = () => {
  if (nextCastingQuizRef.current) {
    setCastingQuiz(nextCastingQuizRef.current)
    nextCastingQuizRef.current = null
    setCastingRevealedCount(0)
    setSelectedAnswer(null)
  } else {
    loadCastingQuiz()
  }
}


  async function loadMovies(selectedGrade = selGrade) {
    if (!Capacitor.isNativePlatform() && APP_ONLY_MODES.includes(selectedGrade)) { requireMobileApp(); return }
    if (!currentUser?.userId) {
      setScreen('grade')
      setLoading(false)
      setShowSpinner(false)
      return
    }
    // 사망 상태에서는 퀴즈 진입 차단

    if (currentUser.lives <= 0) {
      setLoading(false)
      setShowSpinner(false)
      setIsRevived(false)
      setDeathMessage(true)
      return
    }
    collectionRoundRef.current = {userId: String(currentUser.userId), acquired: 0, shown: 0, pending: new Set()}
    analyticsRound.current = null
    if (selectedGrade !== 'casting' && authUser?.id) {
      try { analyticsRound.current = {id:analyticsId(), userId:authUser.id, mode:selectedGrade, questions:new Map(), started:false, completed:false} } catch {}
    }
    if (selectedGrade === 'casting') {
      setLoading(true)
      setShowSpinner(true)
      setProgress(0)
      setQuestionReady(false)
      await loadCastingQuiz()
      setLoading(false)
      setTimeout(() => {
        setShowSpinner(false)
      }, 150)
      return
    }

    setLoading(true)
    setShowSpinner(true)
    setProgress(0)
    setQuestionReady(false)
    setScreen('quiz')
    setPool([])
    setQi(0)
    setSh(1)
    setFb('')
    setFbt('')
    answerDifficultyRequestRef.current = null
    setAnswerDifficulty(null)
    setAnswered(false)
    setInput('')
    setScreen('quiz')
    try {
      if (!supabase) {
        alert('DB 연결 안됨')
        return
      }
      // 1️⃣ 현재 유저
      const userId = String(currentUser?.userId)

      // 2️⃣ DB에서 퀴즈 5편 구성
      const { data: quizMovies, error: quizError } =
        await supabase.rpc('get_quiz_movies', {
          p_grade: selectedGrade,
          p_user_id: userId
        })

      if (quizError) {
        console.error('[퀴즈 로딩] RPC 오류:', quizError)
        throw quizError
      }

      if (!Array.isArray(quizMovies) || quizMovies.length !== 5) {
        throw new Error('출제 영화 5편 확보 실패')
      }

      // 3️⃣ 기존 게임 데이터 구조로 변환
      const sel = quizMovies.map(m => ({
        ...m,
        hintsArr: (m.hints || [])
          .sort((a, b) => a.hint_level - b.hint_level)
          .map(h => h.hint_text),
        choices: m.choices || []
      }))

      // 4️⃣ 출제 데이터 검증
      if (sel.some(m =>
        !m.title ||
        m.hintsArr.length < 5 ||
        m.choices.length !== 4
      )) {
        throw new Error('퀴즈 출제 데이터 불완전')
      }

      const updated = await Promise.all(
        sel.map(async movie => {
          const tmdbStartedAt = performance.now()
          const tmdb = await loadTMDB(movie)
          const providersPromise = preloadMovieOtt(movie.id)
          const posterUrl = posterSrc(movie, "w185")

          if (posterUrl) {

            await new Promise(resolve => {

              const img = new Image()

              const finish = () => {

                clearTimeout(timeout)

                img.onload = null

                img.onerror = null

                resolve()

              }

              const timeout = setTimeout(() => {

                finish()

              }, 2000)

              img.onload = finish

              img.onerror = finish

              img.src = posterUrl

            })

          }
          return {

            ...movie,

            tmdbLoaded: true,
            roundWatchProviders: await providersPromise,

            poster_path:

              movie.poster_path || null,

            backdrop_path:

              tmdb?.backdrop_path || null,

            overview:

              movie.overview || tmdb?.overview || '',

            tmdb_id:

              movie.tmdb_id || tmdb?.id || null,

            tmdb_media_type:

              tmdb?.media_type || 'movie',

            release_date:

              movie.release_date || tmdb?.release_date || '',

            vote_average:

              movie.vote_average ?? tmdb?.vote_average ?? null,

            genres:

              tmdb?.genres || [],

            production_countries:

              tmdb?.production_countries || [],

            credits:

              tmdb?.credits || null,

            youtubeKey:

              tmdb?.youtubeKey || null,

            director:

              movie.director || tmdb?.credits?.crew

                ?.find(p => p.job === 'Director')

                ?.name || '-',

            cast:

              movie.cast || tmdb?.credits?.cast

                ?.slice(0, 5)

                ?.map(a => a.name)

                ?.join(' · ') || '-'

          }
        })
      )

    if (
      !updated.length ||
      updated.some(m => !m.title || !Array.isArray(m.hintsArr) || m.hintsArr.length < 5)
    ) {
      alert('퀴즈 데이터를 불러오지 못했습니다. 다시 시도해주세요.')
      setScreen('mode')
      return
    }

      reviewRoundCounted.current = false
      perfectRewardLock.current = false
      setPerfectReward(null)
      setPool(updated)
      setQuestionReady(true)
      setQi(0)
      setSh(1)
      setResults([])
      setShowAnswers([])
      answerDifficultyRequestRef.current = null
      setAnswerDifficulty(null)
      setAnswered(false)
      setFb('')
      setFbt('')
      setInput('')
      setCrazyStreak(0)
      setRoundStartScore(score)
      setTimerStartedAt(null)
    }

    catch (e) {

      console.error(e)

      setHasNetworkError(true)

      setLoading(false)

      setShowSpinner(false)

      setScreen('grade')

    }


    finally {
      setLoading(false)
      // 🔥 페이드 시간 확보
      setTimeout(() => {
        setShowSpinner(false)
      }, 150)
    }
  }



  async function recoverQuizData(movie) {
    if (!movie?.id) return movie

    try {
      const result = await safeQuery(
        supabase
          .from('movies')
          .select(`
            *,
            hints(*)
          `)
          .eq('id', movie.id)
          .single(),
        'recover quiz movie'
      )

      if (result?.error || !result?.data) {
        return movie
      }

      const baseMovie = result.data

      const tmdb = await loadTMDB(baseMovie)

      const posterUrl = posterSrc(baseMovie, "w185")

      if (posterUrl) {
        await new Promise(resolve => {
          const img = new Image()
          img.src = posterUrl
          img.onload = resolve
          img.onerror = resolve
        })
      }

      return {
        ...baseMovie,
        choices: movie.choices || [],
        roundWatchProviders: movie.roundWatchProviders || [],
        hintsArr: baseMovie.hints
          ? baseMovie.hints
            .sort((a, b) => a.hint_level - b.hint_level)
            .map(h => h.hint_text)
          : [],
        tmdbLoaded: true,
        custom_poster_path: baseMovie.custom_poster_path || null,
        poster_path: baseMovie.poster_path || movie.poster_path || null,
        backdrop_path: tmdb?.backdrop_path || movie.backdrop_path || null,
        overview: baseMovie.overview || movie.overview || tmdb?.overview || '',
        tmdb_id: baseMovie.tmdb_id || movie.tmdb_id || tmdb?.id || null,
        release_date: baseMovie.release_date || movie.release_date || tmdb?.release_date || '',
        vote_average: baseMovie.vote_average ?? movie.vote_average ?? tmdb?.vote_average ?? null,
        credits: tmdb?.credits || movie.credits || null,
        youtubeKey: tmdb?.youtubeKey || movie.youtubeKey || null,
        tmdb_media_type: tmdb?.media_type || movie.tmdb_media_type || 'movie',
        genres: tmdb?.genres || movie.genres || [],
        production_countries: tmdb?.production_countries || movie.production_countries || [],
        director: baseMovie.director || movie.director || tmdb?.credits?.crew
          ?.find(p => p.job === 'Director')
          ?.name || '-',
        cast: baseMovie.cast || movie.cast || tmdb?.credits?.cast
          ?.slice(0, 5)
          ?.map(a => a.name)
          ?.join(' · ') || '-'
      }
    } catch (e) {
      console.error('recoverQuizData failed', e)
      return movie
    }
  }


  function getPts(modeParam) {
    const ratioMap = {
      1: 1.0,
      2: 0.8,
      3: 0.6,
      4: 0.4,
      5: 0.2
    }
    let base = BP * (ratioMap[sh] || 0)
    // 🔥 1. 콤보 먼저 적용
    if (modeParam === 'good') base *= 3
    if (modeParam === 'wow') base *= 4
    if (modeParam === 'crazy') base *= 5
    // 🔥 2. 그 다음 객관식 페널티
    if (quizMode === 'objective') {
      base *= 0.1
    }
    return Math.round(base)
  }

  async function saveMaxStreak(streak) {
    if (!currentUser?.userId || !authUser) return
    await safeQuery(
      supabase
        .from('characters')
        .update({
          max_streak: streak
        })
        .eq('auth_user_id', currentUser.userId)
        .lt('max_streak', streak),
      'save max streak'
    )
  }

  // 콤보는 3문제 연속 맞춘 후 다음 퀴즈에 발동
  function updateCombo(correct) {
    if (!correct) {
      return
    }
    setComboStreak(prev => {
      const ns = prev + 1
      if (ns >= 5) {
        setMode('crazy')
      } else if (ns === 4) {
        setMode('wow')
      } else if (ns === 3) {
        setMode('good')
      } else {
        setMode(null)
      }
      return ns
    })
  }


  // ── 정답 버튼 로직 ──
  async function submit(answerValue) {
    if (networkFailed() || submitLock.current || resumePending || isPausedRef.current || answered || isSubmitting) return
    if (!currentUser?.userId) return
    if (quizMode === 'subjective' && !input.trim()) return

    submitLock.current = true
    const m = pool[qi]

    if (!m) {
      submitLock.current = false
      setIsSubmitting(false)
      return
    }
    const inputValue = quizMode === 'objective' ? answerValue : input
    const correct = quizMode === 'objective'
      ? normalize(inputValue) === normalize(m.title)
      : isCorrect(inputValue, m.title, Array.isArray(m.answers) ? m.answers : [])

    // Keep the timer running when the question remains active.
    const continuesQuestion = !correct && (
      quizMode === 'subjective' ||
      (quizMode === 'objective' && wrongCount === 0)
    )

    if (!continuesQuestion) {
      clockHold.current = { qi, at: Date.now() }
      clearInterval(timerRef.current)
      timerRef.current = null
      setIsSubmitting(true)
    }

    try {
      let appliedMode = null
      let gained = 0

      if (correct) {
        analyticsAnswer(m, true)
        playSound('correct')

        // 정답 영화 포스터 자동 수집
        saveCollection(m)

        const isFirstTry = wrongCount === 0
        const comboAllowed = quizMode === 'subjective' || isFirstTry

        if (comboAllowed) {
          const ns = comboStreak + 1
          if (ns >= 5) appliedMode = 'crazy'
          else if (ns === 4) appliedMode = 'wow'
          else if (ns === 3) appliedMode = 'good'
          setComboStreak(ns)
          setMode(appliedMode)
          // 최고 연속 정답 기록 저장
          void saveMaxStreak(ns)
        } else {
          // 객관식에서 두 번째 클릭으로 맞춘 경우: 콤보 인정 안 함
          setComboStreak(0)
          setMode(null)
          appliedMode = null
        }

        gained = getPts(appliedMode)
        setScore(v => v + gained)
        setUsers(prev => {
          const updated = prev.map(u => {

            if (u.userId === currentUserId) {
              return {
                ...u,
                score: (u.score || 0) + gained
              }
            }
            return u
          })
          if (!authUser) {

            saveUsers(updated)

          }
          return updated
        })



        const difficultyRequest = {}
        answerDifficultyRequestRef.current = difficultyRequest
        const difficultyTask = savePlayLog({
          supabase,
          userId: String(currentUser.userId),
          charId: selChar,
          movie: m,
          hintUsed: sh,
          score: gained,
          comboMode: appliedMode,
          isCorrect: true,
          nickname: currentUser.nickname,
          userInput: inputValue?.trim() || null,
          genre: m.final_genre || null,
          log_type: 'play',
          quizMode,
          gameMode: selGrade
        })
        
        setResults(r => [...r, {
          ...m,
          correct: true,
          wrongAttempts: wrongCount,
          // Capture mission membership before the result/achievement refresh.
          missionPoster: Capacitor.isNativePlatform() && trophyReady &&
            trophyData.rows.some(mission => mission.mission_type === 'movie_set' &&
              mission.completed !== true && (mission.slots || []).some(slot =>
                !slot.owned && String(slot.movie_id) === String(m.id))),
          hintUsed: sh,
          score: gained,
          combo: appliedMode,
          country: m.country,
          genre: m.final_genre || '',
          grade: primaryGrade, 

          custom_poster_path: m.custom_poster_path || null,
          poster_path: m.poster_path || null,
          backdrop_path: m.backdrop_path || null,
          overview: m.overview || '',
          tmdb_id: m.tmdb_id || null,
          tmdb_media_type: m.tmdb_media_type || 'movie',
          release_date: m.release_date || '',
          vote_average: m.vote_average || null,
          credits: m.credits || null,
          youtubeKey: m.youtubeKey || null
        }])

        // The write is already queued; do not block the answer screen on its response.
        setAnswerDifficulty(null)
        void difficultyTask.then(difficulty => {
          if (answerDifficultyRequestRef.current !== difficultyRequest) return
          setAnswerDifficulty(difficulty ? { ...difficulty, movieId: m.id, qi } : null)
        }).catch(error => {
          console.error('correct answer save failed', error)
        })
        setFbt('ok')
        setAnswered(true)

        setScoreFlash(true)
        setTimeout(() => {
          setScoreFlash(false)
        }, 300)

        setTimeout(() => {
          scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: 'smooth'
          })
        }, 120)


      } else {

        // 객관식: 첫 오답 클릭이면 콤보 해제
        if (quizMode === 'objective' && wrongCount === 0) {
          setComboStreak(0)
          setMode(null)
        }
        // 주관식 오답은 여기서 콤보 해제 안 함
        if (quizMode === 'objective') {
          if (wrongCount === 0) {
            playSound('wrong')
            setWrongCount(1)
            if (sh < 5) {
              nextH()
            }
            setFb('')
            setFbt('ng')
            return
          }
          if (wrongCount === 1) {
            playSound('wrong')
            setWrongCount(2)
            setLockChoice(true)
            doSkip(true)
            return
          }
        }
        if (quizMode === 'subjective') {
          playSound('wrong')
          setInput('')

            const messages = FBW[sh] || ['확실하지 않으면 승부를 걸지 마라.']
            setFb(
              messages[Math.floor(Math.random() * messages.length)]
            )
          setFbt('ng')
          return
        }

        analyticsAnswer(m, false)
        savePlayLog({
          supabase,
          userId: String(currentUser.userId),
          charId: selChar,
          movie: m,
          hintUsed: sh,
          score: 0,
          comboMode: null,
          isCorrect: false,
          isSkip: false,
          nickname: currentUser.nickname,
          userInput: inputValue?.trim() || null,
          genre: m.final_genre || null,
          log_type: 'play',
          quizMode, 
          gameMode: selGrade
        }).catch(console.error)

        

        setResults(r => [...r, {
          ...m,
          correct: false,
          hintUsed: sh,
          score: 0,
          country: m.country,
          genre: m.final_genre || '',
          grade: primaryGrade, 

          custom_poster_path: m.custom_poster_path || null,
          poster_path: m.poster_path || null,
          backdrop_path: m.backdrop_path || null,
          overview: m.overview || '',
          tmdb_id: m.tmdb_id || null,
          tmdb_media_type: m.tmdb_media_type || 'movie',
          release_date: m.release_date || '',
          vote_average: m.vote_average || null,
          credits: m.credits || null,
          youtubeKey: m.youtubeKey || null
        }])

        setFb(rFB(sh))
        setFbt('ng')
        setAnswered(true)
      }
    } finally {

      skipLockRef.current = false
      submitLock.current = false

      setIsSubmitting(false)
      setLoading(false)

      setTimeout(() => {
        setShowSpinner(false)
      }, 180)

    }
  }


  async function doSkip(skipSound = false) {
  if (networkFailed()) return
  if (screen !== 'quiz') return
  if (answered || isSubmitting) return
  if (!currentUser?.userId) return
  if (skipLockRef.current) return

  skipLockRef.current = true
  clearInterval(timerRef.current)
  timerRef.current = null
  setIsSubmitting(true)
  setComboStreak(0)
  setMode(null)

  const m = pool[qi]

  if (!m) {
    setIsSubmitting(false)
    skipLockRef.current = false
    return
  }

  analyticsAnswer(m, false)
  const willDie = (currentUser?.lives ?? 20) <= 1
  const nextLivesForDb = Math.max((currentUser?.lives ?? 20) - 1, 0)
  const genreValue = m?.final_genre || '기타'

  // 1️⃣ 화면/로컬 상태 먼저 반영
  setUsers(prev => {
    const updated = prev.map(u => {
      if (u.userId === currentUser.userId) {
        const prevLives = u.lives ?? 20
        const nextLives = prevLives - 1

        if (nextLives < prevLives) {
          setLifeDelta(-1)
        }

        return {
          ...u,
          lives: Math.max(nextLives, 0),
          isDead: nextLives <= 0
        }
      }

      return u
    })

    if (!authUser) {
      saveUsers(updated)
    }

    return updated
  })

  setResults(r => [...r, {
    ...m,
    correct: false,
    hintUsed: 0,
    score: 0,
    country: m.country,
    genre: m.final_genre || '',
    grade: primaryGrade, 
    custom_poster_path: m.custom_poster_path || null,
          poster_path: m.poster_path || null,
    backdrop_path: m.backdrop_path || null,
    overview: m.overview || '',
    tmdb_id: m.tmdb_id || null,
    tmdb_media_type: m.tmdb_media_type || 'movie',
    release_date: m.release_date || '',
    vote_average: m.vote_average || null,
    credits: m.credits || null,
    youtubeKey: m.youtubeKey || null
  }])

  if (skipSound !== true) {
    playSound('wrong')
  }
  setFb(``)
  setFbt('sk')
  setAnswered(true)
  const spinnerTimer = setTimeout(() => {

  setShowSpinner(true)

    }, 500)

    try {

      if (authUser) {

        await saveCharacterLivesToDb(nextLivesForDb)

      }

    } finally {

      clearTimeout(spinnerTimer)

      setIsSubmitting(false)

      skipLockRef.current = false

      setShowSpinner(false)

    }
  setIsSubmitting(false)
  skipLockRef.current = false

if (willDie) {
  triggerDeath()
}

  savePlayLog({
    supabase,
    userId: String(currentUser.userId),
    charId: selChar,
    movie: m,
    hintUsed: sh,
    score: 0,
    comboMode: null,
    isCorrect: false,
    isSkip: true,
    nickname: currentUser.nickname,
    genre: m?.final_genre || null,
    log_type: 'play',
    quizMode, 
    gameMode: selGrade
  }).catch(console.error)

  

}


  function nextH() {
    if (networkFailed()) return
    if (resumePending || isPausedRef.current) return
    if (sh < 5) {
      setSh(v => v + 1)
      setFb('')
      setFbt('')
    } else {
      if (
        quizMode === 'choice'
        && wrongCount < 2
      ) {
        return
      }
      doSkip()
    }
  }



  function isValidQuizData(movie) {
    if (!movie) return false
    if (!movie.id) return false
    if (!movie.title) return false
    if (!Array.isArray(movie.hintsArr)) return false
    if (movie.hintsArr.length < 5) return false
    if (movie.hintsArr.some(h => !String(h || '').trim())) return false
    if (quizMode === 'objective') {
      if (!Array.isArray(movie.choices)) return false
      if (movie.choices.length < 4) return false
    }
    return true
  }


useEffect(() => {

  if (screen !== 'quiz') return

  if (!questionReady) return

  if (!pool?.[qi]) return

  const movie = pool[qi]

  if (isValidQuizData(movie)) return

  let cancelled = false

  async function recoverCurrentMovie() {

    setShowSpinner(true)

    try {

      const recovered = await recoverQuizData(movie)

      if (cancelled) return

      if (!isValidQuizData(recovered)) {

        setHasNetworkError(true)

        return

      }

      setPool(prev =>

        prev.map((m, idx) =>

          idx === qi ? recovered : m

        )

      )

    } finally {

      if (!cancelled) {

        setShowSpinner(false)

      }

    }

  }

  recoverCurrentMovie()

  return () => {

    cancelled = true

  }

}, [screen, questionReady, qi, pool])





  async function nextQ() {
    if (networkFailed() || submitLock.current || resumePending || isPausedRef.current || isSubmitting || skipLockRef.current) return
    inputRef.current?.blur()

    isPausedRef.current = false
    setIsRestoring(false)
    skipLockRef.current = false
    
    setProgress(0)
    setTimerStartedAt(null)
   
    setButtonActive(false)
    setShowAnswers([])
    setShowSynopsis(false)

    if (currentUser?.isDead) {
      return
    }
    if (qi + 1 >= pool.length) {

      if (!navigator.onLine) {

          setHasNetworkError(true)

          setLoading(false)

          setShowSpinner(false)

          return

        }

      const currentRound = results.slice(-5)
      if (perfectRewardLock.current) return
      perfectRewardLock.current = true

      const isPerfect =
        pool.length === 5 &&
        currentRound.length === 5 &&
        currentRound.every(r =>
          r.correct === true && r.wrongAttempts === 0
        ) &&
        instantAnswerRemaining() === 0

      setPerfectReward(isPerfect ? { lifeAdded: false } : null)

      if (isPerfect) {
        const user = users.find(u => u.charId === selChar)
        const prevLives = user?.lives ?? 20
        const configuredMaxLives = Number(walletData?.max_lives)
        const maxLives = [10, 15, 20].includes(configuredMaxLives)
          ? configuredMaxLives
          : prevLives

        if (prevLives < maxLives) {
          const nextLivesForDb = Math.min(prevLives + 1, maxLives)

          setPerfectReward({ lifeAdded: true })

          setUsers(prev => {
            const updated = prev.map(u =>
              u.charId === selChar
                ? { ...u, lives: nextLivesForDb }
                : u
            )
            if (!authUser) saveUsers(updated)
            return updated
          })

          if (authUser) {
            await saveCharacterLivesToDb(nextLivesForDb)
          }
        }
      }
      if (!reviewRoundCounted.current && pool.length === 5 && currentRound.length === 5) {
        reviewRoundCounted.current = true
        recordCompletedRound()
        reviewHomePending.current = true
      }
      setScreen('result')
      return
    }
    const nqi = qi + 1
    let nextMovie = pool[nqi]
    if (!isValidQuizData(nextMovie)) {
      const spinnerTimer = setTimeout(() => {
        setShowSpinner(true)
      }, 500)

      try {
        nextMovie = await recoverQuizData(nextMovie)
        if (!isValidQuizData(nextMovie)) {
          setHasNetworkError(true)
          return
        }
        setPool(prev =>
          prev.map((m, idx) =>
            idx === nqi ? nextMovie : m
          )
        )
      } finally {
        clearTimeout(spinnerTimer)
        setShowSpinner(false)
      }
    }
    setQi(nqi)
    setSh(1)
    answerDifficultyRequestRef.current = null
    setAnswerDifficulty(null)
    setAnswered(false)
    setFb('')
    setFbt('')
    setInput('')
    setWrongCount(0)
    setLockChoice(false)
    setSelectedChoice(null)
    setTimerStartedAt(null)
  }


  function playClick() { }


  useEffect(() => {
    if (!pool?.length) return
    async function preloadCurrentMovie() {
      const movie = pool[qi]

      if (!movie) return

      // 이미 불러왔으면 패스
      const needsTmdbLoad = !movie.tmdbLoaded
      if (!needsTmdbLoad) return
      try {
        const tmdb = await loadTMDB(movie)
        setPool(prev =>
          prev.map((m, idx) => {
            if (idx !== qi) return m
            return {

              ...m,

              tmdbLoaded: true,

              custom_poster_path: m.custom_poster_path || null,
          poster_path: m.poster_path || null,

              backdrop_path: tmdb?.backdrop_path || m.backdrop_path || null,

              overview: m.overview || tmdb?.overview || '',

              tmdb_id: m.tmdb_id || tmdb?.id || null,

              tmdb_media_type: tmdb?.media_type || m.tmdb_media_type || 'movie',

              release_date: m.release_date || tmdb?.release_date || '',

              vote_average: m.vote_average ?? tmdb?.vote_average ?? null,

              genres: tmdb?.genres || m.genres || [],

              credits: tmdb?.credits || m.credits || null,

              production_countries: tmdb?.production_countries || m.production_countries || [],

              youtubeKey: tmdb?.youtubeKey || m.youtubeKey || null,

              director: m.director || tmdb?.credits?.crew

                ?.find(p => p.job === 'Director')

                ?.name || '-',

              cast: m.cast || tmdb?.credits?.cast

                ?.slice(0, 5)

                ?.map(a => a.name)

                ?.join(' · ') || '-'

            }
          })
        )
      } catch (e) {
        console.error(
          'TMDB preload 실패',
          e
        )
      }
    }
    preloadCurrentMovie()
  }, [pool, qi])



  function enterGame() {
    if (!selChar) return

    const u = users.find(x => x.charId === selChar)

    if (!u) {
      alert('대화명을 먼저 입력하세요')
      return
    }

    const baseScore = u.score || 0

    // ✅ 기존 점수로 시작
    setScore(baseScore)
    setRoundStartScore(baseScore)

    // 👉 난이도 선택 화면으로 이동
    setScreen('grade')
  }

  async function saveNickname() {

    if (!nickname.trim()) return

    const existingUser = users.find(

      u =>

        u.charId === tempChar &&

        u.userId === authUser?.id

    )

    if (existingUser) {

      setSelChar(existingUser.charId)

      setShowNameModal(false)

      return

    }

    if (existingUser) {

      setSelChar(existingUser.charId)

      setScreen('game')

      return

    }

    const newUser = {

      charId: tempChar,

      nickname,

      score: 0,

      lives: 20,

      userId: authUser?.id || Date.now().toString(),

      isGuest: !authUser

    }

    const updated = [

      ...users,

      newUser

    ]

    setUsers(updated)

    if (authUser) {

      setUsers(prev => [

        ...prev,

        newUser

      ])

      await safeQuery(

        supabase

          .from('characters')

          .delete()

          .eq('auth_user_id', authUser.id)

          .eq('char_id', tempChar),

        'delete existing character'

      )

      await safeQuery(

        supabase

          .from('characters')

          .insert({

            auth_user_id: authUser.id,

            char_id: tempChar,

            nickname,

            score: 0,

            lives: 20

          }),

        'insert character'

      )

      try {
        const { error } = Capacitor.isNativePlatform() ? await supabase.rpc('cineclue_touch_activity') : {}
        if (error) console.warn('activity update failed', error)
      } catch (error) { console.warn('activity update failed', error) }

    } else {

      saveUsers(updated)

    }

    setShowNameModal(false)

    setNickname('')

  }

  // 👉캐릭터 대화명 지우기
  // 👉 캐릭터 삭제
  async function deleteUser(charId) {

    const ok = confirm(
      '대화명과 점수가 초기화됩니다. 계속할까요?'
    )

    if (!ok) return

    const updated =
      users.filter(
        u => u.charId !== charId
      )

    setUsers(updated)

    if (authUser) {

      await safeQuery(

        supabase

          .from('characters')

          .delete()

          .eq('auth_user_id', authUser.id)

          .eq('char_id', charId),

        'delete character'

      )

       await safeQuery(

      supabase

        .from('game_logs')

        .delete()

        .eq('user_id', authUser.id)

        .eq('character_id', charId),

      'delete character game logs'

    )

    await safeQuery(

      supabase

        .from('user_genre_stats')

        .delete()

        .eq('user_id', authUser.id)

        .eq('character_id', charId),

      'delete user genre stats'

    )

    } else {

      saveUsers(updated)

    }

    if (selChar === charId) {

      setSelChar(null)

    }

  }


  

  useEffect(() => {
    if (nativeRecord.dialog && !nativeRecord.dialog.loading && (sessionBlocked || (authConnectionLost && !nativeRecord.dialog.recovery))) {
      nativeRecord.resolveDialog(false)
    }
  }, [authConnectionLost, sessionBlocked, nativeRecord.dialog])

  if (nativeRecord.dialog?.loading) return (
    <RecordDialog
      dialog={nativeRecord.dialog}
      onResolve={() => {}}
    />
  )

  if (authConnectionLost && !sessionBlocked) return (
    <div role="alertdialog" aria-modal="true"
      style={{position:'fixed',inset:0,zIndex:2147483647,background:'#211c18',display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <div style={{width:'100%',maxWidth:320,background:'#f8f1e3',color:'#33271b',border:'2px solid #c6a15d',borderRadius:18,padding:20,textAlign:'center',wordBreak:'keep-all',boxSizing:'border-box'}}>
        <h2 style={{fontSize:16,lineHeight:1.5,marginTop:0}}>게임 연결 오류</h2>
        <p style={{fontSize:12,lineHeight:1.6}}>
          게임 기록 보호를 위해<br/>
          연결을 다시 확인해 주세요.
        </p>
        <button
          disabled={recoveryBusy || nativeRecord.busy}
          onClick={retryAuthConnection}
          style={{width:'100%',padding:12,fontSize:13,marginTop:12,border:0,borderRadius:8,background:'#a77920',color:'#fff',fontWeight:700}}>
          {recoveryBusy ? '연결 확인 중…' : '다시 연결하기'}
        </button>
        {Capacitor.isNativePlatform() && SNS_SERVICES.map(service => (
          <SNSButton key={service.id} service={service} label="계정으로 다시 인증하기"
            loading={nativeRecord.operation === `reauth:${service.id}`}
            disabled={recoveryBusy || nativeRecord.busy}
            onClick={()=>nativeRecord.reauthenticate(service.id)}/>
        ))}
        <RecordDialog dialog={nativeRecord.dialog?.recovery ? nativeRecord.dialog : null} onResolve={nativeRecord.resolveDialog}/>
      </div>
    </div>
  )

  if (sessionBlocked) return (
    <div role="alertdialog" aria-modal="true" aria-label="게임 기록 연결 안내" style={{position:'fixed',inset:0,zIndex:2147483647,background:'#211c18',display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <div style={{width:'100%',maxWidth:320,background:'#f8f1e3',color:'#33271b',border:'2px solid #c6a15d',borderRadius:18,padding:20,textAlign:'center',wordBreak:'keep-all',boxSizing:'border-box'}}>
        <h2 style={{fontSize:16,lineHeight:1.5,marginTop:0}}>다른 기기에서 게임 기록을 불러왔습니다.</h2>
        <p style={{fontSize:12,lineHeight:1.6}}>
          기존 게임 기록은 안전하게 보관됩니다.
        </p>
        <p style={{fontSize:12,lineHeight:1.6}}>
          새 게임 시작 후 아래 메뉴에서<br/>
          다시 불러올 수 있습니다.<br/><br/>
          <strong>설정 &gt; 게임 기록 보관<br/>
          &gt; 기존 게임 기록 불러오기</strong>
        </p>
        <button disabled={recoveryBusy || nativeRecord.busy} onClick={()=>setNewGameConfirm(true)} style={{width:'100%',padding:12,fontSize:13,marginTop:10,border:'1px solid #a77920',borderRadius:8,background:'#fffaf0',color:'#33271b',fontWeight:700}}>새 게임 시작</button>
        <RecordDialog dialog={newGameConfirm ? {title:"새 게임 시작",message:"기존 기록은 유지됩니다.\n새 게임을 시작하시겠습니까?",confirm:true,confirmLabel:"새 게임 시작"} : null} onResolve={value=>{setNewGameConfirm(false);if(value) void startBlockedNewGame()}}/>
      </div>
    </div>
  )

  return (
    <>
      <RecordDialog
        dialog={nativeRecord.dialog}
        onResolve={nativeRecord.resolveDialog}
      />

     {developerOpen && screen === 'grade' && (
       <DeveloperMode supabase={supabase} MODES={MODES} normalize={normalize}
         AppLayout={AppLayout} CharacterSpinner={CharacterSpinner} CharAvatar={CharAvatar}
         selChar={selChar} users={users} lives={lives} currentUser={currentUser}
         onClose={() => setDeveloperOpen(false)} />
     )}

     {hasNetworkError && (

      <NetworkErrorScreen
        retryCount={retryCount}
          onRetry={() => {

            if (!navigator.onLine) {

              setRetryCount(prev => (prev + 1) % 3)

              return

            }

            setRetryCount(0)

            setHasNetworkError(false)

            // 최초 진입 실패 시 다시 로딩

            if (entryErrorRef.current) {

              prepareIntro()

              return

            }

            if (screen !== 'intro') {

              setScreen('grade')

            }

        }}

      />

    )}

    {!hasNetworkError && (
      <div inert={networkBlocked ? "" : undefined} style={{display: "contents"}}>
      {isLoadingCharacters && screen !== 'intro' && (
        <CharacterSpinner />
      )}      
      {isRestoring && screen !== 'intro' && (
      <CharacterSpinner />
        )}

        {isPreparingAd && (
          <CharacterSpinner />
        )}

      {resumePending && (screen === 'quiz' || screen === 'castingQuiz') && (
        <div role="status" aria-label="게임 복귀 준비 중" style={{
          position: 'fixed', inset: 0, zIndex: 1000000,
          touchAction: 'none', pointerEvents: 'auto'
        }}>
          {resumeNotice && <CharacterSpinner />}
        </div>
      )}


      {/* 인트로화면 */}
      {screen === 'intro' && (
        <IntroScreen
          onEnter={enterCharacterScreen}
          enableSocialLogin={ENABLE_SOCIAL_LOGIN}
          authUser={authUser}
          authChecked={authChecked}
          progress={introProgress}
          ready={introReady && !unlockPending}
          onStart={enterCharacterScreen}
          onLogin={() => {

            if (ENABLE_SOCIAL_LOGIN) {

              setShowLogin(true)

            }

          }}
          isAuthLoading={isRestoring}
          isEntering={isEntering}
        />
      )}

      {ENABLE_SOCIAL_LOGIN && (

        <LoginModal

          showLogin={showLogin}

          setShowLogin={setShowLogin}

          loginGoogle={loginGoogle}

          loginKakao={loginKakao}

        />

      )}


      {/* 🔥 Death Overlay (항상 최상단) */}
      <ReviveOverlay
        show={deathMessage && (screen === 'quiz' || screen === 'grade')}
        selChar={selChar}
        CharAvatar={CharAvatar}
        isNativeApp={Capacitor.isNativePlatform()}
        isReviving={isReviving}
        isRevived={isRevived}
        onRevive={handleRevive}
        onRestart={handleRestart}
      />


      {false && screen === 'char' && (

        <CharacterScreen

          showSettings={showSettings}

          setShowSettings={setShowSettings}

          menuItems={menuItems}

          users={users}

          CHARS={CHARS}

          authUser={authUser}

          settingsPage={settingsPage}

          setSettingsPage={setSettingsPage}

          showMergeModal={showMergeModal}

          setShowMergeModal={setShowMergeModal}

          showNameModal={showNameModal}

          nickname={nickname}

          setNickname={setNickname}

          setShowNameModal={setShowNameModal}

          handleCharClick={handleCharClick}

          setShowLogin={setShowLogin}

          logout={logout}

          saveUsers={saveUsers}

          deleteUser={deleteUser}

          playClick={playClick}

          enterGame={enterGame}

          saveNickname={saveNickname}

          setUsers={setUsers}

          setSelChar={setSelChar}

          selChar={selChar}

          setScreen={setScreen}

          isGuestLockedChar={isGuestLockedChar}

          screen={screen}
          
          bgmOn={bgmOn}

          setBgmOn={setBgmOn}

          sfxOn={sfxOn}

          setSfxOn={setSfxOn}

          setBgmEnabled={setBgmEnabled}

          setSfxEnabled={setSfxEnabled}

          showAppToast={showAppToast}

          shouldUseAppGate={shouldUseAppGate}

          showRewardedAd={showRewardedAd}

          showRewardedLifeAd={showRewardedLifeAd}

          supabase={supabase}

        />

      )}


      {(screen === 'intro' || screen === 'grade' || screen === 'videoShop') &&

        !isLoadingCastingQuiz && (

        <ModeScreen
          resumeTick={resumeTick}
          nativeRecord={nativeRecord}
          onRequireApp={requireMobileApp}
          onOpenVideoShop={() => irisSwitch(() => setScreen('videoShop'))}
          appLaunchBlocked={Boolean(launchPlatform) && screen === 'grade'}
          movieSearchClient={supabase}
          movieSearchNormalize={normalize}
          onSearchMovie={openSearchMovie}
          onOpenDeveloper={() => setDeveloperOpen(true)}
          resetRecords={resetRecords}
          resetBusy={resetBusy}
          modeStats={modeStats}
          collectionSharing={collectionSharing}
          sharingBusy={sharingBusy}
          changeCollectionSharing={changeCollectionSharing}

          CharAvatar={CharAvatar}

          currentUser={currentUser}

          lives={lives}

          hasNewLevelTitle={hasNewLevelTitle}

          onOpenRanking={() => openRanking('grade')}
          onOpenTrophy={() => setShowTrophy(true)}
          hasNewTrophy={hasNewTrophy}
          earnedTrophyCount={walletData?.available_trophies ?? null}
          unlockedModes={unlockReady ? trophyData.unlocked : []}
          unlockReady={unlockReady}
          trophyReady={trophyReady}
          retryTrophies={() => setTrophyRetry(v => v + 1)}

          playClick={playClick}

          setQuizMode={setQuizMode}

          quizMode={quizMode}

          ERA_MODES={ERA_MODES}

          selGrade={selGrade}

          isGuestLocked={isGuestLocked}

          toggleGrade={toggleGrade}

          THEME_MODES={THEME_MODES}

          setShowLogin={setShowLogin}

          loading={loading}

          loadMovies={loadMovies}

          setScreen={setScreen}

          authUser={authUser}

          setCollectionReturnScreen={setCollectionReturnScreen}

          posterCount={posterCount}

          showAppToast={showAppToast}

          showSettings={showSettings}

          setShowSettings={setShowSettings}

          menuItems={menuItems}

          settingsPage={settingsPage}

          setSettingsPage={setSettingsPage}

          logout={logout}

          bgmOn={bgmOn}

          setBgmOn={setBgmOn}

          sfxOn={sfxOn}

          setSfxOn={setSfxOn}

          screen={screen}

        />

      )}








      {screen === 'videoShop' && (
        <div style={{position:'fixed', inset:0, zIndex:100, overflow:'auto', background:'#17100d'}}>
          <VideoShop
            onClose={() => irisSwitch(() => setScreen('grade'))}
            onPurchaseFakeTrophies={purchaseFakeTrophies}
          />
        </div>
      )}

      {launchPlatform && screen === 'grade' && !isLoadingCastingQuiz && !isRestoring && !isLoadingCharacters && !networkBlocked && (
        <AppLaunchModal platform={launchPlatform} onDismiss={dismissAppLaunch} />
      )}

      {/* 화면 3: 퀴즈 화면 */}
      {screen === 'quiz' && (

        <QuizScreen

          loading={loading}
          pool={pool}
          qi={qi}

          MODES={MODES}
          selGrade={selGrade}

          getPts={getPts}

          mode={mode}
          comboStreak={comboStreak}

          isFlashing={isFlashing}
          setIsFlashing={setIsFlashing}

          CharacterSpinner={CharacterSpinner}
          AppLayout={AppLayout}
          FlashLetterHint={FlashLetterHint}
          CharAvatar={CharAvatar}

          selChar={selChar}
          users={users}

          lives={lives}
          lifeDelta={lifeDelta}

          quizMode={quizMode}

          sh={sh}

          fb={fb}
          fbt={fbt}

          scrollRef={scrollRef}
          inputRef={inputRef}

          currentUser={currentUser}

          showReportToast={showReportToast}
          setShowReportToast={setShowReportToast}

          answered={answered}
          answerDifficulty={answerDifficulty}
          wrongCount={wrongCount}

          input={input}
          setInput={setInput}

          suggestions={suggestions}
          setSuggestions={setSuggestions}

          selectedSuggestion={selectedSuggestion}
          setSelectedSuggestion={setSelectedSuggestion}

          allMovies={allMovies}

          resumePending={resumePending || networkBlocked || isSubmitting}
          submit={submit}

          playClick={playClick}

          nextH={nextH}
          nextQ={nextQ}

          doSkip={(...args) => { if (!resumePending && !isPausedRef.current) return doSkip(...args) }}

          choices={choices}

          selectedChoice={selectedChoice}
          setSelectedChoice={setSelectedChoice}

          lockChoice={lockChoice}

          progress={progress}
          skipTimerAnimation={skipTimerAnimation}
          buttonActive={buttonActive}

          showSynopsis={showSynopsis}
          setShowSynopsis={setShowSynopsis}

          trailerKey={trailerKey}
          setTrailerKey={setTrailerKey}

          showSpinner={showSpinner}

          normalize={normalize}

          supabase={supabase}
          safeQuery={safeQuery}
          questionReady={questionReady}
          watchProviders={watchProviders}
          fetchWatchProviders={fetchWatchProviders}
          setWatchProviders={setWatchProviders}

        />

      )}




      {screen === 'castingQuiz' && (
      <CastingQuiz
        quiz={castingQuiz}
        revealedCount={castingRevealedCount}
        selectedAnswer={selectedAnswer}
        onRevealNext={() =>
          setCastingRevealedCount(v =>
            Math.min(v + 1, castingQuiz?.hintActors?.length || 5)
          )
        }
        onSelectAnswer={handleSelectCastingAnswer}
        onBack={() => setScreen('grade')}
        onNextQuiz={goNextCastingQuiz}
        onRevealCountChange={setCastingRevealedCount}
      />
      )}
      {isLoadingCastingQuiz && screen !== 'castingQuiz' && (
        <CharacterSpinner />
      )}







      {screen === 'result' && (

        <ResultScreen
          perfectReward={perfectReward}
          onOpenRanking={() => openRanking('result')}
          users={users}
          selChar={selChar}
          results={results}
          ranking={ranking}
          currentUser={currentUser}
          selGrade={selGrade}
          authUser={authUser}
          comboStreak={comboStreak}

          resultView={resultView}
          setResultView={setResultView}

          visibleResults={visibleResults}
          handleShowAnswers={handleShowAnswers}
          instantAnswerActive={instantAnswerActive}
          instantAnswerLabel={instantAnswerLabel}


          CHARS={CHARS}

          displayScore={displayScore}
          setDisplayScore={setDisplayScore}
          CharAvatar={CharAvatar}

          isLevelCompleted={isLevelCompleted}

          playClick={playClick}
          loadMovies={loadMovies}
          setScreen={setScreen}

          loadMovieDetail={loadMovieDetail}

          setProfileStats={setProfileStats}
          setProfileUser={setProfileUser}

          setAnimateStats={setAnimateStats}

          profileStats={profileStats}
          profileUser={profileUser}

          LEVEL_TITLES={LEVEL_TITLES}

          animateStats={animateStats}

          openMovieRecommend={openMovieRecommend}

          recommendStatus={recommendStatus}
          loadingDots={loadingDots}

          showRecommendModal={showRecommendModal}
          setShowRecommendModal={setShowRecommendModal}

          showProfile={showProfile}
          setShowProfile={setShowProfile}

          recommendMovie={recommendMovie}

          supabase={supabase}

          movieCard={movieCard}
          movieCardFlipped={movieCardFlipped}
          setMovieCard={setMovieCard}
          setMovieCardFlipped={setMovieCardFlipped}
          setShowMovieCard={setShowMovieCard}

          trailerKey={trailerKey}
          setTrailerKey={setTrailerKey}
          AppLayout={AppLayout}

          rankingRevealDone={rankingRevealDone}
          skipResultAnimation={skipResultAnimation}
          setSkipResultAnimation={setSkipResultAnimation}
          setCollectionReturnScreen={setCollectionReturnScreen}
          loadRanking={loadRanking}
          collectionTargetUserId={collectionTargetUserId}
          setCollectionTargetUserId={setCollectionTargetUserId}

          showAnswers={showAnswers}
          showAppToast={showAppToast}

          getProfileStats={getProfileStats}

          fetchWatchProviders={fetchWatchProviders}
          setWatchProviders={setWatchProviders}
        />

      )}


      {rankingOrigin && screen === rankingOrigin && (
        <div style={{display:sharedCollection ? 'none' : 'contents'}}><RankingScreen onOpenCollection={row => { if (row.nickname !== '외로운웹유저') setSharedCollection(row) }} ranking={fullRanking} rankingError={rankingError} currentUser={currentUser} LEVEL_TITLES={LEVEL_TITLES}
          selGrade={rankingOrigin === 'result' ? selGrade : 'default'}
          displayScore={rankingOrigin === 'result' ? score : (fullRanking.find(r => String(r.user_id) === String(currentUser?.userId))?.score ?? currentUser?.score ?? 0)}
          CHARS={CHARS} CharAvatar={CharAvatar} authUser={authUser}
          showAppToast={showAppToast} setProfileStats={setProfileStats}
          setProfileUser={setProfileUser} setAnimateStats={setAnimateStats}
          getProfileStats={getProfileStats} supabase={supabase} setShowProfile={setShowProfile}
          loading={rankingLoading} rankRise={rankRise} collectionRankRise={collectionRankRise} onCollectionRisePlayed={consumeCollectionRise} onClose={() => { rankingRequestRef.current++; setRankRise(null); setCollectionRankRise(null); setRankingOrigin(null) }} /></div>
      )}

      {sharedCollection && rankingOrigin && <div style={{position:'fixed',inset:0,zIndex:101,background:'#242628',display:'flex',justifyContent:'center'}}><div style={{width:'100%',maxWidth:480}}><Collection networkBlocked={networkBlocked} onLoadFailure={handleCollectionFailure} key={sharedCollection.user_id} authUser={authUser} supabase={supabase} collectionTargetUserId={sharedCollection.user_id} collectionOwnerName={sharedCollection.nickname} onClose={() => setSharedCollection(null)} setMovieCard={setMovieCard} setMovieCardFlipped={setMovieCardFlipped} setShowMovieCard={setShowMovieCard} fetchWatchProviders={fetchWatchProviders} setWatchProviders={setWatchProviders}/></div></div>}

      {showTrophy && screen === 'grade' && authUser && (
        <TrophyScreen
          onRedeem={redeemTrophy}
          redeeming={trophyRedeeming}
          newTrophyCount={newTrophyCount}
          newFakeTrophyCount={newFakeTrophyCount}
          onFakeAcquisitionComplete={confirmFakeTrophyAcquisition}
          onAcquisitionComplete={confirmTrophyAcquisition}
          selChar={selChar}
          CharAvatar={CharAvatar}
          wallet={walletData}
          instantAnswerActive={instantAnswerActive}
          instantAnswerLabel={instantAnswerLabel}
          walletStatus={trophyWallet.userId === authUser.id ? trophyWallet.status : 'loading'}
          alertMissionIds={[...new Set([...pendingMissionIds, ...(visibleMissionAlerts.key === missionStorageKey ? visibleMissionAlerts.ids : [])])]} totalTrophies={trophyData.userId === authUser.id ? trophyData.total : undefined} onClose={() => setShowTrophy(false)} rows={trophyData.userId === authUser.id ? trophyData.rows : []} status={trophyData.userId === authUser.id ? trophyData.status : 'loading'} onRetry={() => setTrophyRetry(v => v + 1)}
          supabase={supabase} authUser={authUser} showMovieCard={showMovieCard}
          setMovieCard={setMovieCard} setMovieCardFlipped={setMovieCardFlipped}
          setShowMovieCard={setShowMovieCard} fetchWatchProviders={fetchWatchProviders}
          setWatchProviders={setWatchProviders} trailerKey={trailerKey} />
      )}

      {screen === 'collection' && (

        <Collection
          networkBlocked={networkBlocked}
          onLoadFailure={handleCollectionFailure}

          authUser={authUser}
          supabase={supabase}
          setScreen={setScreen}
          selChar={selChar}
          collectionReturnScreen={collectionReturnScreen}
          trailerKey={trailerKey}
          setTrailerKey={setTrailerKey}
          setMovieCard={setMovieCard}
          setMovieCardFlipped={setMovieCardFlipped}
          setShowMovieCard={setShowMovieCard}
          collectionTargetUserId={collectionTargetUserId}
          fetchWatchProviders={fetchWatchProviders}
          setWatchProviders={setWatchProviders}

        />

      )}





      {/* 유튜브 플레이어 모달 */}
      {trailerKey && (
        <div
          onClick={closeTrailer}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '5px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '100%'
            }}
          >
            <div
              style={{
                height: 52,
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingRight: 10
              }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  closeTrailer()
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '1px solid #ffffff',
                  background: 'rgba(0,0,0,0.85)',
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: 500
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                background: '#000',
                borderRadius: '10px',
                overflow: 'hidden',
                boxShadow: '0 10px 40px rgba(0,0,0,0.45)'
              }}
            >
              <iframe

                width="100%"

                height="100%"

                src={
                  Capacitor.getPlatform() === 'ios'
                    ? `https://www.cine-clue.com/trailer?v=${encodeURIComponent(trailerKey)}`
                    : `https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
                }

                title="YouTube player"

                frameBorder="0"

                referrerPolicy="strict-origin-when-cross-origin"

                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"

                allowFullScreen

              />
            </div>
          </div>
        </div>
      )}

      <ProfileModal

        showProfile={isHomeProfile || showProfile}
        editable={isHomeProfile}
        onRequireApp={requireMobileApp}
        hasNewLevelTitle={isHomeProfile && hasNewLevelTitle}
        lastSeenLevel={lastSeenLevel}
        confirmLevelTitle={confirmLevelTitle}
        CHARS={CHARS}
        onChangeCharacter={charId => updateMyProfile({ charId })}
        onChangeNickname={nickname => updateMyProfile({ nickname })}
        setShowProfile={isHomeProfile ? () => { if (hasNewLevelTitle) confirmLevelTitle(); setSettingsPage(null) } : setShowProfile}

        movieCard={movieCard}
        showMovieCard={showMovieCard}
        setShowMovieCard={setShowMovieCard}

        movieCardFlipped={movieCardFlipped}
        setMovieCardFlipped={setMovieCardFlipped}

        profileUser={isHomeProfile ? currentUser : profileUser}
        profileStats={isHomeProfile && trophyReady && homeProfileStats ? {...homeProfileStats, totalTrophies: trophyData.total} : isHomeProfile ? homeProfileStats : profileStats}

        animateStats={isHomeProfile ? !!homeProfileStats : animateStats}

        LEVEL_TITLES={LEVEL_TITLES}

        recommendStatus={recommendStatus}
        loadingDots={loadingDots}

        openMovieRecommend={openMovieRecommend}

        showRecommendModal={showRecommendModal}
        setShowRecommendModal={setShowRecommendModal}

        recommendMovie={recommendMovie}

        setTrailerKey={setTrailerKey}

        CharAvatar={CharAvatar}

        setScreen={setScreen}

        setCollectionReturnScreen={setCollectionReturnScreen}

        currentUser={currentUser}

        skipResultAnimation={skipResultAnimation}
        setSkipResultAnimation={setSkipResultAnimation}
        authUser={authUser}
        setCollectionTargetUserId={setCollectionTargetUserId}

      />

      <MovieFlipCard

        movieCard={movieCard}

        watchProviders={watchProviders}

        showMovieCard={showMovieCard}

        setShowMovieCard={setShowMovieCard}

        movieCardFlipped={movieCardFlipped}

        setMovieCardFlipped={setMovieCardFlipped}

        setTrailerKey={setTrailerKey}

      />


      {collectionNotice && (
        <div style={{position:'fixed', inset:0, zIndex:100000, background:'rgba(0,0,0,.65)', display:'flex', alignItems:'center', justifyContent:'center'}}>
          <div role="alertdialog" aria-modal="true" aria-label="컬렉션 안내" style={{width:'calc(100% - 48px)', maxWidth:340, background:'#f8f1e3', color:'#33271b', borderRadius:16, padding:24, boxSizing:'border-box', textAlign:'center', border:'1px solid #c6a15d'}}>
            <div style={{fontSize:16, fontWeight:700, marginBottom:20}}>나중에 다시 접속해주세요.</div>
            <button onClick={() => setCollectionNotice(false)} style={{border:0, borderRadius:8, padding:'10px 32px', background:'#a77920', color:'#fff', fontWeight:700}}>확인</button>
          </div>
        </div>
      )}
      {showToast && (

        <div style={{

          position: 'fixed',

          left: '50%',

          top: toastPosition === 'top' ? '18%' : undefined,
          bottom: toastPosition === 'top' ? undefined : 90,

          transform: 'translateX(-50%)',

          background: 'rgba(30,30,30,0.92)',

          color: '#fff',

          padding: '12px 18px',

          borderRadius: 999,

          fontSize: '0.78rem',

          fontWeight: 700,

          zIndex: 99999,

          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',

          backdropFilter: 'blur(8px)',

          textAlign: 'center',

          whiteSpace: 'pre-line',
          width: toastPosition === 'top' ? 'max-content' : undefined,
          maxWidth: toastPosition === 'top' ? '90vw' : undefined,
          boxSizing: 'border-box',
          wordBreak: toastPosition === 'top' ? 'keep-all' : undefined,
          pointerEvents: 'none'

        }}>

          {toastMessage}

        </div>

      )}

    </div>
    )}
    {showAppRequired && !networkBlocked && <AppRequiredModal onDismiss={()=>setShowAppRequired(false)} />}
    {networkBlocked && <NetworkOverlay>{networkLong ? <div style={{width:'100%',height:'100%',background:'#fff'}}><NetworkErrorScreen retryCount={retryCount} onHome={() => { if (window.confirm("현재 라운드를 종료하고 연결 복구 후 홈으로 이동할까요?")) { homeAfterRecovery.current = true; void networkWatcher.current?.probe() } }} onRetry={async () => { if (!await networkWatcher.current?.probe()) setRetryCount(v => (v+1)%3) }} /></div> : null}</NetworkOverlay>}
    </>

  )
}