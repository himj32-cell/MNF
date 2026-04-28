import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const TermsOfService = () => {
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
        <h1 className="text-2xl font-bold">이용약관</h1>
      </header>

      <div className="space-y-6 bg-white/60 p-6 rounded-3xl backdrop-blur-sm shadow-sm leading-relaxed">
        <section>
          <h2 className="text-lg font-bold mb-2">1. 목적</h2>
          <p>본 약관은 뭉냥핏(MoongNyangFit) 앱 서비스의 이용과 관련하여 회사와 회원 간의 권리, 의무 및 책임 사항을 규정함을 목적으로 합니다.</p>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">2. 서비스 정의</h2>
          <ul className="list-disc ml-5 mt-2 space-y-1">
            <li>반려동물 울음소리 및 영상 분석 서비스</li>
            <li>간식(Ganjik) 유료 결제 및 분석 리포트 열람 서비스</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">3. 유료 결제 및 환불</h2>
          <p>회원은 인앱 결제 또는 외부 결제(PortOne)를 통해 간식을 구매할 수 있습니다. 이미 사용한 간식에 대해서는 환불이 불가하며 사용하지 않은 간식의 환불은 각 스토어(Apple/Google)의 정책에 따릅니다.</p>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-2">4. 금지 사항</h2>
          <p>회원은 다음과 같은 행동을 해서는 안 됩니다.</p>
          <ul className="list-disc ml-5 mt-2 space-y-1">
            <li>타인의 계정 정보 도용</li>
            <li>시스템의 취약점을 이용한 간식 무단 충전</li>
            <li>부적절한 영상 또는 게시물 업로드</li>
          </ul>
        </section>

        <section className="pt-4 border-t border-[#E8E1D9]">
          <p className="text-sm text-[#8C8273]">최종 수정일: 2026. 03. 23</p>
        </section>
      </div>
    </div>
  );
};

export default TermsOfService;
