import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8F5F2] p-6 text-[#4A4238]">
      <header className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-white/50 rounded-full transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-2xl font-bold">개인정보 처리방침</h1>
      </header>

      <div className="space-y-6 bg-white/60 p-6 rounded-3xl backdrop-blur-sm shadow-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-bold mb-2">1. 개인정보의 수집 및 이용 목적</h2>
          <p>뭉냥핏(MoongNyangFit) 팀은 다음의 목적을 위해 개인정보를 처리합니다. 처리한 개인정보는 목적 이외의 용도로는 사용되지 않으며 이용 목적이 변경될 시에는 사전동의를 구할 예정입니다.</p>
          <ul className="list-disc ml-5 mt-2 space-y-1">
            <li>회원 가입 및 관리 (Firebase Auth)</li>
            <li>반려동물 정보 관리 및 건강 상태 분석</li>
            <li>간식(Ganjik) 결제 및 포인트 정산</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">2. 수집하는 개인정보 항목</h2>
          <p>서비스 제공을 위해 아래와 같은 최소한의 정보를 수집합니다.</p>
          <ul className="list-disc ml-5 mt-2 space-y-1">
            <li>로그인 정보 (소셜 로그인 ID, 이메일)</li>
            <li>반려동물 정보 (이름, 품종, 생년월일, 몸무게)</li>
            <li>서비스 이용 기록 및 로그 (분석 데이터)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">3. 개인정보의 보유 및 이용 기간</h2>
          <p>원칙적으로 개인정보 수집 및 이용목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다. 단, 회원 탈퇴 전까지는 Firebase 서버에 안전하게 보관됩니다.</p>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">4. 정보주체의 권리 및 행사 방법</h2>
          <p>이용자는 언제든지 자신의 개인정보를 조회하거나 수정할 수 있으며 수집 동의 철회(회원 탈퇴)를 요청할 수 있습니다.</p>
        </section>

        <section className="pt-4 border-t border-[#E8E1D9]">
          <p className="text-sm text-[#8C8273]">시행일자: 2026. 03. 23</p>
        </section>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
