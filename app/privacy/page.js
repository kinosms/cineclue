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
          <p style={{ color: '#a1a1aa', fontSize: 13, margin: 0 }}>최종 수정일: 2026-12-12</p>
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
          <li>자동 익명 인증으로 생성되는 사용자 ID 및 인증 정보</li>
          <li>닉네임 및 고객 문의 시 자발적으로 제공한 연락처와 문의 내용</li>
          <li>게임 진행 데이터</li>
          <li>캐릭터 정보 및 점수</li>
          <li>랭킹, 컬렉션, 트로피, 플레이 통계 및 신고 기록</li>
          <li>광고 제공을 위한 기기 정보</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. 개인정보 이용 목적</h2>
        <ul style={{ paddingLeft: 22, margin: "10px 0 0", listStyleType: "disc" }}>
          <li>자동 계정 식별 및 인증</li>
          <li>게임 데이터 저장 및 복원</li>
          <li>랭킹 서비스 제공</li>
          <li>고객 문의 및 신고 대응, 서비스 안전 관리</li>
          <li>광고 제공 및 서비스 운영</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. 광고 서비스</h2>
        <p style={{ margin: "8px 0" }}>
          본 서비스는 모바일 앱에서 Google AdMob을 이용하여 정답 확인 및 캐릭터 부활을 위한 선택적 보상형 광고를 제공합니다. 웹에서는 Google AdSense 및 H5 Games Ads를 이용할 수 있으며, 보상형 광고는 광고 서비스 승인 및 활성화 이후 제공됩니다. 광고를 시청하지 않아도 게임을 이용하거나 새 게임을 시작할 수 있습니다.
          Google은 광고 제공 과정에서 기기 정보, IP 주소, 광고 식별자, 쿠키 및 광고 이용 정보 등을 수집할 수
          있습니다.
        </p>
        <p style={{ margin: "8px 0" }}>Google의 광고 관련 데이터 처리에 관한 자세한 내용은 <a href="https://policies.google.com/technologies/partner-sites?hl=ko" style={{ color: "#facc15" }}>Google 개인정보 처리 안내</a>에서 확인할 수 있습니다.</p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. 개인정보 보관</h2>
        <p style={{ margin: "8px 0" }}>
          계정 관련 정보는 계정 유지 기간 동안 보관합니다. 앱에서 계정을 삭제하면 운영 데이터베이스의 계정 및 연결된 게임 기록을 삭제합니다. 백업에 남은 정보는 백업 정리 절차에 따라 삭제하며, 법령에 따라 보존이 필요한 정보는 해당 기간 동안 보관할 수 있습니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. 개인정보 제3자 제공</h2>
        <p style={{ margin: "8px 0" }}>
          랭킹 및 공개 프로필에는 닉네임, 캐릭터, 점수, 트로피 및 플레이 통계 등이 다른 이용자에게 표시됩니다. 컬렉션은 공유 설정에 따라 공개될 수 있습니다. 외부 서비스의 처리 및 법령에 따른 제공을 제외하고 개인정보를 임의로 판매하거나 제공하지 않습니다.
        </p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. 외부 서비스 및 개인정보 처리</h2>
        <ul style={{ paddingLeft: 22, margin: "10px 0 0", listStyleType: "disc" }}>
          <li>Google AdMob: 모바일 앱 광고 제공 및 측정</li>
          <li>Google AdSense 및 H5 Games Ads: 웹 광고 제공 및 측정(보상형 광고는 활성화 이후)</li>
          <li>Supabase: 익명 인증 및 데이터 저장</li>
          <li>TMDB: 영화 정보 및 이미지 제공</li>
          <li>Vercel: 웹 서비스 호스팅</li>
        </ul>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. 이용자 권리</h2>
        <p style={{ margin: "8px 0" }}>이용자는 설정의 계정 삭제 및 초기화 메뉴에서 계정을 직접 삭제할 수 있으며, 개인정보 열람·정정·삭제 등 관련 권리 행사에 관하여 고객지원 이메일로 문의할 수 있습니다. 삭제한 계정과 게임 기록은 복구할 수 없으며 이후 새로운 계정이 생성됩니다.</p>

        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>8. 문의</h2>
        <p style={{ margin: "8px 0" }}>이메일: <a style={{ color: "#facc15", overflowWrap: "anywhere" }} href="mailto:cinecluegame@gmail.com">cinecluegame@gmail.com</a></p>

        </section>
        <footer style={{ borderTop: '1px solid #2b2c30', marginTop: 20, padding: '28px 0', textAlign: 'center', color: '#a1a1aa', fontSize: 13 }}>
          <nav aria-label="하단 메뉴" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '8px 12px' }}>
            <a href="/terms" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>서비스 이용약관</a>
            <span aria-hidden="true">·</span>
            <a href="/privacy" aria-current="page" style={{ color: '#F5C518', textDecoration: 'none', whiteSpace: 'nowrap' }}>개인정보처리방침</a>
            <span aria-hidden="true">·</span>
            <a href="/delete-account" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>계정 삭제 안내</a>
            <span aria-hidden="true">·</span>
            <a href="/support" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>고객지원</a>
          </nav>
          <p style={{ margin: '14px 0 0' }}>© 2026 CineClue. All rights reserved.</p>
        </footer>
      </div>
    </main>
  )
}
