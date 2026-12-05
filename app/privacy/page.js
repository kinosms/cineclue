export default function PrivacyPage() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        background: '#fff',
        color: '#222',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        padding: '24px 18px',
        fontSize: 15,
        lineHeight: 1.7
      }}
    >
      <div
        style={{
          maxWidth: 720,
          margin: '0 auto'
        }}
      >
        <h1 style={{ fontSize: 28, marginBottom: 20 }}>
          개인정보처리방침
        </h1>

        <p>
          CineClue(이하 &quot;서비스&quot;)는 이용자의 개인정보를 중요하게
          생각하며, 관련 법령을 준수합니다.
        </p>

        <h2 style={{ fontSize: 20 }}>1. 수집하는 정보</h2>
        <p>서비스는 다음 정보를 수집할 수 있습니다.</p>
        <ul>
          <li>Google 로그인 계정 정보</li>
          <li>이메일 주소</li>
          <li>게임 진행 데이터</li>
          <li>캐릭터 정보 및 점수</li>
          <li>랭킹 정보</li>
          <li>광고 제공을 위한 기기 정보</li>
        </ul>

        <h2 style={{ fontSize: 20 }}>2. 개인정보 이용 목적</h2>
        <ul>
          <li>회원 식별 및 로그인 기능 제공</li>
          <li>게임 데이터 저장 및 복원</li>
          <li>랭킹 서비스 제공</li>
          <li>고객 문의 대응</li>
          <li>광고 제공 및 서비스 운영</li>
        </ul>

        <h2 style={{ fontSize: 20 }}>3. 광고 서비스</h2>
        <p>
          본 서비스는 Google AdMob을 이용하여 광고를 제공합니다.
          Google은 광고 제공 과정에서 광고 식별자 등 일부 정보를 수집할 수
          있습니다.
        </p>

        <h2 style={{ fontSize: 20 }}>4. 개인정보 보관</h2>
        <p>
          개인정보는 서비스 제공 기간 동안 보관되며, 이용자가 계정 삭제를
          요청하는 경우 지체 없이 삭제합니다.
        </p>

        <h2 style={{ fontSize: 20 }}>5. 개인정보 제3자 제공</h2>
        <p>
          서비스는 법령에 따른 경우를 제외하고 이용자의 개인정보를 외부에
          제공하지 않습니다.
        </p>

        <h2 style={{ fontSize: 20 }}>6. 개인정보 처리 위탁</h2>
        <ul>
          <li>Google: 로그인 및 광고</li>
          <li>Supabase: 데이터 저장</li>
          <li>TMDB: 영화 정보 제공</li>
        </ul>

        <h2 style={{ fontSize: 20 }}>7. 이용자 권리</h2>
        <p>이용자는 언제든지 개인정보 삭제를 요청할 수 있습니다.</p>

        <h2 style={{ fontSize: 20 }}>8. 문의</h2>
        <p>이메일: cinecluegame@gmail.com</p>

        <p style={{ marginTop: 32, color: '#777' }}>
          최종 수정일: 2026-06-12
        </p>
      </div>
    </main>
  )
}