import os

content = r'''import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Activity,
  Home, Info, Check, Search, PlusCircle, Dog, Cat, Camera, Image as ImageIcon,
  ExternalLink, LogOut, ArrowUpRight, Sparkles
} from 'lucide-react';
import { db, auth, storage, persistLog } from './firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  GoogleAuthProvider, OAuthProvider,
  signInWithPopup, linkWithPopup, signInWithCredential
} from 'firebase/auth';
import { toast } from 'react-hot-toast';
import {
  DOG_BREEDS,
  CAT_BREEDS,
  DOG_PERSONALITIES,
  CAT_PERSONALITIES,
  HEALTH_TAGS,
  ENVIRONMENTS,
  SNACK_FLAVORS,
  TRANSLATION_STYLES
} from './constants';

const PET_TYPES = [
  { id: '강아지', icon: <Dog size={24} />, label: '강아지' },
  { id: '고양이', icon: <Cat size={24} />, label: '고양이' }
];

const GENDERS = [
  { id: '남아', label: '남아 👦' },
  { id: '여아', label: '여아 👧' }
];

const Onboarding = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    type: '강아지',
    name: '',
    gender: '남아',
    birthYear: '',
    birthMonth: '',
    birthDay: '',
    breed: '',
    weight: '',
    personalities: [],
    healthTags: [],
    environment: '아파트',
    neutered: '예',
    favoriteSnack: '고구마',
    translationStyle: 'default',
    level: 1,
    xp: 0,
    unlockedTitles: ['반가운 첫만남'],
    profileImage: null
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [isInApp, setIsInApp] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const navigate = useNavigate();

  const [logs, setLogs] = useState([]);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const savedLogs = JSON.parse(localStorage.getItem('MoongNyangFit_logs') || '[]');
        setLogs(savedLogs);
      } catch (e) { }
    }, 1000);

    persistLog(`Onboarding Mounted. Host: ${window.location.hostname}`);
    
    const userAgent = navigator.userAgent.toLowerCase();
    const isInAppBrowser = /kakaotalk|instagram|fbav|fb_iab|messenger|line/i.test(userAgent);
    
    if (isInAppBrowser) {
      setIsInApp(true);
    }

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      if (user && !user.isAnonymous && step === 0) {
        setStep(1);
      }
    });
    return () => unsubscribe();
  }, [step]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => toast.success('링크가 복사되었습니다! 크롬이나 사파리에 붙여넣어 주세요.'))
      .catch(() => toast.error('링크 복사에 실패했습니다.'));
  };

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const toggleTag = (key, val) => {
    setFormData(prev => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(val) ? list.filter(v => v !== val) : [...list, val]
      };
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, profileImage: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSocialLogin = async (providerName) => {
    const user = auth.currentUser;
    let provider;
    if (providerName === 'google') {
      provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
    } else if (providerName === 'apple') {
      provider = new OAuthProvider('apple.com');
      provider.addScope('email');
      provider.addScope('name');
      provider.setCustomParameters({ locale: 'ko' });
    }

    try {
      setSocialLoading(true);
      persistLog(`Initiating ${providerName} login...`);

      let result;
      if (user?.isAnonymous) {
        try {
          result = await linkWithPopup(user, provider);
        } catch (linkError) {
          if (linkError.code === 'auth/credential-already-in-use' || linkError.code === 'auth/email-already-in-use') {
            const credential = GoogleAuthProvider.credentialFromError(linkError) || OAuthProvider.credentialFromError(linkError);
            if (credential) {
              result = await signInWithCredential(auth, credential);
            } else {
              result = await signInWithPopup(auth, provider);
            }
          } else {
            throw linkError;
          }
        }
      } else {
        result = await signInWithPopup(auth, provider);
      }

      if (result?.user) {
        persistLog(`Login SUCCESS: ${result.user.uid.substring(0, 5)}`);
      }
    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        persistLog('Popup closed by user.');
      } else {
        persistLog(`Login Error: ${error.code}`);
        toast.error(`로그인 실패: ${error.message || error.code}`);
      }
    } finally {
      if (isMounted.current) setSocialLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!auth.currentUser) {
      toast.error('로그인이 필요합니다.');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = formData.profileImage;
      if (imageFile) {
        const storageRef = ref(storage, `profiles/${auth.currentUser.uid}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);
      }

      const birthDate = `${formData.birthYear}-${formData.birthMonth?.padStart(2, '0')}-${formData.birthDay?.padStart(2, '0')}`;

      const saveItems = { ...formData };
      delete saveItems.birthYear;
      delete saveItems.birthMonth;
      delete saveItems.birthDay;

      await setDoc(doc(db, 'users', auth.currentUser.uid), {
        ...saveItems,
        birthDate,
        profileImage: imageUrl,
        coins: 1,
        onboardingComplete: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      toast.success('반가워요! 설정이 완료되었습니다.');
      setShowWelcomeModal(true);
    } catch (error) {
      console.error('Submit Error:', error);
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  function initialLoading() {
    return loading || socialLoading;
  }

  const steps = [
    {
      title: '시작하기 🎉\n간편하게 로그인해주세요',
      subtitle: '데이터를 안전하게 보관하고\n중단해도 이어서 이용할 수 있어요',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '32px' }}>
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <img src="/mascot_kkotnim.png" alt="Welcome" style={{ width: '180px', borderRadius: '32px' }} className="floating" />
          </div>
          <button
            disabled={socialLoading}
            onClick={() => handleSocialLogin('google')}
            className="premium-btn outline"
            style={{ height: '60px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', fontSize: '16px', fontWeight: 'bold' }}
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" width="20" />
            Google로 계속하기
          </button>
          <button
            disabled={socialLoading}
            onClick={() => handleSocialLogin('apple')}
            className="premium-btn text-white"
            style={{ height: '60px', borderRadius: '18px', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', fontSize: '16px', fontWeight: 'bold' }}
          >
            <img src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg" alt="Apple" width="20" style={{ filter: 'invert(1)' }} />
            Apple로 계속하기
          </button>
          <button
            disabled={socialLoading}
            onClick={handleNext}
            className="premium-btn"
            style={{ height: '56px', borderRadius: '18px', background: '#F8F9FA', color: '#666', fontSize: '14px', marginTop: '12px' }}
          >
            나중에 하기
          </button>
          {isInApp && (
            <div style={{ marginTop: '20px', padding: '15px', background: '#f0f0f0', borderRadius: '12px', textAlign: 'left' }}>
              <p style={{ fontSize: '13px', color: '#555', lineHeight: '1.5' }}>
                💡 <b>팁:</b> 인앱 브라우저에서는 소셜 로그인이 제한될 수 있습니다. <b>'외부 브라우저로 열기'</b>를 추천드려요!
              </p>
              <button 
                onClick={handleCopyLink}
                style={{ marginTop: '10px', fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold', background: 'none', border: 'none', padding: 0 }}
              >
                링크 복사하기
              </button>
            </div>
          )}
        </div>
      )
    },
    {
      title: '아이의 종류를\n선택해주세요',
      content: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '32px' }}>
          {PET_TYPES.map(type => (
            <div
              key={type.id}
              onClick={() => setFormData({ ...formData, type: type.id })}
              className={`premium-card ${formData.type === type.id ? 'selected' : ''}`}
              style={{ padding: '32px 20px', textAlign: 'center' }}
            >
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>{type.icon}</div>
              <div style={{ fontWeight: 'bold' }}>{type.label}</div>
            </div>
          ))}
        </div>
      )
    },
    {
      title: '아이의 이름은\n무엇인가요?',
      content: (
        <div style={{ marginTop: '32px' }}>
          <input
            type="text"
            className="modern-input"
            placeholder="이름을 입력해주세요"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            style={{ padding: '20px', fontSize: '18px', fontWeight: 'bold' }}
          />
        </div>
      )
    },
    {
      title: '아이의 성별과\n생일은 언제인가요?',
      content: (
        <div style={{ marginTop: '32px' }}>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            {GENDERS.map(g => (
              <button
                key={g.id}
                onClick={() => setFormData({ ...formData, gender: g.id })}
                className={`premium-btn ${formData.gender === g.id ? 'gradient-bg' : 'outline'}`}
                style={{ flex: 1, height: '56px', borderRadius: '16px' }}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              type="number"
              className="modern-input"
              placeholder="년 (2024)"
              value={formData.birthYear}
              onChange={(e) => setFormData({ ...formData, birthYear: e.target.value })}
              style={{ flex: 2, padding: '16px', fontSize: '16px' }}
            />
            <input
              type="number"
              className="modern-input"
              placeholder="월"
              value={formData.birthMonth}
              onChange={(e) => setFormData({ ...formData, birthMonth: e.target.value })}
              style={{ flex: 1, padding: '16px', fontSize: '16px' }}
            />
            <input
              type="number"
              className="modern-input"
              placeholder="일"
              value={formData.birthDay}
              onChange={(e) => setFormData({ ...formData, birthDay: e.target.value })}
              style={{ flex: 1, padding: '16px', fontSize: '16px' }}
            />
          </div>
        </div>
      )
    },
    {
      title: '프로필 사진을\n등록해볼까요?',
      subtitle: '건너뛰면 기본 이미지로 설정돼요',
      content: (
        <div style={{ marginTop: '32px', textAlign: 'center' }}>
          <div
            onClick={() => document.getElementById('profile-upload').click()}
            style={{
              width: '160px', height: '160px', borderRadius: '60px',
              background: '#F8F9FA', margin: '0 auto', display: 'flex',
              alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              overflow: 'hidden', position: 'relative', border: '2px dashed #DDD'
            }}
          >
            {formData.profileImage ? (
              <img src={formData.profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Camera size={40} color="#CCC" />
            )}
          </div>
          <input type="file" id="profile-upload" hidden accept="image/*" onChange={handleImageChange} />
        </div>
      )
    },
    {
      title: '아이의 품종과\n몸무게를 알려주세요',
      content: (
        <div style={{ marginTop: '32px' }}>
          <select
            className="modern-input"
            value={formData.breed}
            onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
            style={{ padding: '16px', marginBottom: '12px', appearance: 'none' }}
          >
            <option value="">품종 선택</option>
            {(formData.type === '고양이' ? CAT_BREEDS : DOG_BREEDS).map(b => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          <div style={{ position: 'relative' }}>
            <input
              type="number"
              className="modern-input"
              placeholder="몸무게"
              value={formData.weight}
              onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
              style={{ padding: '16px 40px 16px 16px' }}
            />
            <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: 'bold', color: '#666' }}>kg</span>
          </div>
        </div>
      )
    },
    {
      title: '아이의 평소 성격은\n어떤가요? (최대 5개)',
      content: (
        <div className="custom-scroll" style={{ marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '300px', overflowY: 'auto', padding: '4px' }}>
          {(formData.type === '고양이' ? CAT_PERSONALITIES : DOG_PERSONALITIES).map(tag => (
            <button
              key={tag}
              onClick={() => toggleTag('personalities', tag)}
              className={`chip-btn ${formData.personalities.includes(tag) ? 'active' : ''}`}
            >
              {tag}
            </button>
          ))}
        </div>
      )
    },
    {
      title: '평소 건강 상태나\n주의할 점이 있나요?',
      content: (
        <div className="custom-scroll" style={{ marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '300px', overflowY: 'auto', padding: '4px' }}>
          {HEALTH_TAGS.map(tag => (
            <button
              key={tag}
              onClick={() => toggleTag('healthTags', tag)}
              className={`chip-btn ${formData.healthTags.includes(tag) ? 'active' : ''}`}
            >
              {tag}
            </button>
          ))}
        </div>
      )
    },
    {
      title: '가장 좋아하는\n간식은 무엇인가요?',
      content: (
        <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {SNACK_FLAVORS.map(snack => (
            <div
              key={snack.id}
              onClick={() => setFormData({ ...formData, favoriteSnack: snack.id })}
              className={`snack-square ${formData.favoriteSnack === snack.id ? 'active' : ''}`}
              style={{ borderLeftColor: snack.color }}
            >
              {snack.label}
            </div>
          ))}
        </div>
      )
    },
    {
      title: `${formData.name}의 말투는\n어떤 느낌인가요?`,
      subtitle: '상황별 번역의 성공 확률이 올라가요',
      content: (
        <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {TRANSLATION_STYLES.map(style => (
            <div
              key={style.id}
              onClick={() => setFormData({ ...formData, translationStyle: style.id })}
              className={`style-card ${formData.translationStyle === style.id ? 'active' : ''}`}
            >
              <span style={{ fontSize: '24px' }}>{style.emoji}</span>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={{ fontWeight: 'bold' }}>{style.label}</div>
                <div style={{ fontSize: '12px', color: '#888' }}>{style.prompt}</div>
              </div>
            </div>
          ))}
        </div>
      )
    }
  ];

  const currentStep = steps[step];

  return (
    <div className="onboarding-container fade-in" style={{
      maxWidth: '480px', margin: '0 auto', minHeight: '100vh',
      background: 'white', padding: '40px 24px', display: 'flex', flexDirection: 'column'
    }}>
      <AnimatePresence>
        {showWelcomeModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
              zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              style={{
                background: 'white', borderRadius: '32px', width: '100%', maxWidth: '360px',
                padding: '40px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden'
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '8px', background: 'var(--primary)' }} />
              <div style={{
                width: '80px', height: '80px', background: 'var(--secondary)', borderRadius: '30px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px'
              }}>
                <Sparkles size={40} color="var(--primary)" className="floating" />
              </div>
              <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px' }}>환영해요, {formData.name || '아이'}!</h2>
              <p style={{ color: '#666', fontSize: '15px', lineHeight: '1.6', marginBottom: '32px' }}>
                가장 좋아하는 선물로<span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{formData.favoriteSnack}맛 우츄 1개</span>를 드렸어요!<br />
                지금 바로 {formData.name || '우리 아이'}의 마음을 읽어볼까요?
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button
                  onClick={() => navigate('/upload')}
                  className="premium-btn shadow-strong gradient-bg"
                  style={{ height: '60px', borderRadius: '18px', fontSize: '16px', fontWeight: 'bold' }}
                >
                  지금 분석해보기 🐾
                </button>
                <button
                  onClick={() => navigate('/home')}
                  className="premium-btn"
                  style={{ height: '56px', borderRadius: '18px', background: '#F8F9FA', color: '#666', fontSize: '15px' }}
                >
                  나중에 하기
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '40px' }}>
        {steps.map((_, i) => (
          <div key={i} style={{ flex: 1, height: '4px', borderRadius: '2px', background: step >= i ? 'var(--primary)' : '#F0F0F0', transition: 'all 0.4s' }} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} style={{ flex: 1 }}>
          <h2 style={{ fontSize: '28px', fontWeight: '900', wordBreak: 'keep-all', whiteSpace: 'pre-wrap' }}>{currentStep.title}</h2>
          {currentStep.subtitle && <p style={{ color: 'var(--text-secondary)', marginTop: '12px', fontSize: '15px', fontWeight: '600', whiteSpace: 'pre-wrap' }}>{currentStep.subtitle}</p>}
          {currentStep.content}
        </motion.div>
      </AnimatePresence>

      {step > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '40px', position: 'sticky', bottom: '24px', background: 'white', padding: '12px 0' }}>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="premium-btn outline" onClick={handleBack} style={{ width: '60px', height: '60px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronLeft /></button>
            {step < steps.length - 1 ? (
              <button className="premium-btn shadow-strong gradient-bg" onClick={handleNext} style={{ flex: 1, height: '60px', borderRadius: '18px' }}
                disabled={(step === 2 && !formData.name)}
              >
                다음
              </button>
            ) : (
              <button className="premium-btn shadow-strong gradient-bg" onClick={handleSubmit} style={{ flex: 1, height: '60px', borderRadius: '18px' }} disabled={loading}>
                {loading ? <Activity size={20} className="spinning" /> : "시작하기"}
              </button>
            )}
          </div>
          {(step === 4 || step === 7) && (
            <button onClick={handleNext} style={{ background: 'none', border: 'none', color: '#999', fontSize: '14px', fontWeight: 'bold', padding: '8px', cursor: 'pointer', textDecoration: 'underline' }}>
              건너뛰기
            </button>
          )}
        </div>
      )}

      {initialLoading() && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <Activity size={48} className="spinning" color="var(--primary)" />
            <p style={{ marginTop: '20px', fontWeight: 'bold', fontSize: '18px' }}>
              {socialLoading ? '로그인 페이지로 이동 중..' : '정보를 저장 중이에요...'}
            </p>
            {socialLoading && (
              <button
                onClick={() => setSocialLoading(false)}
                style={{ marginTop: '30px', padding: '12px 24px', background: '#F8F9FA', border: '1px solid #EEE', borderRadius: '12px', fontSize: '14px', color: '#666' }}
              >
                취소하고 돌아가기
              </button>
            )}
          </div>
        </div>
      )}

      <style>{`
        .premium-card { background: white; border-radius: 24px; border: 2px solid transparent; box-shadow: 0 10px 30px rgba(0,0,0,0.03); cursor: pointer; transition: all 0.3s; }
        .premium-card.selected { border-color: var(--primary); background: #FFF9FC; transform: translateY(-4px); }
        .modern-input { width: 100%; padding: 16px; border-radius: 16px; border: 1px solid #EEE; background: #F8F9FA; font-size: 16px; outline: none; transition: all 0.3s; }
        .modern-input:focus { border-color: var(--primary); background: white; box-shadow: 0 0 0 4px rgba(255,107,107,0.1); }
        .chip-btn { padding: 10px 18px; border-radius: 30px; border: 1px solid #EEE; background: white; font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
        .chip-btn.active { background: var(--primary); border-color: var(--primary); color: white; }
        .snack-square { padding: 20px; border-radius: 18px; background: white; border: 1px solid #EEE; border-left: 6px solid; font-weight: bold; cursor: pointer; transition: all 0.2s; }
        .snack-square.active { background: #FFF9FC; border-color: var(--primary); transform: scale(1.02); }
        .style-card { padding: 16px; border-radius: 20px; border: 1px solid #EEE; display: flex; gap: 16px; align-items: center; cursor: pointer; transition: all 0.2s; }
        .style-card.active { border-color: var(--primary); background: #FFF9FC; }
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #EEE; border-radius: 10px; }
        .floating { animation: float 3s ease-in-out infinite; }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        .spinning { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default Onboarding;
'''

with open(r'c:\Users\hello\.gemini\antigravity\scratch\PetTranslator\web\src\Onboarding.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
'''
