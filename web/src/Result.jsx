import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, Share2, Download, Home, Activity, Sparkles, AlertCircle, Globe, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzePetContent } from './aiService';
import { db, auth, storage } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { toast } from 'react-hot-toast';

const Result = ({ petData }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [feedSaved, setFeedSaved] = useState(false);
  const [showFeedDialog, setShowFeedDialog] = useState(false);
  const [userComment, setUserComment] = useState("");
  const [shareLoading, setShareLoading] = useState(false);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  
  const rawFiles = location.state?.files;
  const files = useMemo(() => rawFiles || [], [rawFiles]);
  const [isVideo, setIsVideo] = useState(false);
  const analysisStarted = useRef(false);

  useEffect(() => {
    if (files.length > 0) {
      const file = files[0];
      const isVid = file.type.startsWith('video/');
      setIsVideo(isVid);
    }
  }, [files]);

  useEffect(() => {
    if (analysisStarted.current || result) return;
    if (files.length === 0) {
      setError("분석할 영상이나 사진이 없습니다.");
      setLoading(false);
      return;
    }

    const file = files[0];
    const isVid = file.type.startsWith('video/');

    const runAnalysis = async () => {
      try {
        let analysisFiles = files;
        
        if (isVid) {
          // 영상 파일만 전달 (Gemini는 영상 자체 분석 지원 및 오디오까지 처리 가능)
          // 프레임 추출 과정을 생략하여 분석 속도를 혁신적으로 단축합니다.
          analysisFiles = [file]; 
        }

        const petInfo = {
          name: petData?.name,
          breed: petData?.breed,
          gender: petData?.gender,
          traits: petData?.personalityTags
        };

        const response = await analyzePetContent(analysisFiles, petInfo, auth.currentUser.uid);
        
        if (response.error) throw new Error(response.error);
        setResult(response);
      } catch (err) {
        console.error("Analysis error:", err);
        if (err.message && err.message.includes("간식이 부족합니다")) {
          setError(err.message);
        } else {
          setError(`분석 오류: ${err.message || String(err)}`);
        }
      } finally {
        setLoading(false);
      }
    };

    analysisStarted.current = true;
    runAnalysis();
  }, [files, petData, result]);

  // 추억 저장소에 저장 (비공개 기록)
  const handleSaveToMemory = async () => {
    if (!result || !auth.currentUser || saved) return;
    
    setSaveLoading(true);
    try {
      const imageFile = files[0];
      const imageRef = ref(storage, `memories/${auth.currentUser.uid}_${Date.now()}`);
      const uploadResult = await uploadBytes(imageRef, imageFile);
      const imageUrl = await getDownloadURL(uploadResult.ref);

      await addDoc(collection(db, 'posts'), {
        userId: auth.currentUser.uid,
        imageUrl: imageUrl,
        translation: result.translation,
        action: result.action,
        emotion: result.emotion,
        bcs_score: result.bcs_score,
        bcs_report: result.bcs_report,
        isPublic: false, // 비공개
        type: isVideo ? 'video' : 'image',
        postType: 'analysis',
        createdAt: serverTimestamp()
      });

      setSaved(true);
      toast.success("나의 추억 저장소에 저장되었습니다! 📂");
    } catch (err) {
      console.error("Save error:", err);
      toast.error("저장에 실패했습니다.");
    } finally {
      setSaveLoading(false);
    }
  };

  // 피드에 공유 (공개)
  const handleShareToFeed = async () => {
    if (!result || !auth.currentUser || feedSaved) return;
    
    setShareLoading(true);
    try {
      const uploadedUrls = [];
      
      for (const file of files) {
        const storageRef = ref(storage, `feed/${auth.currentUser.uid}_${Date.now()}_${Math.random().toString(36).substring(7)}`);
        const uploadResult = await uploadBytes(storageRef, file);
        const url = await getDownloadURL(uploadResult.ref);
        uploadedUrls.push({
          url,
          type: file.type.startsWith('video/') ? 'video' : 'image'
        });
      }

      await addDoc(collection(db, 'posts'), {
        userId: auth.currentUser.uid,
        userProfileImage: petData?.profileImage || null,
        petName: petData?.name || '우리 아이',
        petType: petData?.type || '반려동물',
        petBreed: petData?.breed || '품종',
        personalityTags: petData?.personalityTags || [],
        imageUrls: uploadedUrls,
        imageUrl: uploadedUrls[0].url,
        type: uploadedUrls[0].type,
        translation: result.translation,
        action: result.action,
        emotion: result.emotion,
        bcs_score: result.bcs_score,
        bcs_report: result.bcs_report,
        userComment: userComment,
        isPublic: true,
        postType: 'analysis',
        createdAt: serverTimestamp()
      });

      setFeedSaved(true);
      setShowFeedDialog(false);
      toast.success("성공적으로 피드에 공유되었습니다! 💖");
    } catch (err) {
      console.error("Share error:", err);
      toast.error("공유에 실패했습니다.");
    } finally {
      setShareLoading(false);
    }
  };

  // 외부 공유 (Instagram, Kakao 등)
  const handleExternalShare = async () => {
    const shareData = {
      title: '뭉냥핏(MoongNyangFit) - 반려동물 속마음 분석',
      text: `우리 아이(${petData?.name || '아이'})가 "${result.translation}"라고 하네요! 🐾\n#뭉냥핏 #반려동물번역기 #AI분석`,
      url: window.location.origin
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        toast.success("링크가 클립보드에 복사되었습니다!");
      }
    } catch (err) {
      console.error("External share error:", err);
    }
  };

  const playVoice = () => {
    if (!result?.translation) return;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // 겹침 방지

      const utterance = new SpeechSynthesisUtterance(result.translation);
      
      const voices = window.speechSynthesis.getVoices();
      const krVoice = voices.find(v => v.lang.includes('ko') || v.lang.includes('KR'));
      if (krVoice) utterance.voice = krVoice;

      utterance.pitch = result.voice_pitch || 1.0;
      utterance.rate = result.voice_speed || 1.0;

      setIsPlayingVoice(true);

      utterance.onend = () => setIsPlayingVoice(false);
      utterance.onerror = () => setIsPlayingVoice(false);

      window.speechSynthesis.speak(utterance);
    } else {
      toast.error("이 브라우저에서는 음성 듣기를 지원하지 않습니다.");
    }
  };

  const LOADING_MESSAGES = [
    { title: "우리 아이의 표정을 읽고 있어요...", sub: "뭉냥핏 AI가 눈빛과 입모양을 분석 중입니다. ✨" },
    { title: "꼬리의 움직임을 분석 중이에요...", sub: "살랑살랑~ 꼬리 속에 담긴 비밀을 찾는 중! 🐕" },
    { title: "몸짓 속에 숨겨진 메시지 발견!", sub: "지금 이 순간, 아이가 하고 싶은 말은 무엇일까요? 🐾" },
    { title: "뭉냥핏 AI가 열일하고 있습니다!", sub: "정교한 영상 분석을 통해 정확한 마음을 읽어낼게요. 🚀" },
    { title: "거의 다 됐어요! 잠시만요.", sub: "분석 결과를 예쁘게 정리하고 있습니다! 🎁" }
  ];

  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps -- LOADING_MESSAGES is a constant defined in render scope

  if (loading) {
    return (
      <div className="fade-in" style={{ 
        height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
        padding: '0 40px', textAlign: 'center', background: 'linear-gradient(135deg, #F9F0FF 0%, #FFFAF5 100%)', position: 'relative', overflow: 'hidden'
      }}>
        {/* Background Ambient Lights */}
        <div style={{ position: 'absolute', top: '10%', right: '-10%', width: '300px', height: '300px', background: 'rgba(255, 180, 255, 0.15)', borderRadius: '50%', filter: 'blur(70px)', zIndex: 1 }} />
        <div style={{ position: 'absolute', bottom: '10%', left: '-10%', width: '250px', height: '250px', background: 'rgba(150, 200, 255, 0.15)', borderRadius: '50%', filter: 'blur(60px)', zIndex: 1 }} />

        <div style={{ marginBottom: '50px', position: 'relative', zIndex: 10 }}>
          {/* Mascot Animation */}
          <motion.div
            animate={{ 
              scale: [1, 1.05, 1],
              y: [0, -10, 0]
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            style={{ 
              width: '160px', height: '160px', borderRadius: '40px', 
              background: 'white', padding: '12px', boxShadow: '0 24px 48px rgba(0,0,0,0.08)'
            }}
          >
            <img src="/mascot_trendy.png" alt="Woochu" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '28px' }} />
          </motion.div>
          
          {/* Floating Sparkles */}
          <motion.div 
            style={{ position: 'absolute', top: -20, right: -20 }}
            animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5], rotate: [0, 90, 180] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Sparkles size={36} color="var(--primary)" />
          </motion.div>
        </div>

        <div style={{ minHeight: '130px', zIndex: 10, width: '100%' }}>
          <motion.div
            key={messageIndex}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.6 }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: '900', marginBottom: '16px', color: '#222', letterSpacing: '-0.5px' }}>
              {LOADING_MESSAGES[messageIndex].title}
            </h2>
            <p style={{ color: '#666', lineHeight: '1.7', fontWeight: '500', fontSize: '15px' }}>
              {LOADING_MESSAGES[messageIndex].sub.split('<br/>').map((line, i) => (
                <React.Fragment key={i}>{line}<br/></React.Fragment>
              ))}
            </p>
          </motion.div>
        </div>

        <div style={{ marginTop: '40px', width: '240px', height: '6px', background: 'rgba(0,0,0,0.05)', borderRadius: '3px', overflow: 'hidden', zIndex: 10 }}>
          <motion.div 
            className="loading-bar" 
            style={{ height: '100%', background: 'linear-gradient(90deg, #A881FF, #FF9B9B)' }} 
            animate={{ x: ["-100%", "200%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        </div>

        <p style={{ marginTop: '24px', fontSize: '12px', color: '#999', fontWeight: '600', zIndex: 10 }}>
          분석은 기기 환경에 따라 30초 내외 소요됩니다.
        </p>

        <style>{`
          .app-shell { background: transparent !important; }
        `}</style>
      </div>
    );
  }

  if (error) {
    const isCoinError = error.includes("간식이 부족합니다");
    return (
      <div className="fade-in" style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 40px', textAlign: 'center' }}>
        <AlertCircle size={64} color="#FF3B30" style={{ marginBottom: '24px' }} />
        <h2 style={{ fontSize: '22px', fontWeight: 'bold', marginBottom: '12px' }}>이런! 문제가 생겼어요.</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>{error}</p>
        <button 
          className="premium-btn outline" 
          onClick={() => isCoinError ? navigate('/profile') : navigate(-1)} 
          style={{ width: '200px' }}
        >
          {isCoinError ? '간식 충전하러 가기' : '다시 시도하기'}
        </button>
      </div>
    );
  }

  return (
    <div className="fade-in-up" style={{ padding: '40px 24px 100px', textAlign: 'center' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
          <ChevronLeft size={24} />
        </button>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>분석 결과</h2>
        <div style={{ width: '24px' }}></div>
      </header>

      <div className="card" style={{ padding: '32px', marginBottom: '32px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, height: '6px', 
          background: 'linear-gradient(90deg, var(--primary), var(--secondary))' 
        }} />
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <img src="/img_success.png" alt="Success" style={{ width: '140px', borderRadius: '32px' }} className="floating" />
        </div>
        
        <div style={{ 
          width: '100%', borderRadius: '24px', marginBottom: '24px', 
          background: '#000', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          maxHeight: '450px', position: 'relative'
        }}>
          <div style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', width: '100%', height: '100%' }} className="no-scrollbar">
            {files.map((file, idx) => {
              const url = URL.createObjectURL(file);
              const isVid = file.type.startsWith('video/');
              return (
                <div key={idx} style={{ flexShrink: 0, width: '100%', height: '100%', scrollSnapAlign: 'start', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', position: 'relative' }}>
                  {isVid ? (
                    <video src={url} controls autoPlay loop muted playsInline style={{ width: '100%', maxHeight: '450px', objectFit: 'contain' }} />
                  ) : (
                    <img src={url} alt={`analyzed-${idx}`} style={{ width: '100%', maxHeight: '450px', objectFit: 'contain' }} />
                  )}
                </div>
              );
            })}
          </div>
          {files.length > 1 && (
            <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(0,0,0,0.6)', color: 'white', padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', backdropFilter: 'blur(4px)', zIndex: 2 }}>
              1 / {files.length}
            </div>
          )}
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h3 style={{ 
            fontSize: '22px', fontWeight: '900', color: 'var(--text)', marginBottom: '16px', wordBreak: 'keep-all'
          }}>
            "{result.translation}"
          </h3>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px' }}>
            <div style={{ padding: '8px 16px', background: 'var(--secondary)', borderRadius: '12px' }}>
              <span style={{ fontWeight: 'bold', color: 'var(--text)' }}>{result.emotion}</span>
            </div>
            
            <button 
              onClick={playVoice}
              style={{ 
                padding: '8px 16px', background: isPlayingVoice ? 'var(--primary)' : 'rgba(0,0,0,0.05)', 
                color: isPlayingVoice ? 'white' : 'var(--text)', borderRadius: '12px', border: 'none', 
                display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 'bold', cursor: 'pointer',
                transition: 'all 0.3s'
              }}
            >
              <Volume2 size={16} className={isPlayingVoice ? "spinning" : ""} />
              {isPlayingVoice ? "재생 중..." : "목소리 듣기"}
            </button>
          </div>

          <p style={{ 
            color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '15px', fontWeight: '600'
          }}>
            {result.action}
          </p>

        </motion.div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
        <button 
          className={`premium-btn ${feedSaved ? 'success' : 'outline'}`} 
          onClick={() => setShowFeedDialog(true)}
          disabled={feedSaved}
          style={{ height: '56px', borderRadius: '16px' }}
        >
          {feedSaved ? "공유 완료!" : <><Share2 size={18} style={{ marginRight: '8px' }} /> 피드에 올리기</>}
        </button>
        <button 
          className={`premium-btn ${saved ? 'success' : 'outline'}`} 
          onClick={handleSaveToMemory}
          disabled={saveLoading || saved}
          style={{ height: '56px', borderRadius: '16px' }}
        >
          {saveLoading ? <Activity size={18} className="spinning" /> : 
           saved ? "저장 완료!" : 
           <><Download size={18} style={{ marginRight: '8px' }} /> 추억 저장</>}
        </button>
      </div>

      <button 
        className="premium-btn outline" 
        onClick={handleExternalShare}
        style={{ width: '100%', height: '56px', borderRadius: '16px', marginBottom: '24px', border: '1px solid #F5E6D3', color: 'var(--text)' }}
      >
        <Globe size={18} style={{ marginRight: '8px' }} /> 외부로 공유하기
      </button>

      {/* Feed Dialog */}
      {showFeedDialog && (
        <div style={{ 
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, 
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '360px', padding: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px' }}>피드에 소중한 일기 쓰기</h3>
            <textarea 
              placeholder="우리 아이와의 소중한 순간에 대해 남겨보세요... (선택)"
              value={userComment}
              onChange={(e) => setUserComment(e.target.value)}
              style={{ 
                width: '100%', height: '120px', padding: '12px', borderRadius: '12px',
                border: '1px solid #EEE', marginBottom: '20px', resize: 'none', fontSize: '14px'
              }}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="premium-btn outline" onClick={() => setShowFeedDialog(false)} style={{ flex: 1, height: '48px' }}>취소</button>
              <button 
                className="premium-btn gradient-bg" 
                onClick={handleShareToFeed} 
                disabled={shareLoading}
                style={{ flex: 2, height: '48px' }}
              >
                {shareLoading ? <Activity size={18} className="spinning" /> : "공유하기"}
              </button>
            </div>
          </div>
        </div>
      )}

      <button 
        className="premium-btn shadow-strong gradient-bg" 
        onClick={() => navigate('/home')}
        style={{ width: '100%', height: '60px', borderRadius: '18px', fontWeight: 'bold' }}
      >
        <Home size={18} style={{ marginRight: '8px' }} /> 홈으로 돌아가기
      </button>

      <style>{`
        .premium-btn.success {
          background: #4CD964;
          color: white;
          border: none;
        }
      `}</style>
    </div>
  );
};

export default Result;
