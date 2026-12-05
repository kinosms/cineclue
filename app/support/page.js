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
        '잘못된 영화 정보나 힌트, 게임 진행 오류, 광고 재생 문제 등 이용 중 발생한 불편 사항을 알려주세요.',
    },
    {
      number: '03',
      title: '계정 및 데이터 삭제',
      description:
        '계정 또는 게임 데이터 삭제를 원하시는 경우 고객 지원 이메일로 문의해 주세요.',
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
        <footer
          style={{
            borderTop: '1px solid #292a2e',
            marginTop: 36,
            paddingTop: 24,
            textAlign: 'center',
            fontSize: 12,
            color: '#71717a',
          }}
        >
          <div style={{ marginBottom: 12 }}>
            <a
              href="/privacy"
              style={{
                color: '#a1a1aa',
                textDecoration: 'none',
              }}
            >
              개인정보 처리방침
            </a>

            <span style={{ margin: '0 14px' }}>·</span>

            <a
              href="/"
              style={{
                color: '#a1a1aa',
                textDecoration: 'none',
              }}
            >
              씨네클루 홈
            </a>
          </div>

          © 2026 CineClue. All rights reserved.
        </footer>
      </div>
    </main>
  )
}