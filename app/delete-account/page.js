const sectionStyle = { borderTop: '1px solid #2b2c30', padding: '24px 0', color: '#b8b8bf' }
const headingStyle = { fontSize: 19, fontWeight: 700, color: '#f4f4f5', margin: '0 0 12px' }

export default function DeleteAccountPage() {
  return (
    <main style={{ minHeight: '100dvh', height: '100dvh', width: '100%', boxSizing: 'border-box', background: '#121315', color: '#f4f4f5', overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '40px 24px', fontSize: 15, lineHeight: 1.8, wordBreak: 'keep-all', overflowWrap: 'break-word' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <a href="/" style={{ color: '#facc15', fontSize: 26, fontWeight: 800, textDecoration: 'none', letterSpacing: '-1px' }}>CineClue</a>
        <header style={{ marginTop: 48, marginBottom: 24 }}>
          <div style={{ color: '#a1a1aa', fontSize: 11, letterSpacing: '4px', marginBottom: 12 }}>ACCOUNT DELETION</div>
          <h1 style={{ fontSize: 30, lineHeight: 1.35, margin: '0 0 12px', letterSpacing: '-1px' }}>계정 삭제 안내</h1>
          <p style={{ color: '#a1a1aa', fontSize: 13, margin: 0 }}>최종 수정일: 2026-12-06</p>
        </header>
        <section style={{ color: "#a1a1aa", marginBottom: 28 }}>
        <p>
          CineClue는 별도 회원가입 없이 자동으로 계정을 생성합니다. 계정 및 관련 데이터는 앱에서 직접 삭제할 수 있습니다.
        </p>

        </section>
        <section style={sectionStyle}>
        <h2 style={headingStyle}>앱에서 계정 삭제하는 방법</h2>

        <ol style={{ paddingLeft: 24, margin: "12px 0 18px", listStyleType: "decimal" }}>
          <li>앱에서 설정을 엽니다.</li>
          <li>계정 삭제 및 초기화 항목에서 계정 삭제를 선택합니다.</li>
          <li>안내 내용을 확인하고 삭제 확정을 선택합니다.</li>
        </ol>
        <p style={{ margin: "12px 0" }}>앱을 이용할 수 없는 경우 <a style={{ color: "#facc15", overflowWrap: "anywhere" }} href="mailto:cinecluegame@gmail.com">cinecluegame@gmail.com</a>으로 문의해 주세요. 확인 가능한 사용자 ID가 있다면 함께 알려주세요. 비밀번호나 인증 토큰은 보내지 마세요.</p>

        </section>
        <section style={sectionStyle}>
        <h2 style={headingStyle}>삭제되는 데이터</h2>

        <ul style={{ paddingLeft: 24, margin: "12px 0 18px", listStyleType: "disc" }}>
          <li>사용자 계정 정보</li>
          <li>게임 진행 데이터</li>
          <li>캐릭터 정보</li>
          <li>랭킹 정보</li>
          <li>컬렉션 및 트로피 데이터</li>
          <li>계정에 연결된 플레이 통계 및 신고 기록</li>
        </ul>

        <p style={{ margin: "12px 0" }}>
          앱 내 삭제가 완료되면 운영 데이터베이스의 기존 계정과 관련 기록은 삭제되며 복구할 수 없습니다. 이후 새로운 계정이 자동 생성됩니다. 백업에 남은 정보는 백업 정리 절차에 따라 삭제됩니다. 이메일 요청은 본인 확인 후 처리하며, 기존 안내에 따라 확인 후 7일 이내 처리를 목표로 합니다.
        </p>

        </section>
        <footer style={{ borderTop: '1px solid #2b2c30', marginTop: 20, padding: '28px 0', textAlign: 'center', color: '#a1a1aa', fontSize: 13 }}>
          <nav aria-label="하단 메뉴" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '8px 12px' }}>
            <a href="/terms" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>서비스 이용약관</a>
            <span aria-hidden="true">·</span>
            <a href="/privacy" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>개인정보처리방침</a>
            <span aria-hidden="true">·</span>
            <a href="/delete-account" aria-current="page" style={{ color: '#F5C518', textDecoration: 'none', whiteSpace: 'nowrap' }}>계정 삭제 안내</a>
            <span aria-hidden="true">·</span>
            <a href="/support" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>고객지원</a>
            </nav>
          <p style={{ margin: '14px 0 0' }}>© 2026 CineClue. All rights reserved.</p>
        </footer>
      </div>
    </main>
  )
}
