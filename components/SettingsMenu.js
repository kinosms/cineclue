'use client'

import { useEffect, useState, useRef } from 'react'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { supabase, LINK_TEST_USER, KAKAO_TEST_USER, LINK_TEST_USERS, testProvider, LINK_TEST_MARKER, RESTORE_TEST_USERS, RESTORE_TEST_MARKER, getRestoreTestClient } from '../library/supabase'
import { restorePendingWrites } from '../library/pendingWrites'
import { isReviewPlatform, openStoreReview } from '../library/reviewManager'
import {
  playSound,
  playBgm,
  setBgmEnabled,
  setSfxEnabled
} from '../library/audioManager'

import SNSButton, { SNS_SERVICES } from './SNSButton'

export default function SettingsMenu(props) {

  const {
    collectionSharing, sharingBusy, changeCollectionSharing,
    resetRecords, resetBusy,
    showSettings,
    setShowSettings,
    menuItems,
    settingsPage,
    setSettingsPage,
    setShowLogin,
    logout,
    bgmOn,
    setBgmOn,
    sfxOn,
    setSfxOn,
    screen,
    onOpenDeveloper,
    largeIcon = false
  } = props

  const policyLinks = {
    '서비스 이용약관': '/terms',
    '개인정보 처리방침': '/privacy',
    '고객지원': '/support',
  }
  const openPolicy = async (path) => {
    const native = window.Capacitor?.isNativePlatform?.()
    const url = new URL(path, native ? 'https://www.cine-clue.com' : window.location.origin).href
    try {
      if (native) await Browser.open({ url })
      else window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      console.error('policy page open error', error)
      window.alert('페이지를 열 수 없습니다. 다시 시도해 주세요.')
    }
  }

  // Local-only visual preview. No authentication or database writes.
  const [recordPreview, setRecordPreview] = useState('unlinked')
  const [recordProvider, setRecordProvider] = useState('Google')
  const [recordDialog, setRecordDialog] = useState(false)
  const [recordChoice, setRecordChoice] = useState(false)
  useEffect(()=>{ if (!props.nativeRecord?.busy || props.nativeRecord?.dialog) setRecordChoice(false) }, [props.nativeRecord?.busy, props.nativeRecord?.dialog])
  const [localPreview, setLocalPreview] = useState(false)
  useEffect(() => {
    setLocalPreview(!window.Capacitor?.isNativePlatform?.() && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname))
  }, [])
  useEffect(() => { if (!showSettings) { setRecordDialog(false); setRecordChoice(false) } }, [showSettings])
  const recordButton = {width:'100%', minHeight:44, padding:'10px 6px', border:'1px solid #d6bd8c', borderRadius:8, background:'#fffaf0', color:'#33271b', fontSize:12, fontWeight:700, cursor:'pointer', marginTop:8}

  const [linkTestUser, setLinkTestUser] = useState(null)
  const [linkTestBusy, setLinkTestBusy] = useState(false)
  const linkTestLock = useRef(false)
  useEffect(() => {
    if (!showSettings || window.Capacitor?.isNativePlatform?.() || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return
    let active = true
    setLinkTestUser(null)
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active || error) return
      const user = data?.user
      if (LINK_TEST_USERS.includes(user?.id)) {
        setLinkTestUser(user)
        sessionStorage.removeItem(LINK_TEST_MARKER)
      }
    }).catch(console.error)
    return () => { active = false }
  }, [showSettings])

  async function startGoogleLinkTest() {
    if (linkTestLock.current || window.Capacitor?.isNativePlatform?.() || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return
    linkTestLock.current = true
    setLinkTestBusy(true)
    try {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw error
      if (!LINK_TEST_USERS.includes(data?.user?.id) || !data.user.is_anonymous) {
        throw new Error('테스트 대상 익명 계정이 아닙니다.')
      }
      await restorePendingWrites(supabase, data.user.id)
      sessionStorage.setItem(LINK_TEST_MARKER, data.user.id)
      const result = await supabase.auth.linkIdentity({
        provider: testProvider(data.user.id),
        options: { redirectTo: window.location.origin + '/', skipBrowserRedirect: true,
          queryParams: data.user.id === KAKAO_TEST_USER ? {} : { prompt: 'select_account' } }
      })
      if (result.error) throw result.error
      if (!result.data?.url) throw new Error('인증 URL이 없습니다.')
      window.location.assign(result.data.url)
    } catch (error) {
      sessionStorage.removeItem(LINK_TEST_MARKER)
      alert('SNS 연동 테스트 실패: ' + (error?.message || String(error)))
      linkTestLock.current = false
      setLinkTestBusy(false)
    }
  }

  const [restoreEligible, setRestoreEligible] = useState(false)
  const [restoreBusy, setRestoreBusy] = useState(false)
  const restoreLock = useRef(false)
  useEffect(() => {
    if (!showSettings || window.Capacitor?.isNativePlatform?.() || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return
    let active = true
    supabase.auth.getUser().then(({data}) => {
      if (active) setRestoreEligible((RESTORE_TEST_USERS.includes(data?.user?.id) && data.user.is_anonymous) || (LINK_TEST_USERS.includes(data?.user?.id) && !data.user.is_anonymous))
    }).catch(console.error)
    return () => { active = false }
  }, [showSettings])

  async function startRestoreTest(provider = 'google') {
    if (restoreLock.current || window.Capacitor?.isNativePlatform?.() || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return
    restoreLock.current = true
    setRestoreBusy(true)
    try {
      const {data, error} = await supabase.auth.getUser()
      if (error || ![...RESTORE_TEST_USERS, ...LINK_TEST_USERS].includes(data?.user?.id)) throw new Error('테스트 계정이 아닙니다.')
      if (RESTORE_TEST_USERS.includes(data.user.id)) await restorePendingWrites(supabase, data.user.id)
      sessionStorage.setItem(RESTORE_TEST_MARKER, data.user.id)
      sessionStorage.setItem(RESTORE_TEST_MARKER + '_provider', provider)
      const result = await getRestoreTestClient().auth.signInWithOAuth({provider, options:{redirectTo:window.location.origin+'/', skipBrowserRedirect:true, queryParams:provider === 'google' ? {prompt:'select_account'} : {}}})
      if (result.error || !result.data?.url) throw result.error || new Error('인증 URL 없음')
      window.location.assign(result.data.url)
    } catch (e) {
      sessionStorage.removeItem(RESTORE_TEST_MARKER)
      alert('복원 테스트 실패: '+e.message)
      restoreLock.current = false
      setRestoreBusy(false)
    }
  }

  useEffect(() => {
    if (window.Capacitor?.isNativePlatform?.() || !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) || restoreLock.current || ![...RESTORE_TEST_USERS, ...LINK_TEST_USERS].includes(sessionStorage.getItem(RESTORE_TEST_MARKER))) return
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    if (!code && !params.has('error') && !params.has('error_code')) return
    restoreLock.current = true
    setRestoreBusy(true)
    const sourceId = sessionStorage.getItem(RESTORE_TEST_MARKER)
    const targetId = sessionStorage.getItem(RESTORE_TEST_MARKER + '_provider') === 'kakao' ? KAKAO_TEST_USER : LINK_TEST_USER
    sessionStorage.removeItem(RESTORE_TEST_MARKER + '_provider')
    sessionStorage.removeItem(RESTORE_TEST_MARKER)
    async function finish() {
      const isolated = getRestoreTestClient()
      let switched = false
      try {
        const {data: current} = await supabase.auth.getUser()
        if (current?.user?.id !== sourceId) throw new Error('현재 계정이 변경되었습니다.')
        if (!code) throw new Error('인증이 취소되었거나 실패했습니다.')
        const {data, error} = await isolated.auth.exchangeCodeForSession(code)
        if (error) throw error
        if (data?.user?.id !== targetId || data.user.is_anonymous) throw new Error('지정된 SNS 테스트 계정이 아닙니다.')
        const profile = await isolated.from('characters').select('nickname,score').eq('auth_user_id',data.user.id).single()
        if (profile.error) throw profile.error
        if (!window.confirm(`기존 게임 기록\n닉네임: ${profile.data.nickname}\n점수: ${profile.data.score}점\n\n불러오시겠습니까?`)) return
        if (RESTORE_TEST_USERS.includes(current.user.id)) await restorePendingWrites(supabase, current.user.id)
        const activation = await isolated.rpc('cineclue_activate_session')
        if (activation.error || activation.data !== true) throw activation.error || new Error('활성 세션 등록 실패')
        const result = await supabase.auth.setSession({access_token:data.session.access_token,refresh_token:data.session.refresh_token})
        if (result.error) throw result.error
        switched = true
        for (const key of ['cineclue_session','cineclue_current_session','cineclue_app_snapshot']) localStorage.removeItem(key)
      } catch (e) { alert('복원 테스트: '+e.message) }
      finally {
        // Do not revoke the isolated session: it may now be the main session.
        sessionStorage.removeItem('cineclue-restore-test-auth')
        sessionStorage.removeItem('cineclue-restore-test-auth-code-verifier')
        const url = new URL(window.location.href)
        for (const key of ['code','error','error_code','error_description']) url.searchParams.delete(key)
        window.history.replaceState(null,'',url.pathname+url.search+url.hash)
        restoreLock.current = false
        setRestoreBusy(false)
        if (switched) window.location.reload()
      }
    }
    void finish()
  }, [])

  const [resetConfirm, setResetConfirm] = useState(false)
  useEffect(() => { setResetConfirm(false) }, [settingsPage, showSettings])
  const [vibrationOn, setVibrationOn] = useState(true)
  useEffect(() => {
    setVibrationOn(localStorage.getItem('cineclue_vibration') !== 'off')
  }, [showSettings, settingsPage])

  const versionTaps = useRef(0)
  useEffect(() => { versionTaps.current = 0 }, [settingsPage, showSettings])
  const [appVersion, setAppVersion] = useState('1.0.3')
  const [buildNumber, setBuildNumber] = useState('4')

  useEffect(() => {
    async function loadVersionInfo() {
      try {
        if (window.Capacitor?.isNativePlatform?.()) {
          const info = await App.getInfo()
          setAppVersion(info.version)
          setBuildNumber(info.build)
        }
      } catch (e) {
        console.error('version info error', e)
      }
    }

    loadVersionInfo()
  }, [])

    return (
      <div style={{

        position: 'relative',

        flexShrink: 0,

        display: 'flex',

        alignItems: 'center',

        justifyContent: 'center',

        width: largeIcon ? '100%' : 'auto',

        zIndex: 20

      }}>
        <button
          onClick={() => {
            playSound('click')
            setSettingsPage('설정')
            setShowSettings(true)}}
          style={{

            width: largeIcon ? '100%' : 35,

            height: largeIcon ? 86 : 35,

            border: 'none',

            background: 'transparent',

            display: 'flex',

            flexDirection: largeIcon ? 'column' : 'row',

            alignItems: 'center',

            justifyContent: 'center',

            cursor: 'pointer',

            padding: 0

          }}>
         <img

          src="/icons/settings.webp"

          alt="설정"

          style={{

            width: largeIcon ? 64 : 28,

            height: largeIcon ? 64 : 28,

            objectFit: 'contain',

            flexShrink: 0

          }}

        />

          {/* 여기 추가 */}

          {largeIcon && (

            <span style={{

              fontSize: '12px',

              fontWeight: 600,

              color: '#374151',

              lineHeight: '16px',

              whiteSpace: 'nowrap',

              marginTop: '4px'

            }}>

              설정

            </span>

          )}

        </button>
        {settingsPage && settingsPage !== '프로필' && (
          <div onClick={() => { if (!resetBusy && !linkTestBusy) { setSettingsPage(null); setShowSettings(false) } }} style={{
            position:'fixed', inset:0, background:'rgba(0,0,0,.65)', zIndex:120,
            display:'flex', alignItems:'center', justifyContent:'center'
          }}>
            <div role="dialog" aria-modal="true" aria-label="설정" onClick={e => e.stopPropagation()} style={{
              width:'calc(100% - 20px)', maxWidth:460, height:'min(78dvh, 640px)',
              background:'#f8f1e3', border:'2px solid #c6a15d', borderRadius:18,
              boxSizing:'border-box', overflow:'hidden', display:'flex', flexDirection:'column',
              boxShadow:'0 20px 40px rgba(0,0,0,.45)'
            }}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',borderBottom:'1px solid #d9c7a4',flexShrink:0}}>
                <strong style={{color:'#33271b'}}>설정</strong>
                <button aria-label="닫기" disabled={resetBusy || linkTestBusy || restoreBusy || props.nativeRecord?.busy} onClick={() => {setSettingsPage(null);setShowSettings(false)}}
                style={{
                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center',

                  padding: 0,

                  lineHeight: 1,
                  border:'1px solid #a47b36',
                  borderRadius:'50%',
                  width:30,height:30,
                  background:'transparent',
                  color:'#33271b',
                  fontSize:22,
                  lineHeight:1,
                  cursor:'pointer'
                  }}>
                    <span style={{

                      display: 'block',

                      transform: 'translateY(1px)'

                    }}>

                      ×

                    </span>
                    </button>
              </div>
              <div style={{display:'flex',flex:1,minHeight:0}}>
                <nav style={{width:'30%',flexShrink:0,background:'#332b24',padding:'8px 5px',boxSizing:'border-box',overflowY:'auto'}}>
                  {['설정', ...Array.from(new Set([...(menuItems || []).filter(item => !['설정','프로필','로그인','로그아웃'].includes(item)).map(item => item === '이메일' ? '고객지원' : item), '서비스 이용약관']))].map(item => (
                    <button key={item} disabled={resetBusy || linkTestBusy || restoreBusy || props.nativeRecord?.busy} aria-current={settingsPage === item ? 'page' : undefined} onClick={() => {

  playSound('click')

  setSettingsPage(item)

  if (policyLinks[item]) {

    void openPolicy(policyLinks[item])

  }

}} style={{
                      display:'block',width:'100%',textAlign:'left',padding:'12px 7px',border:0,borderBottom:'1px solid rgba(255,255,255,.09)',borderRadius:6,
                      background:settingsPage === item ? '#efc775' : 'transparent',color:settingsPage === item ? '#302315' : '#f8f1e3',fontSize:12,fontWeight:700,whiteSpace:'nowrap',lineHeight:1.5,cursor:'pointer'
                      }}>

                        {item === '서비스 이용약관' ? (
                          <>서비스<br />이용약관</>
                        ) : item === '개인정보 처리방침' ? (

                          <>개인정보<br />처리방침</>

                        ) : item === '영화데이터 사용안내' ? (

                          <>영화데이터<br />사용안내</>

                        ) : item}

                      </button>
                  ))}
                </nav>
                <section key={settingsPage} style={{flex:1,minWidth:0,overflowY:'auto',padding:'16px 10px',overflowWrap:'anywhere',overscrollBehavior:'contain'}}>
                  <div style={{fontSize:'1rem',fontWeight:800,marginBottom:18,color:'#33271b'}}>{settingsPage}</div>
              {/* 내용 */}
              {policyLinks[settingsPage] && (
  <button
    onClick={() => {
      playSound('click')
      void openPolicy(policyLinks[settingsPage])
    }}
    style={{
      width: '100%',
      padding: '12px 8px',
      border: '1px solid #d6bd8c',
      borderRadius: 8,
      background: '#fffaf0',
      color: '#33271b',
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer'
    }}
  >
    페이지 다시 열기 ↗
  </button>
)}
              {settingsPage === '소개' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.8,
                  color: '#5f5a55'
                }}>
                  <div style={{
                    fontSize: '1.2rem',
                    fontWeight: 900,
                    marginBottom: 14,
                    color: '#1a1814'
                  }}>
                    CineCLUE
                  </div>

                  영화를 기억하는 방식은
                  제목보다 장면에 가깝습니다.

                  <br /><br />

                  CineCLUE는
                  장면의 단서를 통해 영화를 맞히는
                  영화 퀴즈 게임입니다.
                </div>
              )}

              {settingsPage === '게임 규칙' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.9,
                  color: '#5f5a55'
                }}>
                  <div style={{
                    borderTop: '1px solid #ece8e2',
                    margin: 15
                  }} />
                  <strong>• 기본 규칙</strong>

    <div style={{ paddingLeft: 16, marginBottom: 12 }}>

      한 라운드는 5문제로 구성됩니다.

      <br />

      힌트를 적게 사용할수록 높은 점수를 획득합니다.

      <br />

      정답 선택은 최대 2회까지 가능합니다.

      <br />

      오답 또는 문제를 넘기면 목숨이 차감됩니다.

    </div>

    <strong>• 콤보 모드</strong>

    <div style={{ paddingLeft: 16, marginBottom: 12 }}>

      3문제 연속 정답 시 콤보 모드가 발동됩니다.

      <br />

      연속 정답에 따라 최대 5배의 점수를 획득합니다.

    </div>

    <strong>• 목숨과 부활</strong>

    <div style={{ paddingLeft: 16, marginBottom: 12 }}>

      목숨을 모두 소진하면 게임이 종료됩니다.

      <br />

      부활을 통해 게임을 계속할 수 있습니다.

    </div>

    <strong>• 포스터 컬렉션</strong>

    <div style={{ paddingLeft: 16, marginBottom: 12 }}>

      정답을 맞히면 영화 포스터를 획득합니다.

      <br />

      다양한 게임 모드를 통해 컬렉션을 채워보세요.

    </div>

    <strong>• 랭킹 및 프로필</strong>

    <div style={{ paddingLeft: 16 }}>

      누적 점수와 최고 연속 정답 기록에 도전하세요.

      <br />

      레벨 타이틀과 장르별 숙련도를 확인할 수 있습니다.
                  </div>
                </div>
              )}

              {settingsPage === '영화데이터 사용안내' && (
                <div style={{
                  fontSize: '0.76rem',
                  lineHeight: 1.6,
                  color: '#5f5a55'
                }}>
                  <div>
                    CineClue는 영화 정보 제공을 위해 TMDB(The Movie Database) API를 사용하고 있습니다.
                    일부 영화 포스터, 줄거리, 배우 및 영상 정보는 TMDB 데이터를 기반으로 제공됩니다.
                  </div>

                  <div style={{ marginTop: 12 }}>
                    This product uses the TMDB API but is not endorsed or certified by TMDB.
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: 8
                  }}>
                    <button
                      onClick={() => Browser.open({
                        url: 'https://www.themoviedb.org/'
                      })}
                      aria-label="TMDB 홈페이지 열기"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        cursor: 'pointer'
                      }}
                    >
                      <img
                        src="/tmdb.webp"
                        alt="TMDB"
                        style={{ width: 80, height: 'auto' }}
                      />
                    </button>
                  </div>

                  <div style={{
                    borderTop: '1px solid #d8c9ae',
                    marginTop: 14,
                    paddingTop: 12
                  }}>
                    <strong style={{ display: 'block', marginBottom: 6, color: '#33271b' }}>저작권 안내</strong>
                    <div>
                      모든 영화 포스터 및 이미지의 저작권은 각 제작사 및 배급사에 있으며, 권리자의 요청 시 즉시 삭제 조치합니다.
                    </div>
                    <div style={{ marginTop: 8 }}>
                      저작권 관련 문의: cinecluegame@gmail.com
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #d8c9ae', marginTop: 14, paddingTop: 12 }}>
                    <div>
                      OTT 작품 바로가기 정보는 Movie of the Night의 Streaming Availability API를 기반으로 제공됩니다.
                    </div>

                    <div style={{ marginTop: 10 }}>
                      Streaming availability information is provided by Streaming Availability API by Movie of the Night.
                    </div>

                    <button
                      onClick={() => Browser.open({
                        url: 'https://www.movieofthenight.com/about/api'
                      })}
                      style={{
                        display: 'block',
                        marginLeft: 'auto',
                        marginTop: 8,
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        color: '#30271f',
                        fontSize: '0.9rem',
                        fontFamily: 'Montserrat, Arial, sans-serif',
                        fontWeight: 800,
                        letterSpacing: '-0.02em',
                        textDecoration: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      Movie of the Night
                    </button>
                  </div>
                </div>
              )}

              {settingsPage === '신고하기' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.8,
                  color: '#5f5a55'
                }}>
                  문제 오류는 퀴즈화면 내 신고버튼을 이용해주세요. <br />
                  기타 신고사항은 이메일을 이용해주시기 바랍니다.
                </div>
              )}


              {settingsPage === '설정' && (
                <div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 6
                  }}>
                    {[
                      {
                        label: '사운드',
                        icon: '♫',
                        on: bgmOn,
                        change: value => {
                          try { localStorage.setItem('cineclue_bgm', value ? 'on' : 'off') } catch (e) { console.error('settings save', e) }
                          setBgmOn(value)
                          setBgmEnabled(value)

                          if (value && screen !== 'intro') {
                            playBgm(
                              screen === 'result' ? 'resultBgm' : 'mainBgm',
                              0.25
                            )
                          }
                        }
                      },
                      {
                        label: '효과음',
                        icon: '◖))',
                        on: sfxOn,
                        change: value => {
                          try { localStorage.setItem('cineclue_sfx', value ? 'on' : 'off') } catch (e) { console.error('settings save', e) }
                          setSfxOn(value)
                          setSfxEnabled(value)
                        }
                      },
                      {
                        label: '진동',
                        icon: '▯',
                        on: vibrationOn,
                        change: value => {
                          localStorage.setItem(
                            'cineclue_vibration',
                            value ? 'on' : 'off'
                          )
                          setVibrationOn(value)
                        }
                      },
                      {
                        label: '포스터 공유',
                        icon: '▣',
                        on: collectionSharing,
                        disabled:
                          sharingBusy ||
                          collectionSharing == null ||
                          !changeCollectionSharing,
                        change: changeCollectionSharing
                      }
                    ].map((item, index) => (
                      <div
                        key={item.label}
                        style={{ display: 'contents' }}
                      >

                        <button
                          role="switch"
                          aria-label={item.label}
                          aria-checked={!!item.on}
                          disabled={item.disabled}
                          onClick={() => item.change(!item.on)}
                          style={{
                            width: '100%',
                            height: 96,
                            minWidth: 0,
                            boxSizing: 'border-box',
                            padding: '9px 1px',
                            border: '1px solid #d6bd8c',
                            borderRadius: 8,
                            background: '#fffaf0',
                            color: '#33271b',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 7,
                            cursor: item.disabled ? 'default' : 'pointer',
                            opacity: item.disabled ? 0.5 : 1
                          }}
                        >
                          <span aria-hidden="true" style={{
                            fontSize: 20,
                            lineHeight: 1
                          }}>
                            {item.icon}
                          </span>

                          <span style={{
                            fontSize: 10,
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                            letterSpacing: '-.5px'
                          }}>
                            {item.label}
                          </span>

                          <span className="ui-center-button" style={{
                            borderRadius: 20,
                            padding: '4px 6px',
                            fontSize: 10,
                            fontWeight: 800,
                            background: item.on ? '#a77920' : '#777',
                            color: '#fff'
                          }}>
                            <span className="ui-button-label">{item.on == null ? '…' : item.on ? 'ON' : 'OFF'}</span>
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>

                  <p style={{
                    fontSize: 12,
                    lineHeight: 1.7,
                    color: '#685b49',
                    marginTop: 12
                  }}>
                    포스터 공유를 OFF로 설정해도
                    랭킹에는 개수가 표시됩니다.
                  </p>
                  {window.Capacitor?.isNativePlatform?.() && (

                    <div style={{

                      borderTop: '1px solid #d9c7a4',

                      margin: '12px 0'

                    }} />

                  )}
                  {isReviewPlatform() && (
                    <button onClick={() => { playSound('click'); void openStoreReview() }} style={{width:'100%',padding:12,marginTop:12,border:'1px solid #d6bd8c',borderRadius:8,background:'#fffaf0',color:'#33271b',fontWeight:700,cursor:'pointer'}}>
                      ★ 씨네클루 평가하기 ↗
                    </button>
                  )}

                  {window.Capacitor?.isNativePlatform?.() && props.nativeRecord && (
                    <div style={{borderTop:'1px solid #d9c7a4',paddingTop:14,marginTop:16}}>
                      <div style={{fontSize:16,fontWeight:800,color:'#33271b'}}>게임 기록 보관</div>
                      <p style={{fontSize:12,lineHeight:1.7,color:'#685b49'}}>기기를 바꾸거나 앱을 다시 설치해도 지금까지의 게임 기록을 이어갈 수 있습니다.</p>
                      {!props.authUser ? <p>계정 확인 중…</p> : !props.authUser.identities?.some(i => ['google','kakao'].includes(i.provider)) ? SNS_SERVICES.map(service => <SNSButton key={service.id} service={service} label="계정 연동하기" loading={props.nativeRecord.operation === `link:${service.id}`} disabled={props.nativeRecord.busy || resetBusy} onClick={()=>props.nativeRecord.start('link',service.id)}/>) : <p style={{fontSize:12,color:'#355b38',fontWeight:700,margin:'8px 0'}}>{SNS_SERVICES.filter(service=>props.authUser.identities.some(i=>i.provider===service.id)).map(service=><span key={service.id} style={{display:'flex',alignItems:'center',gap:5}}><img src={service.icon} alt="" style={{width:14,height:14,objectFit:'contain'}}/>{service.name} 계정 연동 완료</span>)}</p>}
                      {props.authUser && <button disabled={props.nativeRecord.busy || resetBusy} style={recordButton} onClick={()=>setRecordChoice(true)}>기존 게임 기록 불러오기</button>}
                      {recordChoice && <div role="dialog" aria-modal="true" style={{position:'fixed',inset:0,zIndex:150,background:'rgba(0,0,0,.65)',display:'flex',alignItems:'center',justifyContent:'center'}}><div style={{width:'calc(100% - 40px)',maxWidth:300,boxSizing:'border-box',background:'#f8f1e3',padding:18,borderRadius:16,wordBreak:'keep-all',fontSize:13,color:'#33271b'}}><strong style={{fontSize:15}}>기존 게임 기록 불러오기</strong>{SNS_SERVICES.map(service=><SNSButton key={service.id} service={service} label="계정으로 불러오기" loading={props.nativeRecord.operation === `restore:${service.id}`} disabled={props.nativeRecord.busy || resetBusy} onClick={()=>{props.nativeRecord.start('restore',service.id)}}/>)}<button disabled={props.nativeRecord.busy} style={recordButton} onClick={()=>setRecordChoice(false)}>취소</button></div></div>}
                      {['google','kakao'].filter(provider =>
                        props.authUser?.identities?.some(i => i.provider === provider)
                      ).map(provider => (
                        <button
                          key={provider}
                          disabled={props.nativeRecord.busy || resetBusy}
                          style={recordButton}
                          onClick={()=>props.nativeRecord.unlinkProvider(provider)}
                        >
                          {provider === 'kakao' ? '카카오톡' : '구글'} 계정 연동 해제
                        </button>
                      ))}

                    </div>
                  )}
                  {localPreview && linkTestUser?.is_anonymous && (
                    <div style={{borderTop:'1px solid #d9c7a4',paddingTop:12,marginTop:16}}>
                      <strong>SNS 계정 연동 테스트</strong>
                      <button
                        disabled={linkTestBusy}
                        style={recordButton}
                        onClick={startGoogleLinkTest}
                      >
                        {linkTestBusy ? '인증 처리 중…' : testProvider(linkTestUser.id) === 'kakao' ? '카카오 연동 테스트' : 'Google 연동 테스트'}
                      </button>
                    </div>
                  )}
                  {resetRecords && <div style={{borderTop:'1px solid #d9c7a4',paddingTop:12,marginTop:12}}>
                    <div style={{fontSize:'1rem',fontWeight:800,color:'#33271b',marginBottom:12}}>게임 기록 삭제</div>
                    <p style={{fontSize:12,lineHeight:1.7,color:'#685b49'}}>수집한 영화 포스터, 점수, 트로피, 미션, 캐릭터 등 지금까지의 모든 게임 기록을 삭제하고 처음부터 시작합니다.</p>
                    <p style={{fontSize:12,lineHeight:1.7,color:'#685b49'}}>SNS 계정이 연동되어 있다면 연동이 해제됩니다.</p>
                    <p style={{fontSize:11,fontWeight:700,lineHeight:1.6,color:'#D32F2F',margin:'6px 0 14px'}}>⚠️ 삭제된 기록은 다시 복구할 수 없습니다.</p>
                    {resetConfirm && <p style={{fontSize:13,fontWeight:700}}>정말 모든 게임 기록을 삭제하고 처음부터 시작할까요?</p>}
                    <button disabled={resetBusy || linkTestBusy || restoreBusy || props.nativeRecord?.busy} onClick={async()=>{if(!resetConfirm){setResetConfirm(true);return} await resetRecords()}} style={{width:'100%',padding:10,border:0,borderRadius:8,background:'#963838',color:'#fff',fontWeight:700,opacity:resetBusy ? .45 : 1}}>{resetBusy?'삭제 중…':resetConfirm?'삭제 확정':'모든 기록 삭제'}</button>
                    {resetConfirm && <button disabled={resetBusy} onClick={()=>setResetConfirm(false)} style={{width:'100%',padding:8,marginTop:6}}>취소</button>}
                  </div>}

                </div>
              )}

              {settingsPage === '버전정보' && (
                <div onClick={() => {
                  if (!onOpenDeveloper) return
                  if (++versionTaps.current === 10) {
                    versionTaps.current = 0
                    setSettingsPage(null)
                    setShowSettings(false)
                    onOpenDeveloper()
                  }
                }} style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.8,
                  color: '#5f5a55'
                }}>

                  버전 : v{appVersion}
                    <div style={{
                      fontSize: '0.72rem',
                      color: '#5f5a55'
                    }}>

                      Build : {buildNumber}

                    </div>
                </div>
              )}

                </section>
              </div>
            </div>
          </div>
        )}

      </div>

    )

}
