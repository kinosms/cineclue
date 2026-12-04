'use client'

import { useEffect, useState, useRef } from 'react'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import {
  playSound,
  playBgm,
  setBgmEnabled,
  setSfxEnabled
} from '../library/audioManager'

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

  const [resetCollection, setResetCollection] = useState(false)
  const [resetPoints, setResetPoints] = useState(false)
  const [resetConfirm, setResetConfirm] = useState(false)
  useEffect(() => { setResetCollection(false); setResetPoints(false); setResetConfirm(false) }, [settingsPage])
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
          <div onClick={() => { if (!resetBusy) { setSettingsPage(null); setShowSettings(false) } }} style={{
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
                <button aria-label="닫기" disabled={resetBusy} onClick={() => {setSettingsPage(null);setShowSettings(false)}} 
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
                  {['설정', ...(menuItems || []).filter(item => !['설정','프로필','로그인','로그아웃'].includes(item))].map(item => (
                    <button key={item} disabled={resetBusy} aria-current={settingsPage === item ? 'page' : undefined} onClick={() => {playSound('click');setSettingsPage(item)}} style={{
                      display:'block',width:'100%',textAlign:'left',padding:'12px 7px',border:0,borderBottom:'1px solid rgba(255,255,255,.09)',borderRadius:6,
                      background:settingsPage === item ? '#efc775' : 'transparent',color:settingsPage === item ? '#302315' : '#f8f1e3',fontSize:12,fontWeight:700,whiteSpace:'nowrap',lineHeight:1.5,cursor:'pointer'
                      }}>

                        {item === '개인정보 처리방침' ? (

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

              {settingsPage === '이메일' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.8,
                  color: '#5f5a55'
                }}>
                  Contact Us
                  <br />
                  cinecluegame@gmail.com
                </div>
              )}

              {settingsPage === '개인정보 처리방침' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.9,
                  color: '#5f5a55'
                }}>
                  CineCLUE는 게임 진행을 위해 일부 데이터를 저장할 수 있습니다.
                  <br />
                  게스트 플레이의 경우 데이터는 브라우저 저장소에 저장될 수 있습니다.
                  <br /><br />
                  저장될 수 있는 정보 :
                  <br />
                  • 닉네임
                  <br />
                  • 게임 기록 및 점수
                  <br />
                  • 로그인 정보
                  <br />
                  <div style={{
                    borderTop: '1px solid #ece8e2',
                    margin: '18px 0'
                  }} />
                  CineCLUE는 서비스 및 광고를 위해 외부 서비스를 사용할 수 있습니다.
                  <br /><br />
                  사용될 수 있는 서비스:
                  <br />
                  • Supabase
                  <br />
                  • Vercel
                  <br />
                  • Google AdMob
                  <br />
                  • TMDB API
                </div>
              )}

              {settingsPage === '영화데이터 사용안내' && (
                <div style={{
                  fontSize: '0.82rem',
                  lineHeight: 1.9,
                  color: '#5f5a55'
                }}>
                  CineClue는 영화 정보 제공을 위해 TMDB(The Movie Database) API를 사용하고 있습니다.
                  <br />
                  일부 영화 포스터, 줄거리, 배우 및 영상 정보는 TMDB 데이터를 기반으로 제공됩니다.

                  <br />
                  <br />
                  This product uses the TMDB API but is not endorsed or certified by TMDB.
                  <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}>
                    <button

                      onClick={async () => {

                        await Browser.open({

                          url: 'https://www.themoviedb.org/'

                        })

                      }}

                      aria-label="TMDB 홈페이지 열기"

                      style={{

                        border: 'none',

                        background: 'transparent',

                        padding: 0,

                        cursor: 'pointer',

                        display: 'flex'

                      }}

                    >

                      <img

                        src="/tmdb.webp"

                        alt="TMDB"

                        style={{

                          width: 80

                        }}

                      />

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
                        {index === 3 && (
                          <div style={{
                            gridColumn: '1 / -1',
                            borderTop: '1px solid #d9c7a4',
                            margin: '12px 0'
                          }} />
                        )}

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

                          <span style={{
                            borderRadius: 20,
                            padding: '4px 6px',
                            fontSize: 10,
                            fontWeight: 800,
                            background: item.on ? '#a77920' : '#777',
                            color: '#fff'
                          }}>
                            {item.on == null ? '…' : item.on ? 'ON' : 'OFF'}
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
                  {resetRecords && <div style={{

                    borderTop:'1px solid #d9c7a4',

                    paddingTop:12,

                    marginTop:12

                  }}>
                    <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 12
                  }}>
                    <span style={{
                      fontSize: '1rem',
                      fontWeight: 800,
                      color: '#33271b',
                      flexShrink: 0
                    }}>
                      초기화
                    </span>

                    <span style={{
                      fontSize: 10,
                      fontWeight: 400,
                      color: '#685b49'
                    }}>
                      닉네임과 생명은 유지됩니다
                    </span>
                  </div>

<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: 6,
  marginBottom: 14
}}>
  {[
    {
      label: '포스터컬렉션 삭제',
      checked: resetCollection,
      change: setResetCollection
    },
    {
      label: '퀴즈점수 삭제',
      checked: resetPoints,
      change: setResetPoints
    }
  ].map(item => (
    <label
      key={item.label}
      style={{
        width: '100%',
        height: 64,
        minWidth: 0,
        boxSizing: 'border-box',
        padding: '9px 1px',
        border: item.checked
          ? '2px solid #D32F2F'
          : '1px solid #d6bd8c',
        borderRadius: 8,
        background: item.checked
          ? '#FCE4E4'
          : '#fffaf0',
        color: item.checked
          ? '#C62828'
          : '#33271b',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        cursor: resetBusy || resetConfirm
          ? 'default'
          : 'pointer',
        transition: 'all 0.15s ease'
      }}
    >

      <span style={{
        fontSize: 11,
        fontWeight: 800,
        whiteSpace: 'nowrap'
      }}>
        {item.label}
      </span>

      <input
        type="checkbox"
        disabled={resetBusy || resetConfirm}
        checked={item.checked}
        onChange={e => {
          playSound('click')
          item.change(e.target.checked)
        }}
        style={{
          width: 16,
          height: 16,
          accentColor: '#D32F2F',
          margin: 0,
          cursor: resetBusy || resetConfirm
            ? 'default'
            : 'pointer'
        }}
      />
    </label>
  ))}
</div>

<p style={{
  fontSize: 11,
  fontWeight: 700,
  lineHeight: 1.6,
  color: '#FF0000',
  margin: '6px 0 14px'
}}>
  ⚠️ 삭제된 기록은 복구할 수 없습니다
</p>
                    {resetConfirm && <p style={{fontSize:13,fontWeight:700}}>정말 { [resetCollection && '컬렉션', resetPoints && '점수'].filter(Boolean).join(' 및 ') } 기록을 삭제할까요?</p>}
                    <button disabled={resetBusy || (!resetCollection && !resetPoints)} onClick={async()=>{if(!resetConfirm){setResetConfirm(true);return} await resetRecords({collection:resetCollection,points:resetPoints})}} style={{width:'100%',padding:10,border:0,borderRadius:8,background:'#963838',color:'#fff',fontWeight:700,opacity:resetBusy || (!resetCollection && !resetPoints) ? .45 : 1}}>{resetBusy?'초기화 중…':resetConfirm?'삭제 확정':'초기화'}</button>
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
