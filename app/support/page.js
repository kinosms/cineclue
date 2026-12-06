export const metadata = {
  title: '고객 지원 | CineClue',
  description: '씨네클루 고객 지원 및 서비스 문의',
}

export default function SupportPage() {
  const sections = [
    {
      number: '01',
      title: '게임 이용 안내',
      description:
        '영화 힌트를 보고 제목을 맞혀 보세요. 정답을 맞히면 점수를 획득하고 영화 포스터를 수집할 수 있습니다.',
    },
    {
      number: '02',
      title: '오류 및 문제 신고',
      description:
        '퀴즈 화면의 신고 기능으로 잘못된 영화 정보나 힌트를 신고할 수 있습니다. 게임 오류 및 광고 재생 문제는 고객지원 이메일로 알려주세요.',
    },
    {
      number: '03',
      title: '계정 및 데이터 삭제',
      description:
        '설정의 계정 삭제 및 초기화 항목에서 계정을 직접 삭제할 수 있습니다. 삭제한 기록은 복구할 수 없으며 새 계정이 생성됩니다. 앱 이용이 어려운 경우 고객지원 이메일로 문의해 주세요.',
    },
    {
      number: '04',
      title: '닉네임 및 신고 정책',
      description: '정치·종교적 갈등, 욕설, 혐오 등 부적절한 닉네임 사용시 임의로 계정이 삭제될 수 있습니다. 점수 또는 컬렉션 랭킹에서 상대방 캐릭터를 터치하여 부적절한 닉네임을 신고할 수 있습니다. 신고는 운영자 검토 대상이며 즉시 계정이 삭제되는 것은 아닙니다.',
    },
    {
      number: '05',
      title: '선택적 보상형 광고',
      description: '광고는 정답 확인 및 캐릭터 부활을 선택할 때 제공됩니다. 광고를 시청하지 않아도 게임을 이용할 수 있으며 캐릭터가 사망하면 새 게임을 시작할 수 있습니다.',
    },
  ]

  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        overflowY: 'auto',
        background: '#111214',
        color: '#f4f4f5',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif',
        fontSize: '14px',
        lineHeight: 1.7,
        textAlign: 'left',
        boxSizing: 'border-box',
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 560,
          margin: '0 auto',
          padding: '48px 24px 32px',
          boxSizing: 'border-box',
        }}
      >
        {/* 브랜드 */}
        <div
          style={{
            color: '#F5C518',
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '-0.8px',
            marginBottom: 40,
          }}
        >
          CineClue
        </div>

        {/* 페이지 제목 */}
        <div
          style={{
            fontSize: 10,
            letterSpacing: '3px',
            color: '#929298',
            marginBottom: 8,
          }}
        >
          HELP CENTER
        </div>

        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: '-1px',
            lineHeight: 1.4,
            margin: '0 0 12px',
          }}
        >
          무엇을 도와드릴까요?
        </h1>

        <p
          style={{
            fontSize: 14,
            color: '#a1a1aa',
            lineHeight: 1.8,
            margin: '0 0 32px',
          }}
        >
          씨네클루를 이용해 주셔서 감사합니다.
          <br />
          궁금한 점이나 불편한 사항을 알려주세요.
        </p>

        {/* 지원 항목 */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {sections.map((section) => (
            <section
              key={section.number}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 16,
                padding: '20px',
                background: '#1b1c20',
                border: '1px solid #2b2c31',
                borderRadius: 12,
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#F5C518',
                  paddingTop: 2,
                  flexShrink: 0,
                }}
              >
                {section.number}
              </span>

              <div>
                <h2
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    margin: '0 0 8px',
                    lineHeight: 1.5,
                  }}
                >
                  {section.title}
                </h2>

                <p
                  style={{
                    fontSize: 14,
                    color: '#a1a1aa',
                    margin: 0,
                    lineHeight: 1.8,
                  }}
                >
                  {section.description}
                </p>
              </div>
            </section>
          ))}
        </div>

        {/* 고객 문의 */}
        <section
          style={{
            marginTop: 32,
            padding: '26px 20px',
            borderRadius: 12,
            background: '#1b1c20',
            border: '1px solid #3b3522',
            textAlign: 'center',
          }}
        >
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              margin: '0 0 8px',
            }}
          >
            도움이 필요하신가요?
          </h2>

          <p
            style={{
              fontSize: 13,
              color: '#a1a1aa',
              margin: '0 0 18px',
            }}
          >
            cinecluegame@gmail.com
          </p>

          <a
            href="mailto:cinecluegame@gmail.com?subject=CineClue%20고객%20문의"
            style={{
              display: 'inline-block',
              background: '#F5C518',
              color: '#111214',
              padding: '12px 32px',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            이메일 문의하기
          </a>
        </section>

        {/* 하단 */}
        <footer style={{ borderTop: '1px solid #2b2c30', marginTop: 20, padding: '28px 0', textAlign: 'center', color: '#a1a1aa', fontSize: 13 }}>
          <nav aria-label="하단 메뉴" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '8px 12px' }}>
            <a href="/terms" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>서비스 이용약관</a>
            <span aria-hidden="true">·</span>
            <a href="/privacy" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>개인정보처리방침</a>
            <span aria-hidden="true">·</span>
            <a href="/delete-account" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>계정 삭제 안내</a>
            <span aria-hidden="true">·</span>
            <a href="/support" aria-current="page" style={{ color: '#F5C518', textDecoration: 'none', whiteSpace: 'nowrap' }}>고객지원</a>
            </nav>
          <p style={{ margin: '14px 0 0' }}>© 2026 CineClue. All rights reserved.</p>
        </footer>
      </div>
    </main>
  )
}