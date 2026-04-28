import { motion } from 'framer-motion';
import {
  Sparkles, Heart, Activity, Camera, MapPin, Scale,
  ArrowRight, Instagram, MessageCircle, Flame, ShieldCheck,
  Utensils, TrendingUp, Users
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PALETTE = {
  cream: '#FDFBF7',
  brown: '#443730',
  brownMid: '#5A4A42',
  brownLight: '#8C8273',
  gold: '#D4B895',
  goldLight: '#F5EEE6',
  teal: '#4ECDC4',
  tealLight: '#E8F9F8',
  coral: '#FF6B6B',
  coralLight: '#FFF0F0',
  yellow: '#FFD93D',
  yellowLight: '#FFFBE6',
  pink: '#FFA6C9',
  pinkLight: '#FFF0F5',
};

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ background: PALETTE.cream, minHeight: '100vh', fontFamily: "'Pretendard', 'Apple SD Gothic Neo', sans-serif" }}>

      {/* ── NAV ── */}
      <nav style={{
        position: 'fixed', top: 0, width: '100%', zIndex: 1000,
        padding: '18px 40px', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(253, 251, 247, 0.85)', backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(212,184,149,0.15)',
        boxSizing: 'border-box',
      }}>
        <div style={{ fontSize: '22px', fontWeight: '900', color: PALETTE.brown }}>
          뭉냥핏 <span style={{ fontSize: '13px', fontWeight: '500', opacity: 0.5 }}>MoongNyangFit</span>
        </div>
        <button
          onClick={() => navigate('/onboarding')}
          style={{
            background: PALETTE.brown, color: 'white', border: 'none',
            padding: '10px 26px', borderRadius: '30px', fontWeight: 'bold',
            cursor: 'pointer', fontSize: '14px', boxShadow: `0 4px 16px rgba(68,55,48,0.25)`
          }}
        >
          무료로 시작하기
        </button>
      </nav>

      {/* ── HERO ── */}
      <section style={{
        paddingTop: '160px', paddingBottom: '100px',
        textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '160px 24px 100px',
      }}>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: PALETTE.pinkLight, padding: '8px 20px',
            borderRadius: '20px', fontSize: '14px', fontWeight: 'bold',
            color: '#D86B93', marginBottom: '28px'
          }}>
            <Heart size={16} fill="#D86B93" color="#D86B93" /> 매일매일 더 사랑하게 되는 마법
          </div>

          <h1 style={{
            fontSize: 'clamp(32px, 7vw, 60px)', fontWeight: '900',
            color: PALETTE.brown, lineHeight: 1.25, marginBottom: '24px',
            wordBreak: 'keep-all', letterSpacing: '-0.5px'
          }}>
            "우리 아이가 지금<br/>
            어떤 생각을 하고 있을까요?"
          </h1>

          <p style={{
            fontSize: '18px', color: PALETTE.brownLight,
            maxWidth: '540px', margin: '0 auto 48px', lineHeight: 1.7, wordBreak: 'keep-all'
          }}>
            가만히 바라볼 때, 꼬리를 살랑일 때, 밥을 먹을 때.<br />
            말 못하는 우리 아이의 속마음을 뭉냥핏이 따뜻하게 텍스트로 읽어드려요.
          </p>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/onboarding')}
              style={{
                background: PALETTE.brown, color: 'white', border: 'none',
                padding: '20px 48px', borderRadius: '40px', fontSize: '18px',
                fontWeight: '900', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '12px',
                boxShadow: `0 12px 30px rgba(68,55,48,0.25)`,
                transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)'
              }}
              onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(68,55,48,0.35)'; }}
              onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 12px 30px rgba(68,55,48,0.25)'; }}
            >
              내 강아지/고양이 마음 알아보기 <Sparkles size={20} />
            </button>
          </div>
        </motion.div>

        {/* Hero Mockups Container */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '40px', marginTop: '80px', flexWrap: 'wrap', perspective: '1000px' }}>
          <motion.div
            initial={{ opacity: 0, y: 50, rotateY: 15 }}
            animate={{ opacity: 1, y: 0, rotateY: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            style={{ width: '100%', maxWidth: '320px' }}
          >
            <MockupPhone>
               <TranslationMockup />
            </MockupPhone>
          </motion.div>
        </div>
      </section>

      {/* ── EMOTIONAL QUOTE ── */}
      <section style={{ padding: '100px 20px', background: 'white' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '48px', flexWrap: 'wrap' }}>
          
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true, margin: "-100px" }}
            style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center' }}
          >
            <MockupPhone>
              <FeedMockup />
            </MockupPhone>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            viewport={{ once: true, margin: "-100px" }}
            style={{ flex: '1 1 400px', textAlign: 'left', padding: '20px 0' }}
          >
            <Heart size={40} color={PALETTE.pink} style={{ marginBottom: '24px', opacity: 0.8 }} />
            <h3 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: '500', color: PALETTE.brownMid, lineHeight: '1.6', wordBreak: 'keep-all', letterSpacing: '-0.5px' }}>
              "말은 통하지 않아도, 눈빛만으로도 알 수 있다고 믿었어요.<br/>
              하지만 가끔은 정말 무슨 생각을 하는지 너무 궁금하지 않나요?"
            </h3>
            <p style={{ marginTop: '24px', color: PALETTE.brownLight, fontSize: '16px', lineHeight: '1.7' }}>
              뭉냥핏은 그 따뜻한 호기심에서 출발했습니다.<br/>
              매일 마주치는 작은 몸짓에도 의미가 담겨있을 테니까요.
            </p>
          </motion.div>

        </div>
      </section>

      {/* ── FEATURES ── */}
      <section style={{ padding: '120px 24px', background: PALETTE.cream }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            style={{ textAlign: 'center', marginBottom: '80px' }}
          >
            <h2 style={{ fontSize: 'clamp(28px, 5vw, 40px)', fontWeight: '900', color: PALETTE.brown, marginBottom: '16px', wordBreak: 'keep-all' }}>
              우리가 함께하는 일상을<br/>더 완벽하게 기록하는 방법
            </h2>
            <p style={{ color: PALETTE.brownLight, fontSize: '17px' }}>
              소중한 순간들을 놓치지 않고 차곡차곡 모아드릴게요.
            </p>
          </motion.div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '24px' }}>

            {/* Feature 1: 행동 번역 */}
            <FeatureCard
              delay={0}
              bg={PALETTE.pinkLight}
              iconBg={PALETTE.pink}
              icon={<Sparkles size={28} color="white" />}
              badge="우리 아이 속마음"
              title="찰칵! AI 행동 번역"
              subtitle="사진 한 장으로 엿보는 진심"
              desc="표정, 귀의 작은 쫑긋거림, 꼬리의 각도까지 AI가 세심하게 분석해요. 지금 어떤 감정인지 귀여운 문장으로 한국어로 번역해서 보여드릴게요!"
              tags={['감정 분석', '귀여운 번역 결과', '사진 & 영상 모두']}
            />

            {/* Feature 2: 밥 칼로리 분석 */}
            <FeatureCard
              delay={0.1}
              bg={PALETTE.goldLight}
              iconBg={PALETTE.gold}
              icon={<Utensils size={28} color="white" />}
              badge="스마트 영양 관리"
              title="이거 먹어도 될까?"
              subtitle="사료부터 간식까지 찰칵"
              desc="밥그릇 사진을 찍어보세요! 칼로리와 영양 성분을 분석하고, 우리 아이 체중에 맞춰 하루 섭취량 대비 적절한 양인지 친절하게 알려드려요."
              tags={['칼로리 체크', '독성 경고', '체중 기반 맞춤 조언']}
            />

            {/* Feature 3: 건강/체중 */}
            <FeatureCard
              delay={0.2}
              bg="#F0F4FF"
              iconBg="#6366F1"
              icon={<Scale size={28} color="white" />}
              badge="꾸준한 건강 일기"
              title="예쁜 체중 캘린더"
              subtitle="쑥쑥 크는 과정을 한눈에"
              desc="오래오래 건강하게 함께하기 위해 체중을 기록해 보세요. 과거 동물병원에서 쟀던 기록도 날짜를 지정해서 입력하면 예쁜 변화 그래프를 그려줍니다."
              tags={['날짜 선택', '변화 그래프', '비만도 체크']}
            />

            {/* Feature 4: GPS 산책 */}
            <FeatureCard
              delay={0.3}
              bg={PALETTE.tealLight}
              iconBg={PALETTE.teal}
              icon={<MapPin size={28} color="white" />}
              badge="댕댕이 전용"
              title="폴짝폴짝 산책 지도"
              subtitle="우리가 걸었던 예쁜 발자취"
              desc="함께 걷는 길을 실시간 지도 위에 그려드려요. 오늘 며칠을 걸었는지, 칼로리는 얼마나 소모했는지 예쁘게 기록하고 산책 완료 도장도 쾅 받아가세요!"
              tags={['동선 기록', '소모 칼로리', '산책 완료 배지']}
            />

            {/* Feature 5: 사냥 타이머 */}
            <FeatureCard
              delay={0.4}
              bg={PALETTE.yellowLight}
              iconBg={PALETTE.yellow}
              icon={<Activity size={28} color="white" />}
              badge="냥냥이 전용"
              title="우당탕탕 사냥 놀이"
              subtitle="실내에서도 신나게 뛰어놀기"
              desc="낚싯대를 흔드는 시간! 사냥 놀이 타이머를 켜고 아이의 본능을 깨워주세요. 놀이 시간에 맞춰 오늘 소모한 에너지를 자동으로 계산해 줍니다."
              tags={['놀이 타이머', '활동량 체크', '스트레스 해소']}
            />

            {/* Feature 6: 피드 */}
            <FeatureCard
              delay={0.5}
              bg="#F4F0FF"
              iconBg="#8B5CF6"
              icon={<Users size={28} color="white" />}
              badge="몽글몽글 커뮤니티"
              title="펫 소셜 피드"
              subtitle="귀여운 건 다 같이 봐야죠"
              desc="재미있게 나온 번역 결과나 오늘 산책 나온 예쁜 사진을 피드에 공유해 보세요! 다른 댕냥이 친구들과 하트를 주고받으며 랜선 집사 소통을 즐겨요."
              tags={['인증샷 공유', '다중 사진 첨부', '랜선 집사 모임']}
            />

          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section style={{ padding: '120px 24px', background: 'white' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '60px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 500px' }}>
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <h2 style={{ fontSize: 'clamp(26px, 4vw, 36px)', fontWeight: '900', color: PALETTE.brown, marginBottom: '60px', textAlign: 'left', wordBreak: 'keep-all' }}>
              어렵지 않아요,<br/>세 단계면 우리 아이 마음 확인 끝!
            </h2>
          </motion.div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {[
              { step: '01', emoji: '📸', title: '사랑스러운 순간 포착하기', desc: '아이의 표정이나 행동이 잘 보이게 사진이나 짧은 영상을 찍어주세요.' },
              { step: '02', emoji: '⏳', title: 'AI가 조심조심 분석 중', desc: '제일 정교한 AI 모델이 아이의 미세한 움직임을 세심하게 읽어냅니다. 아이의 진심을 예쁜 글로 담아내기 위해 잠시만 기다려주세요!' },
              { step: '03', emoji: '💌', title: '번역된 마음 편지 도착!', desc: '분석이 끝나면 아이의 마음이 담긴 귀여운 문장 결과가 나타납니다. 인스타나 피드에 바로 자랑해보세요.' },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                viewport={{ once: true }}
                style={{
                  display: 'flex', gap: '24px', alignItems: 'center',
                  padding: '32px', textAlign: 'left',
                  background: PALETTE.cream, borderRadius: '24px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
                }}
              >
                <div style={{ fontSize: '48px', flexShrink: 0 }}>{step.emoji}</div>
                <div>
                  <h3 style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown, marginBottom: '8px' }}>
                    <span style={{ color: PALETTE.gold, marginRight: '8px' }}>{step.step}</span>
                    {step.title}
                  </h3>
                  <p style={{ color: PALETTE.brownLight, fontSize: '15px', lineHeight: '1.6', margin: 0, wordBreak: 'keep-all' }}>{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
          
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center' }}
          >
            <MockupPhone>
              <HealthMockup />
            </MockupPhone>
          </motion.div>
        </div>
      </section>

      {/* ── GAMIFICATION ── */}
      <section style={{ padding: '80px 24px', background: PALETTE.cream }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '60px', flexWrap: 'wrap-reverse' }}>
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center' }}
          >
            <MockupPhone>
              <WalkMockup />
            </MockupPhone>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            style={{
              flex: '1 1 500px',
              background: `white`,
              border: `2px solid ${PALETTE.goldLight}`,
              borderRadius: '40px', padding: '50px 40px', textAlign: 'left',
              boxShadow: '0 20px 40px rgba(212,184,149,0.1)'
            }}
          >
            <div style={{ padding: '12px 20px', background: PALETTE.pinkLight, borderRadius: '20px', display: 'inline-flex', marginBottom: '20px', fontWeight: 'bold', color: PALETTE.pink, fontSize: '14px' }}>
              소소한 재미
            </div>
            <h2 style={{ fontSize: '28px', fontWeight: '900', color: PALETTE.brown, marginBottom: '16px', wordBreak: 'keep-all' }}>
              매일매일 앱을 여는 소소한 재미, 코인 & XP
            </h2>
            <p style={{ color: PALETTE.brownLight, fontSize: '16px', lineHeight: '1.7', marginBottom: '32px', wordBreak: 'keep-all' }}>
              번역을 하려면 귀여운 간식 코인이 1개 필요해요.<br />
              매일 출석하면 코인은 계속 채워지니 걱정 마세요!<br />
              산책을 하고 기록을 남기면 경험치(XP)가 쌓여 레벨업하는 재미도 있답니다.
            </p>

            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
               <div style={{ background: PALETTE.cream, padding: '16px 24px', borderRadius: '20px', minWidth: '140px' }}>
                 <div style={{ fontSize: '32px', marginBottom: '8px' }}>🍪</div>
                 <div style={{ fontWeight: 'bold', color: PALETTE.brownMid }}>일일 간식 코인</div>
               </div>
               <div style={{ background: PALETTE.cream, padding: '16px 24px', borderRadius: '20px', minWidth: '140px' }}>
                 <div style={{ fontSize: '32px', marginBottom: '8px' }}>⭐</div>
                 <div style={{ fontWeight: 'bold', color: PALETTE.brownMid }}>경험치 레벨업</div>
               </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: '100px 24px 140px', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div style={{ fontSize: '50px', marginBottom: '24px' }}>🐶🐱</div>
          <h2 style={{
            fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: '900',
            color: PALETTE.brown, marginBottom: '24px', wordBreak: 'keep-all', lineHeight: '1.3'
          }}>
            오늘, 우리 아이의 목소리를<br/>들어보는 건 어때요?
          </h2>
          <button
            onClick={() => navigate('/onboarding')}
            style={{
              background: PALETTE.brown, color: 'white', border: 'none',
              padding: '20px 56px', borderRadius: '40px', fontSize: '18px',
              fontWeight: '900', cursor: 'pointer',
              boxShadow: '0 16px 40px rgba(68,55,48,0.25)',
              transition: 'transform 0.2s, box-shadow 0.2s'
            }}
            onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.03)'; }}
            onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            지금 무료로 시작하기 💌
          </button>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={{ padding: '60px 40px', borderTop: `1px solid ${PALETTE.goldLight}`, background: 'white', color: PALETTE.brownLight }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '48px', marginBottom: '48px' }}>
            <div style={{ flex: 2, minWidth: '260px' }}>
              <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown, marginBottom: '16px' }}>
                뭉냥핏 <span style={{ fontWeight: 'normal', fontSize: '14px', opacity: 0.7 }}>MoongNyangFit</span>
              </div>
              <p style={{ fontSize: '14px', lineHeight: '1.8', maxWidth: '320px' }}>
                가족이니까, 진심으로 소통하고 싶어서.<br />
                반려동물과 더 깊이 교감하는 일상을 만듭니다.
              </p>
              <div style={{ display: 'flex', gap: '16px', marginTop: '24px' }}>
                <Instagram size={20} style={{ cursor: 'pointer', opacity: 0.6 }} />
                <MessageCircle size={20} style={{ cursor: 'pointer', opacity: 0.6 }} />
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '160px' }}>
              <h4 style={{ fontWeight: 'bold', color: PALETTE.brown, marginBottom: '16px', fontSize: '14px' }}>안내</h4>
              <ul style={{ listStyle: 'none', padding: 0, fontSize: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <li onClick={() => navigate('/privacy')} style={{ cursor: 'pointer' }}>개인정보 처리방침</li>
                <li onClick={() => navigate('/terms')} style={{ cursor: 'pointer' }}>이용약관</li>
              </ul>
            </div>

            <div style={{ flex: 1, minWidth: '160px' }}>
              <h4 style={{ fontWeight: 'bold', color: PALETTE.brown, marginBottom: '16px', fontSize: '14px' }}>문의하기</h4>
              <p style={{ fontSize: '14px', lineHeight: '1.8' }}>
                support@moongnyangfit.com<br />
              </p>
            </div>
          </div>

          <div style={{ borderTop: `1px solid ${PALETTE.goldLight}`, paddingTop: '32px', fontSize: '12px', opacity: 0.6, lineHeight: '1.7' }}>
            <p>
              (주)뭉냥핏컴퍼니 | 대표이사: 홍길동 | 사업자등록번호: 000-00-00000<br />
              © 2026 MoongNyangFit. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
}

/* ─── Sub-Components ─── */

const FeatureCard = ({ delay, bg, iconBg, icon, badge, title, subtitle, desc, tags }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    viewport={{ once: true }}
    whileHover={{ y: -6, boxShadow: '0 20px 40px rgba(0,0,0,0.08)' }}
    style={{
      background: 'white', borderRadius: '32px', padding: '36px 28px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.03)', border: '1px solid #F8F8F8',
      transition: 'all 0.3s ease',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
      <div style={{
        width: '54px', height: '54px', borderRadius: '20px',
        background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, boxShadow: `0 8px 20px ${iconBg}40`
      }}>
        {icon}
      </div>
      <div>
        <div style={{
          display: 'inline-block', fontSize: '11px', fontWeight: '900',
          background: bg, color: '#555', padding: '4px 10px',
          borderRadius: '8px', marginBottom: '6px', letterSpacing: '0.2px'
        }}>
          {badge}
        </div>
        <div style={{ fontSize: '20px', fontWeight: '900', color: '#332C28' }}>{title}</div>
      </div>
    </div>

    <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#999', marginBottom: '12px' }}>
      {subtitle}
    </div>

    <p style={{ fontSize: '15px', color: '#666', lineHeight: '1.65', marginBottom: '24px', wordBreak: 'keep-all' }}>
      {desc}
    </p>

    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
      {tags.map((tag, i) => (
        <span key={i} style={{
          fontSize: '12px', fontWeight: 'bold', background: bg,
          color: '#555', padding: '6px 12px', borderRadius: '12px'
        }}>
          💕 {tag}
        </span>
      ))}
    </div>
  </motion.div>
);

const MockupPhone = ({ children }) => (
  <div style={{
    width: '100%', maxWidth: '320px', margin: '0 auto',
    aspectRatio: '9/19.5', background: '#FDFBF7',
    borderRadius: '40px', border: '8px solid #332C28',
    boxShadow: '0 24px 48px rgba(0,0,0,0.15)',
    overflow: 'hidden', position: 'relative',
    display: 'flex', flexDirection: 'column'
  }}>
    {/* Notch */}
    <div style={{
      position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
      width: '120px', height: '24px', background: '#332C28',
      borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px', zIndex: 10
    }} />
    <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '20px' }}>
      {children}
    </div>
  </div>
);

const FeedMockup = () => (
  <div style={{ padding: '40px 16px 16px', height: '100%' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
      <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown }}>소셜 피드</div>
      <Users size={20} color={PALETTE.brownLight} />
    </div>
    
    <div style={{ background: 'white', borderRadius: '20px', padding: '16px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
         <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: PALETTE.pink, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '20px' }}>🐶</span>
         </div>
         <div>
            <div style={{ fontWeight: 'bold', fontSize: '15px', color: PALETTE.brown }}>초코댕댕</div>
            <div style={{ fontSize: '12px', color: PALETTE.brownLight }}>방금 전</div>
         </div>
      </div>
      
      <div style={{ 
        width: '100%', height: '220px', background: PALETTE.goldLight, 
        borderRadius: '16px', marginBottom: '14px', position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'
      }}>
        <img src="/cute_dog_hero.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => e.target.style.display='none'} />
        <div style={{ position: 'absolute', bottom: '12px', left: '12px', background: 'rgba(255,255,255,0.9)', padding: '6px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', color: PALETTE.brown, display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Sparkles size={14} color={PALETTE.pink} /> 간식 주세요!
        </div>
      </div>
      
      <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
        <Heart size={20} color={PALETTE.coral} fill={PALETTE.coralLight} />
        <MessageCircle size={20} color={PALETTE.brownLight} />
      </div>
      
      <div style={{ fontSize: '14px', lineHeight: '1.6', color: PALETTE.brownMid }}>
        <p style={{ margin: '0 0 4px' }}><strong>초코댕댕</strong> 오늘 산책하고 들어왔더니 배고픈가봐요! 꼬리 살랑거리는거 보세요 🥰</p>
        <span style={{ color: PALETTE.teal }}>#산책완료 #속마음번역</span>
      </div>
    </div>
  </div>
);

const HealthMockup = () => (
  <div style={{ padding: '40px 16px 16px', height: '100%', background: '#F8F9FA' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
      <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown }}>건강 수첩</div>
      <Scale size={20} color={PALETTE.brownLight} />
    </div>
    
    <div style={{ background: 'white', borderRadius: '24px', padding: '24px', boxShadow: '0 8px 24px rgba(0,0,0,0.03)', marginBottom: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <div style={{ fontSize: '14px', color: PALETTE.brownLight, fontWeight: 'bold' }}>치즈 체중 변화</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '24px' }}>
        <div style={{ fontSize: '32px', fontWeight: '900', color: PALETTE.brown }}>4.5<span style={{ fontSize: '18px' }}>kg</span></div>
        <div style={{ fontSize: '14px', color: PALETTE.teal, fontWeight: 'bold', background: PALETTE.tealLight, padding: '4px 8px', borderRadius: '8px' }}>
          정상 체중
        </div>
      </div>
      
      <div style={{ width: '100%', height: '140px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', borderBottom: `2px solid ${PALETTE.goldLight}`, paddingBottom: '8px' }}>
        {[40, 50, 45, 60, 70, 65].map((height, i) => (
          <div key={i} style={{ width: '100%', height: `${height}%`, background: i === 5 ? PALETTE.teal : PALETTE.goldLight, borderRadius: '8px 8px 0 0', position: 'relative' }}>
             {i === 5 && <div style={{ position: 'absolute', top: '-24px', left: '50%', transform: 'translateX(-50%)', fontSize: '12px', fontWeight: 'bold', color: PALETTE.teal}}>오늘</div>}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: PALETTE.brownLight }}>
        <span>1월</span><span>2월</span><span>3월</span><span>4월</span><span>5월</span><span>6월</span>
      </div>
    </div>
    
    <div style={{ background: PALETTE.yellowLight, borderRadius: '20px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
       <div style={{ width: '48px', height: '48px', background: 'white', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
         <Utensils size={24} color={PALETTE.yellow} />
       </div>
       <div>
         <div style={{ fontSize: '14px', fontWeight: '900', color: PALETTE.brown }}>오늘의 사료 분석</div>
         <div style={{ fontSize: '13px', color: PALETTE.brownMid, marginTop: '4px' }}>적정 급여량 이내입니다 (120kcal)</div>
       </div>
    </div>
  </div>
);

const TranslationMockup = () => (
  <div style={{ padding: '0', height: '100%', background: '#FDFBF7', display: 'flex', flexDirection: 'column' }}>
    <div style={{ position: 'relative', height: '60%' }}>
      <img src="/cute_dog_hero.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.6), transparent)' }} />
      
      {/* Scanning effect */}
      <motion.div 
        animate={{ y: [0, 250, 0] }} 
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: PALETTE.teal, boxShadow: `0 0 12px ${PALETTE.teal}` }}
      />

      <div style={{ position: 'absolute', bottom: '20px', left: '20px', right: '20px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'rgba(255,255,255,0.9)', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', color: PALETTE.teal, marginBottom: '12px' }}>
          <Sparkles size={14} color={PALETTE.teal} /> 행동 분석 완료
        </div>
        <div style={{ fontSize: '22px', fontWeight: '900', color: 'white', lineHeight: '1.4', wordBreak: 'keep-all' }}>
          "누나 최고! 산책 제일 좋아!"
        </div>
      </div>
    </div>
    
    <div style={{ padding: '24px' }}>
      <div style={{ fontSize: '14px', fontWeight: 'bold', color: PALETTE.brownMid, marginBottom: '12px' }}>발견된 시그널</div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px', background: PALETTE.tealLight, color: PALETTE.teal, padding: '6px 12px', borderRadius: '12px', fontWeight: 'bold' }}>꼬리 살랑살랑</span>
        <span style={{ fontSize: '12px', background: PALETTE.pinkLight, color: PALETTE.pink, padding: '6px 12px', borderRadius: '12px', fontWeight: 'bold' }}>입꼬리 상승</span>
        <span style={{ fontSize: '12px', background: PALETTE.yellowLight, color: '#D97706', padding: '6px 12px', borderRadius: '12px', fontWeight: 'bold' }}>편안한 귀</span>
      </div>
    </div>
  </div>
);

const WalkMockup = () => (
  <div style={{ padding: '40px 16px 16px', height: '100%', background: '#F0F9FF' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
      <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown }}>산책 기록</div>
      <MapPin size={20} color={PALETTE.brownLight} />
    </div>

    {/* Map Placeholder */}
    <div style={{ height: '200px', background: '#E0F2FE', borderRadius: '24px', position: 'relative', overflow: 'hidden', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
       {/* Fake Map Route */}
       <svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="none" style={{ position: 'absolute' }}>
          <path d="M 20 180 Q 60 140 80 100 T 160 40" fill="none" stroke={PALETTE.teal} strokeWidth="6" strokeLinecap="round" strokeDasharray="10 10" />
       </svg>
       <div style={{ position: 'absolute', top: '30px', right: '30px', width: '16px', height: '16px', background: PALETTE.coral, borderRadius: '50%', border: '3px solid white', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }} />
       <div style={{ position: 'absolute', bottom: '20px', left: '20px', width: '16px', height: '16px', background: PALETTE.teal, borderRadius: '50%', border: '3px solid white', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }} />
       
       <div style={{ background: 'white', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold', fontSize: '13px', color: PALETTE.brown, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', zIndex: 1 }}>
         오늘의 코스
       </div>
    </div>

    {/* Stats */}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
       <div style={{ background: 'white', padding: '16px', borderRadius: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
         <div style={{ fontSize: '12px', color: PALETTE.brownLight, marginBottom: '4px' }}>산책 시간</div>
         <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown }}>45<span style={{ fontSize: '14px', fontWeight: 'normal' }}>분</span></div>
       </div>
       <div style={{ background: 'white', padding: '16px', borderRadius: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
         <div style={{ fontSize: '12px', color: PALETTE.brownLight, marginBottom: '4px' }}>이동 거리</div>
         <div style={{ fontSize: '20px', fontWeight: '900', color: PALETTE.brown }}>2.8<span style={{ fontSize: '14px', fontWeight: 'normal' }}>km</span></div>
       </div>
       <div style={{ gridColumn: '1 / -1', background: 'white', padding: '16px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: PALETTE.coralLight, padding: '10px', borderRadius: '12px' }}>
              <Flame size={20} color={PALETTE.coral} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: PALETTE.brownLight }}>소모 칼로리</div>
              <div style={{ fontSize: '16px', fontWeight: '900', color: PALETTE.brown }}>185 kcal</div>
            </div>
         </div>
       </div>
    </div>
  </div>
);
