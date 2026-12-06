const sectionStyle = { borderTop: '1px solid #2b2c30', padding: '24px 0', color: '#b8b8bf' }
const headingStyle = { fontSize: 19, fontWeight: 700, color: '#f4f4f5', margin: '0 0 12px' }

export default function TermsPage() {
  return (
    <main style={{ minHeight: '100dvh', height: '100dvh', width: '100%', boxSizing: 'border-box', background: '#121315', color: '#f4f4f5', overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '40px 24px', fontSize: 15, lineHeight: 1.8, wordBreak: 'keep-all', overflowWrap: 'break-word' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <a href="/" style={{ color: '#facc15', fontSize: 26, fontWeight: 800, textDecoration: 'none', letterSpacing: '-1px' }}>CineClue</a>
        <header style={{ marginTop: 48, marginBottom: 24 }}>
          <div style={{ color: '#a1a1aa', fontSize: 11, letterSpacing: '4px', marginBottom: 12 }}>TERMS OF SERVICE</div>
          <h1 style={{ fontSize: 30, lineHeight: 1.35, margin: '0 0 12px', letterSpacing: '-1px' }}>서비스 이용약관</h1>
          <p style={{ color: '#a1a1aa', fontSize: 13, margin: 0 }}>시행일: 2026-12-06</p>
        </header>
        <section style={{ color: "#a1a1aa", marginBottom: 28 }}>
          <p style={{ margin: "8px 0" }}>씨네클루 서비스 이용에 관한 기본 사항을 안내합니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. 목적 및 적용 범위</h2>
          <p style={{ margin: "8px 0" }}>본 약관은 CineClue(씨네클루, 이하 서비스)가 제공하는 영화 퀴즈 게임 및 관련 웹 서비스의 이용 조건과 이용자 및 운영자의 권리와 의무를 정합니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. 계정 및 서비스 이용</h2>
          <p style={{ margin: "8px 0" }}>서비스는 별도의 회원가입 없이 익명 계정을 자동 생성합니다. 이용자는 영화 퀴즈, 랭킹, 컬렉션 및 트로피 기능을 이용할 수 있습니다. 기기 변경 또는 앱 삭제 시 기존 익명 계정에 다시 접근하지 못할 수 있습니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. 닉네임 및 공개 정보</h2>
          <p style={{ margin: "8px 0" }}>이용자는 정치·종교적 갈등을 조장하거나 욕설, 혐오, 성적 표현, 타인 사칭 등 부적절한 닉네임을 사용해서는 안 됩니다. 닉네임과 게임 기록 일부는 랭킹 및 공개 프로필에 표시되며, 컬렉션은 공유 설정에 따라 공개될 수 있습니다. 이용자는 부적절한 닉네임을 신고할 수 있습니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. 금지 행위 및 이용 제한</h2>
          <p style={{ margin: "8px 0" }}>이용자는 게임 데이터 조작, 시스템 취약점 악용, 서비스 운영 방해, 허위·악의적 신고 및 타인의 권리를 침해하는 행위를 해서는 안 됩니다. 운영자는 위반 사실을 확인한 경우 위반의 정도에 따라 이용 제한 또는 계정 삭제 등 필요한 조치를 할 수 있습니다. 가능한 경우 조치 사유를 안내하며, 이용자는 고객지원을 통해 이의를 제기할 수 있습니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. 무료 서비스 및 광고</h2>
          <p style={{ margin: "8px 0" }}>서비스는 무료로 제공되며 현재 인앱 결제나 구독 상품은 없습니다. 정답 확인 및 부활을 위한 보상형 광고는 선택 사항입니다. 광고를 시청하지 않아도 게임을 이용하거나 새 게임을 시작할 수 있습니다. 광고 제공 여부는 네트워크 및 광고 서비스 상황에 따라 달라질 수 있습니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. 콘텐츠 및 지식재산권</h2>
          <p style={{ margin: "8px 0" }}>서비스의 자체 제작 디자인, 프로그램 및 캐릭터 일러스트에 관한 권리는 해당 권리자에게 있습니다. 영화 정보와 포스터는 TMDB를 통해 제공되며, 영화 및 관련 이미지의 권리는 각 권리자에게 있습니다. 배경음악과 효과음은 Pixabay에서 제공된 음원을 사용합니다. 외부 콘텐츠는 해당 권리 및 라이선스 조건의 적용을 받으며, 서비스 이용만으로 별도의 콘텐츠 재배포 권한이 부여되지는 않습니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. 계정 삭제 및 개인정보</h2>
          <p style={{ margin: "8px 0" }}>이용자는 앱 설정의 계정 삭제 및 초기화 메뉴에서 계정을 삭제할 수 있습니다. 삭제된 계정 및 게임 기록은 복구할 수 없습니다. 개인정보 처리와 삭제에 관한 세부 사항은 개인정보처리방침 및 계정 삭제 안내를 따릅니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>8. 서비스 변경 및 중단</h2>
          <p style={{ margin: "8px 0" }}>운영자는 유지보수, 기술적 장애, 외부 서비스 변경 또는 운영상 필요한 사유로 서비스의 일부를 변경하거나 중단할 수 있습니다. 중요한 변경 또는 예정된 중단은 가능한 경우 사전에 안내합니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>9. 책임 및 분쟁 해결</h2>
          <p style={{ margin: "8px 0" }}>영화 정보와 퀴즈 힌트에는 오류가 있을 수 있으며 이용자는 신고 기능을 통해 정정을 요청할 수 있습니다. 서비스 장애 또는 외부 서비스 문제에 대한 책임은 관련 법령에 따릅니다. 본 약관은 이용자의 법정 권리를 제한하지 않으며, 분쟁은 대한민국 관련 법령에 따라 해결합니다.</p>
        </section>
        <section style={sectionStyle}>
          <h2 style={headingStyle}>10. 약관 변경 및 문의</h2>
          <p style={{ margin: "8px 0" }}>약관 변경 시 변경 내용과 시행일을 서비스 또는 웹사이트에 안내하며, 이용자에게 불리한 변경은 관련 법령에 따라 고지합니다. 서비스 이용 및 신고 처리에 관한 문의는 아래 이메일로 접수할 수 있습니다.</p>
          <p style={{ margin: "8px 0" }}>이메일: <a style={{ color: "#facc15", overflowWrap: "anywhere" }} href="mailto:cinecluegame@gmail.com">cinecluegame@gmail.com</a></p>
        </section>
        <footer style={{ borderTop: '1px solid #2b2c30', marginTop: 20, padding: '28px 0', textAlign: 'center', color: '#a1a1aa', fontSize: 13 }}>
          <nav aria-label="하단 메뉴" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '8px 12px' }}>
            <a href="/terms" aria-current="page" style={{ color: '#F5C518', textDecoration: 'none', whiteSpace: 'nowrap' }}>서비스 이용약관</a>
            <span aria-hidden="true">·</span>
            <a href="/privacy" style={{ color: '#a1a1aa', textDecoration: 'none', whiteSpace: 'nowrap' }}>개인정보처리방침</a>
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
