export const metadata = {
  title: '고객 지원 | CineClue',
  description: '씨네클루 고객 지원 및 서비스 문의',
}

export default function SupportPage() {
  return (
    <main style={{
      minHeight: '100vh',
      background: '#101114',
      color: '#ffffff',
      padding: '60px 24px',
      fontFamily: 'Arial, sans-serif',
      lineHeight: 1.8
    }}>
      <div style={{
        maxWidth: 680,
        margin: '0 auto'
      }}>
        <h1 style={{
          fontSize: 32,
          marginBottom: 0,
          color: '#F5C518'
        }}>
          CineClue
        </h1>

        <h2>고객 지원</h2>

        <p style={{ color: '#cccccc' }}>
          씨네클루를 이용해 주셔서 감사합니다.
          서비스 이용 중 불편한 사항이나 궁금한 점이
          있으시면 언제든지 문의해 주세요.
        </p>

        <hr style={{ border: '1px solid #333' }} />

        <h3>게임 이용 안내</h3>
        <p>
          영화에 대한 힌트를 확인하고 제목을 맞혀 보세요.
          정답을 맞히면 점수를 획득하고 영화 포스터를
          수집할 수 있습니다.
        </p>

        <h3>오류 및 문제 신고</h3>
        <p>
          게임 진행 오류, 잘못된 영화 정보 및 힌트,
          광고 재생 오류 등 서비스 이용 중 발생한
          문제를 알려주세요.
        </p>

        <h3>계정 및 데이터 삭제</h3>
        <p>
          계정 또는 게임 데이터 삭제를 원하시는 경우
          아래 이메일로 요청해 주세요.
        </p>

        <h3>고객 문의</h3>
        <p>이메일: cinecluegame@gmail.com</p>

        <a
          href="mailto:cinecluegame@gmail.com?subject=CineClue 고객 문의"
          style={{
            display: 'inline-block',
            padding: '12px 28px',
            background: '#F5C518',
            color: '#111',
            borderRadius: 8,
            fontWeight: 'bold',
            textDecoration: 'none'
          }}
        >
          이메일 문의하기
        </a>

        <hr style={{
          border: '1px solid #333',
          margin: '40px 0 20px'
        }} />

        <div style={{ fontSize: 14 }}>
          <a href="/privacy" style={{ color: '#aaa' }}>
            개인정보 처리방침
          </a>

          <span style={{ margin: '0 12px', color: '#555' }}>
            |
          </span>

          <a href="/" style={{ color: '#aaa' }}>
            씨네클루 홈
          </a>

          <p style={{ color: '#777' }}>
            © 2026 CineClue. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  )
}