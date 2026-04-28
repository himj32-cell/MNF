
# fix_onboarding.py - Fix all broken Korean in Onboarding.jsx

fixes = {
    45: "    gender: '남아',",
    406: "              placeholder=\"월\"",
    415: "              placeholder=\"일\"",
    422: "          <label style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>중성화 여부</label>",
    424: "            {['예', '아니요'].map(opt => (",
    439: "      title: `${formData.name}의\\n품종은 무엇인가요?`,",
    446: "            placeholder=\"품종 직접 입력\"",
    466: "      title: `${formData.name}의\\n세부 정보`,",
    467: "      subtitle: `미리 입력해두면 번역 정확도가 15% 올라가요 (선택 사항)`,",
    475: "            placeholder=\"예: 5.2\"",
    480: "          <label style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>성격 (중복 선택)</label>",
    482: "            {(formData.type === '고양이' ? CAT_PERSONALITIES : DOG_PERSONALITIES).map(p => (",
    493: "          <label style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>건강 태그</label>",
    506: "          <label style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>거주 환경</label>",
    523: "      title: `${formData.name}가 가장\\n좋아하는 간식은 뭔가요?`,",
    524: "      subtitle: `아이에게 꼭 맞는 상황별 번역의 성공 확률이 올라가요 (선택 사항)`,",
    531: "            placeholder=\"가장 좋아하는 간식 직접 입력\"",
    551: "      title: `${formData.name}의 말투는\\n어떤 느낌인가요?`,",
    552: "      subtitle: `선택한 말투에 맞춰 분석 결과와 번역을 제공합니다`,",
    597: "              <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px', wordBreak: 'keep-all' }}>잠깐! 로그인을 위해 <span style={{ color: 'var(--primary)' }}>사파리 또는 크롬</span>이 필요해요</h2>",
    598: "              <p style={{ fontSize: '15px', color: '#666', lineHeight: '1.6', marginBottom: '32px', wordBreak: 'keep-all' }}>카카오톡이나 인스타그램 브라우저에서는 소셜 로그인이 작동하지 않을 수 있습니다.</p>",
    603: "                  <p style={{ fontSize: '14px', margin: 0, color: '#333', fontWeight: '600' }}>화면 하단 <b>[···]</b> 또는 <b>[공유 버튼]</b> 클릭</p>",
    607: "                  <p style={{ fontSize: '14px', margin: 0, color: '#333', fontWeight: '600' }}><b>[다른 브라우저로 열기]</b> 클릭</p>",
    612: "                <button onClick={handleRetryExternal} className=\"premium-btn shadow-strong gradient-bg\" style={{ height: '60px', borderRadius: '20px', fontSize: '16px' }}>자동으로 브라우저 열기</button>",
    613: "                <button onClick={handleCopyLink} className=\"premium-btn\" style={{ height: '56px', borderRadius: '16px', background: 'var(--shadow-color)', color: 'var(--primary)', border: '1px solid var(--shadow-strong-color)' }}>링크 복사해서 직접 열기</button>",
    614: "                <button onClick={() => setIsInApp(false)} style={{ background: 'none', border: 'none', color: '#BBB', fontSize: '13px', marginTop: '10px' }}>무시하고 계속하기</button>",
    624: "                 <p style={{ fontSize: '12px', fontWeight: '900', marginBottom: '4px' }}>여기 눌러서 사파리로!</p>",
    637: "            <div key={i} style={{ marginBottom: '2px', wordBreak: 'break-all' }}>▶ {log}</div>",
    665: "              <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px' }}>환영해요, {formData.name || '아이'}!</h2>",
    667: "                가장 좋아하는 선물로<span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{formData.favoriteSnack}맛 우츄 1개</span>를 드렸어요!<br />",
    668: "                지금 바로 {formData.name || '우리 아이'}의 마음을 읽어볼까요?",
    677: "                  지금 분석해보기 🐾",
}

with open('src/Onboarding.jsx', 'r', encoding='utf-8', errors='replace') as f:
    lines = f.readlines()

for lineno, new_content in fixes.items():
    idx = lineno - 1
    if idx < len(lines):
        ending = '\r\n' if lines[idx].endswith('\r\n') else '\n'
        lines[idx] = new_content + ending

with open('src/Onboarding.jsx', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print(f'Fixed {len(fixes)} lines in Onboarding.jsx')
