'use client'
import { playSound } from '../library/audioManager'
import { getModeSkin } from './ModeSkins'
import DefaultAnimatedBackground from './DefaultAnimatedBackground'
export default function RankingScreen({ ranking, currentUser, selGrade, displayScore, CHARS, CharAvatar, authUser, showAppToast, setProfileStats, setProfileUser, setAnimateStats, getProfileStats, supabase, setShowProfile, onClose, loading, LEVEL_TITLES = {} }) {
  const isSciFi = selGrade === 'sf'
  const isHorrorParty = selGrade === 'horror'
  const skin = getModeSkin(selGrade)
  const selChar = currentUser?.charId
  const users = []
  const points = Number(displayScore ?? currentUser?.score ?? 0) || 0
  const level = Math.floor(Math.max(0, points) / 50000) + 1
  const title = LEVEL_TITLES[Math.min(level, 100)] || ""
  const sorted = [...(ranking || [])].map(r => String(r.user_id) === String(currentUser?.userId) ? {...r, score: displayScore ?? r.score} : r).sort((a,b) => b.score-a.score)
  let lastRank = 1
  const ranked = sorted.map((r,i) => ({...r, rank: lastRank = i && r.score === sorted[i-1].score ? lastRank : i+1}))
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


  return <div style={{position:'fixed', inset:0, zIndex:100, display:'flex', justifyContent:'center', background:'#242628'}}>
    <div style={{position:'relative', isolation:'isolate', width:'100%', maxWidth:480, height:'100dvh', boxSizing:'border-box', display:'flex', flexDirection:'column', padding:'calc(16px + env(safe-area-inset-top)) 20px calc(16px + env(safe-area-inset-bottom))', background:skin.key !== 'default' ? `url(${skin.background}) center / cover no-repeat` : '#F7EBDD'}}>
      {skin.key === 'default' && <DefaultAnimatedBackground />}
      <div style={{position:'relative',display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1.35fr) auto auto',alignItems:'center',gap:6,flexShrink:0,minHeight:76,boxSizing:'border-box',padding:'8px 24px 8px 8px',marginBottom:12,borderRadius:12,background:rankingSkin.panelBg,border:`2px solid ${rankingSkin.panelBorder}`,boxShadow:'0 5px 15px rgba(0,0,0,.35), inset 0 0 0 2px rgba(255,255,255,.12)',color:rankingSkin.text,minWidth:0}}>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3,minWidth:0}}>
          <CharAvatar charId={selChar} size={34}/>
          <div style={{fontSize:'0.68rem',fontWeight:700,textAlign:'center',overflowWrap:'anywhere',lineHeight:1.2,maxWidth:'100%'}}>{currentUser?.nickname || 'USER'}</div>
        </div>
        <div style={{fontSize:'0.95rem',fontWeight:800,lineHeight:1.2,textAlign:'center',minWidth:0,overflowWrap:'anywhere'}}>{title}</div>
        <div style={{fontSize:'1rem',fontWeight:900,color:isSciFi?'#78efff':isHorrorParty?'#ffd19a':'#80551f',whiteSpace:'nowrap'}}>Lv.{level}</div>
        <div style={{fontSize:'clamp(1rem, 4.5vw, 1.4rem)',fontWeight:900,color:rankingSkin.text,whiteSpace:'nowrap'}}>{points.toLocaleString()}점</div>
        <button

  aria-label="닫기"

  onClick={() => {

    playSound('click')

    onClose()

  }}

  style={{

    position: 'absolute',

    top: 4,

    right: 4,

    width: 20,

    height: 20,

    padding: 0,

    display: 'flex',

    alignItems: 'center',

    justifyContent: 'center',

    borderRadius: '50%',

    border: `1px solid ${rankingSkin.panelBorder}`,

    background: rankingSkin.panelBg,

    color: rankingSkin.text,

    cursor: 'pointer'

  }}

>

  <svg

  width="12"

  height="12"

  viewBox="0 0 24 24"

  fill="none"

  stroke="currentColor"

  strokeWidth="2.5"

  strokeLinecap="round"

  style={{

    position: 'absolute',

    top: '50%',

    left: '50%',

    transform: 'translate(-50%, -50%)',

    display: 'block',

    margin: 0,

    padding: 0

  }}

>

  <path d="M6 6L18 18M18 6L6 18" />

</svg>

</button>
      </div>
      <div style={{flex:1,minHeight:0,position:'relative'}}>
        {loading || !ranked.length ? <div style={{height:'100%',display:'grid',placeItems:'center',background:rankingSkin.panelBg,border:`2px solid ${rankingSkin.panelBorder}`,borderRadius:12,color:rankingSkin.text}}>{loading ? 'loading...' : '랭킹 정보가 없습니다'}</div> : <>
                {(() => {
                  const safeRanking = Array.isArray(ranked) ? ranked : []
                  const safeUsers = Array.isArray(users) ? users : []
                  const TOP_LIMIT = 10
                  const myRankIndex = safeRanking.findIndex(
                    r =>
                      String(r.user_id) === String(currentUser?.userId)
                  )
                  const myRank =
                    myRankIndex >= 0
                      ? safeRanking[myRankIndex]?.rank
                      : null
                  const myRankData =
                    myRankIndex >= 0
                      ? safeRanking[myRankIndex]
                      : null
                  return (

                    <div style={{

                        background: rankingSkin.panelBg,

                        border: `2px solid ${rankingSkin.panelBorder}`,

                        borderRadius: 12,

                        padding: 6,

                        boxShadow: `

                          0 5px 15px rgba(0,0,0,.35),

                          inset 0 0 0 2px rgba(255,255,255,.12)

                        `,

                        height: '100%',

                        boxSizing: 'border-box',

                        overflowY: 'auto',

                        overflowX: 'hidden',

                        WebkitOverflowScrolling: 'touch',

                        overscrollBehavior: 'contain',

                        scrollbarWidth: 'none'

                    }}>

                      {Array.from({ length: Math.min(TOP_LIMIT, safeRanking.length) }).map((_, i) => {
                        const r = safeRanking[i] || null
                        const char = r ? CHARS.find(c => c.id === r.character_id) : null
                        const isMe =
                          r &&
                            String(r.user_id) === String(currentUser?.userId)
                        const isAnimated = false

                        return (
                          <div
                            key={i}
                            style={{

                            position: 'relative',

                            borderRadius: isMe ? 6 : 0,

                            border: isMe

                              ? `1px solid ${rankingSkin.myBorder}`

                              : '1px solid transparent',

                            borderBottom: isMe

                              ? `1px solid ${rankingSkin.myBorder}`

                              : `1px solid ${rankingSkin.divider}`,

                            background: isMe

                              ? rankingSkin.myBg

                              : 'transparent',

                            color: rankingSkin.text,

                            boxShadow: isMe

                              ? 'inset 0 0 8px rgba(255,255,255,.15)'

                              : 'none',

                            padding: '10px 8px',

                            marginBottom: 0,

                            minHeight: 36,

                            display: 'flex',

                            alignItems: 'center',

                            gap: 8,

                            animation: isAnimated

                              ? 'fadeUp 0.3s ease forwards'

                              : 'none',

                            opacity: isAnimated ? 0 : 1,

                            animationDelay: `${i * 0.08}s`

                          }}
                          >

                            {/* 순위 */}
<div style={{
  width: 58,
  height: 32,
  flexShrink: 0,

  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',

  background:
    r?.rank === 1
      ? 'linear-gradient(135deg, #a52b20, #68140e)'
      : r?.rank === 2
        ? 'linear-gradient(135deg, #345c76, #193447)'
        : r?.rank === 3
          ? 'linear-gradient(135deg, #48603a, #263b20)'
          : 'transparent',

  border:
    r?.rank === 1
      ? '1.5px solid #d5aa54'
      : r?.rank === 2
        ? '1.5px solid #849eae'
        : r?.rank === 3
          ? '1.5px solid #9ca77a'
          : 'none',

  borderRadius: 4,

  boxShadow: r?.rank <= 3
    ? 'inset 0 0 0 2px rgba(255,255,255,.12)'
    : 'none',

  clipPath: r?.rank <= 3
    ? 'polygon(8% 0, 92% 0, 100% 20%, 100% 80%, 92% 100%, 8% 100%, 0 80%, 0 20%)'
    : 'none'
}}>
  <span style={{
    fontSize: '0.8rem',
    fontWeight: 900,

    color: r?.rank === 1
      ? '#ffdc80'
      : r?.rank <= 3
        ? '#f4e9d3'
        : rankingSkin.text,

    textShadow: r?.rank <= 3
      ? '0 1px 3px rgba(0,0,0,.6)'
      : 'none'
  }}>
    {r ? `${r.rank}위` : '-'}
  </span>
</div>

                            {/* 캐릭터 + 📊 */}
                            {r ? (
                              <div style={{
                                position: 'relative',
                                width: 28,
                                height: 28,
                                flexShrink: 0
                              }}>

                                {/* 캐릭터 */}
                                <div
                                  onClick={async() => {
                                    if (!authUser) {
                                      showAppToast('로그인 후 이용 가능합니다')
                                      return
                                    }
                                    playSound('click')
                                    // 🔥 이전 프로필 초기화
                                    setProfileStats(null)
                                    // 🔥 랭킹 row 자체 저장
                                    setProfileUser(r)
                                    setAnimateStats(false)
                                      const profile = await getProfileStats(
                                        supabase,
                                        r.user_id
                                      )
                                    setProfileStats(profile)
                                    requestAnimationFrame(() => {
                                      setAnimateStats(true)
                                    })
                                    setShowProfile(true)
                                  }}
                                  style={{
                                    cursor: 'pointer'
                                  }}
                                >
                                  <CharAvatar
                                    charId={r.character_id}
                                    size={40}
                                  />
                                </div>
                              
                              </div>
                            ) : (
                              <div style={{
                                width: 28,
                                height: 28,
                                borderRadius: '50%',
                                background: '#f0eeea',
                                flexShrink: 0
                              }} />
                            )}
                            {/* 이름 */}
                            <div style={{
                              flex: 1,
                              minWidth: 0,
                              marginLeft: 15,
                            }}>
                              <div style={{
                                fontSize:
                                (r?.nickname || '').length >= 13 ? '0.65rem' :
                                (r?.nickname || '').length >= 10 ? '0.7rem' :
                                (r?.nickname || '').length >= 7 ? '0.8rem' :
                                (r?.nickname || '').length >= 5 ? '0.85rem' :
                                '0.95rem',
                                fontWeight: 700,
                                color: r
                                  ? isSciFi
                                    ? '#FFFFFF'
                                    : isHorrorParty
                                      ? '#f2f2f2'
                                      : '#1a1814'
                                  : isSciFi
                                    ? 'rgba(255,255,255,.35)'
                                    : isHorrorParty
                                      ? 'rgba(255,255,255,.35)'
                                      : '#c0bbb4',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}>
                                {r
                                  ? (r.nickname || char?.name || 'USER')
                                  : '-'
                                }
                              </div>
                            </div>
                            {/* 점수 및 최고 연속 정답 기록 */}

<div style={{

  display: 'flex',

  flexDirection: 'column',

  alignItems: 'flex-end',

  justifyContent: 'center',

  gap: 3,

  flexShrink: 0,

  whiteSpace: 'nowrap'

}}>

  {/* 점수 */}

  <div style={{

    fontSize:

  Number(r?.score || 0) >= 1000000000 ? '0.75rem' :

  Number(r?.score || 0) >= 100000000 ? '0.8rem' :

  Number(r?.score || 0) >= 10000000 ? '0.85rem' :

  Number(r?.score || 0) >= 1000000 ? '0.9rem' :

  '1rem',

    fontWeight: 800,

    color: r

      ? isSciFi

        ? '#00E5FF'

        : isHorrorParty

          ? '#f2f2f2'

          : '#1a1814'

          : isSciFi

            ? 'rgba(255,255,255,.35)'

            : isHorrorParty

              ? 'rgba(255,255,255,.35)'

              : '#c0bbb4',

                lineHeight: 1.1

              }}>

                {r ? Number(r.score || 0).toLocaleString() : '0'}

              </div>

              {/* 최고 연속 정답 기록 */}
              {Number(r?.max_streak || 0) > 0 && (
                <div style={{
                  width: 55,

                  height: 24,

                  boxSizing: 'border-box',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center',

                  gap: 3,

                  fontSize: '0.6rem',

                  fontWeight: 800,

                  padding: 0,

                  borderRadius: 4,

                  whiteSpace: 'nowrap',

                  lineHeight: 1.2,

                  flexShrink: 0,

                  background:

                  r.max_streak >= 20

                    ? (isHorrorParty ? '#39263F' : '#38145C')

                    : r.max_streak >= 10

                      ? (isHorrorParty ? '#632923' : '#A82C18')

                      : r.max_streak >= 5

                        ? (isHorrorParty ? '#493824' : '#FFD580')

                        : (isHorrorParty ? '#38302D' : '#E5E0D5'),

                      color:

                        r.max_streak >= 20 ? '#F0C2FF' :

                        r.max_streak >= 10 ? '#FFE6C0' :

                        r.max_streak >= 5

                          ? (isHorrorParty ? '#D9B879' : '#805000')

                          : (isHorrorParty ? '#BDB0A5' : '#655B4C'),

                                      border: 'none',

                                      boxShadow: 'none',
                                      }}>
                                        {r.max_streak >= 10 ? '🔥' : (

                                        <span style={{

                                          color: r.max_streak >= 5

                                            ? (isHorrorParty ? '#D9B879' : '#805000')

                                            : (isHorrorParty ? '#BDB0A5' : '#655B4C'),

                                          fontSize: r.max_streak >= 5 ? '0.8rem' : '0.65rem',

                                          fontWeight: 900,

                                        }}>

                                          {r.max_streak >= 5 ? '⚡︎' : '◆'}

                                        </span>

                                      )}

                                      {Number(r.max_streak)}연속
                                      </div>
                                    )}

                                  </div>
                          </div>
                        )
                      })}

                      {myRank && myRank > TOP_LIMIT && (
                        <div style={{
                          marginTop: 8,
                          padding: '12px 14px',
                          borderRadius: 14,
                          background: isSciFi
                            ? 'rgba(7,45,60,.95)'
                            : '#fff5f6',

                          border: isSciFi
                            ? '2px solid rgba(0,229,255,.9)'
                            : '2px solid #e8808c',
                          boxShadow: isSciFi
                            ? '0 0 12px rgba(0,217,245,.20)'
                            : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10
                        }}>
                          <div style={{
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            color: isSciFi ? '#FFFFFF' : '#e8808c'
                          }}>
                            내 순위
                          </div>

                          <div style={{
                            fontSize: '1rem',
                            fontWeight: 900,
                            color: isSciFi ? '#00E5FF' : '#e8808c'
                          }}>
                            {myRank}위
                          </div>
                          <CharAvatar charId={selChar} size={28} />
                          <div style={{
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            color: isSciFi ? '#FFFFFF' : undefined,
                            flex: 1,
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {myRankData?.nickname || 'USER'}
                          </div>
                          {/* 내 점수 및 최고 연속 정답 기록 */}

                          <div style={{

                            display: 'flex',

                            flexDirection: 'column',

                            alignItems: 'flex-end',

                            justifyContent: 'center',

                            gap: 4,

                            flexShrink: 0,

                            whiteSpace: 'nowrap'

                          }}>

                            {/* 내 점수 */}

                            <div style={{

                              fontSize: '0.9rem',

                              fontWeight: 900,

                              color: isSciFi ? '#00E5FF' : undefined,

                              lineHeight: 1.1

                            }}>

                              {(displayScore || 0).toLocaleString()}

                            </div>

                            {/* 내 최고 연속 정답 기록 */}

                            <div style={{

                              fontSize: '0.6rem',

                              fontWeight: 700,

                              color: isSciFi ? '#FFD58A' : '#96703A',

                              lineHeight: 1.1

                            }}>

                              최고 {Number(myRankData?.max_streak || 0)}연속

                            </div>

                          </div>
                        </div>
                      )}

                        </div>

                  )

                })()}
</>}
      </div>
    </div>
  </div>
}
