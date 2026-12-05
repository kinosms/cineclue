const sectionStyle = { borderTop: '1px solid #2b2c30', padding: '24px 0', color: '#b8b8bf' }
const headingStyle = { fontSize: 19, fontWeight: 700, color: '#f4f4f5', margin: '0 0 12px' }

export default function PrivacyPage() {
  return (
    <main style={{ minHeight: '100dvh', height: '100dvh', width: '100%', boxSizing: 'border-box', background: '#121315', color: '#f4f4f5', overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '40px 24px', fontSize: 15, lineHeight: 1.8, wordBreak: 'keep-all', overflowWrap: 'break-word' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <a href="/" style={{ color: '#facc15', fontSize: 26, fontWeight: 800, textDecoration: 'none', letterSpacing: '-1px' }}>CineClue</a>
        <header style={{ marginTop: 48, marginBottom: 24 }}>
          <div style={{ color: '#a1a1aa', fontSize: 11, letterSpacing: '4px', marginBottom: 12 }}>PRIVACY POLICY</div>
          <h1 style={{ fontSize: 30, lineHeight: 1.35, margin: '0 0 12px', letterSpacing: '-1px' }}>개인정보처리방침</h1>
          <p style={{ color: '#a1a1aa', fontSize: 13, margin: 0 }}>최종 수정일: 2026-06-12</p>
        </header>
        <section style={{ color: "#a1a1aa", marginBottom: 28 }}>
        <p style={{ margin: "8px 0" }}>
          CineClue(이하 &quot;서비스&quot;)는 이용자의 개인정보를 중요하게
          생각하며, 관련 법령을 준수합니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. 수집하는 정보</h2>
        <p style={{ margin: "8px 0" }}>서비스는 다음 정보를 수집할 수 있습니다.</p>
        <ul style={{ paddingLeft: 22, margin: "10px 0 0", listStyleType: "disc" }}>
          <li>Google 로그인 계정 정보</li>
          <li>이메일 주소</li>
          <li>게임 진행 데이터</li>
          <li>캐릭터 정보 및 점수</li>
          <li>랭킹 정보</li>
          <li>광고 제공을 위한 기기 정보</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. 개인정보 이용 목적</h2>
        <ul style={{ paddingLeft: 22, margin: "10px 0 0", listStyleType: "disc" }}>
          <li>회원 식별 및 로그인 기능 제공</li>
          <li>게임 데이터 저장 및 복원</li>
          <li>랭킹 서비스 제공</li>
          <li>고객 문의 대응</li>
          <li>광고 제공 및 서비스 운영</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. 광고 서비스</h2>
        <p style={{ margin: "8px 0" }}>
          본 서비스는 Google AdMob을 이용하여 광고를 제공합니다.
          Google은 광고 제공 과정에서 광고 식별자 등 일부 정보를 수집할 수
          있습니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. 개인정보 보관</h2>
        <p style={{ margin: "8px 0" }}>
          개인정보는 서비스 제공 기간 동안 보관되며, 이용자가 계정 삭제를
          요청하는 경우 지체 없이 삭제합니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. 개인정보 제3자 제공</h2>
        <p style={{ margin: "8px 0" }}>
          서비스는 법령에 따른 경우를 제외하고 이용자의 개인정보를 외부에
          제공하지 않습니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. 개인정보 처리 위탁</h2>
        <ul style={{ paddingLeft: 22, margin: "10px 0 0", listStyleType: "disc" }}>
          <li>Google: 로그인 및 광고</li>
          <li>Supabase: 데이터 저장</li>
          <li>TMDB: 영화 정보 제공</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. 이용자 권리</h2>
        <p style={{ margin: "8px 0" }}>이용자는 언제든지 개인정보 삭제를 요청할 수 있습니다.</p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>8. 문의</h2>
        <p style={{ margin: "8px 0" }}>이메일: <a style={{ color: "#facc15", overflowWrap: "anywhere" }} href="mailto:cinecluegame@gmail.com">cinecluegame@gmail.com</a></p>

        </section>
        <footer style={{ borderTop: '1px solid #2b2c30', marginTop: 20, padding: '28px 0', textAlign: 'center', color: '#a1a1aa', fontSize: 13 }}>
          <a href="/support" style={{ color: 'inherit', textDecoration: 'none' }}>고객 지원</a>
          <span style={{ margin: '0 14px' }}>·</span>
          <a href="/" style={{ color: 'inherit', textDecoration: 'none' }}>씨네클루 홈</a>
          <p style={{ marginTop: 14 }}>© 2026 CineClue. All rights reserved.</p>
        </footer>
      </div>
    </main>
  )
}
