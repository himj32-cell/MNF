code = r"""import React, { useState, useEffect, useCallback } from 'react';
import { db, auth } from './firebase';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { doc, getDoc, collection, query, where, getDocs, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { GoogleAuthProvider, OAuthProvider, linkWithRedirect, signOut } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, Edit3, Heart, Activity, Home, Info, ChevronRight, LogOut, Grid, Lock, Play, X, Globe, Sparkles, Cookie, Gem, PlusCircle } from 'lucide-react';
import { PRICE_PACKAGES } from './constants/priceConfig';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { DOG_PERSONALITIES, CAT_PERSONALITIES, HEALTH_TAGS, ENVIRONMENTS, DOG_BREEDS, CAT_BREEDS, PET_TITLES, TRANSLATION_STYLES, BREED_WEIGHTS } from './constants';

const Profile = ({ userId: propUserId }) => {
  const [userData, setUserData] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState({});
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [isReportUnlocked, setIsReportUnlocked] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const navigate = useNavigate();
  const functions = getFunctions();

  const targetUserId = propUserId || auth.currentUser?.uid;
  const isOwnProfile = !propUserId || propUserId === auth.currentUser?.uid;

  const fetchData = useCallback(async () => {
    if (!targetUserId) return;
    try {
      setLoading(true);
      const docSnap = await getDoc(doc(db, 'users', targetUserId));
      if (docSnap.exists()) {
        const data = docSnap.data();
        setUserData(data);
        setEditData(data);
        setIsReportUnlocked(!!data.isHealthReportUnlocked);
        if (isOwnProfile) {
          const { increment, updateDoc } = await import('firebase/firestore');
          const userRef = doc(db, 'users', targetUserId);
          await updateDoc(userRef, { 'stats.viewCount': increment(1) });
        }
      }
      const q = isOwnProfile
        ? query(collection(db, 'posts'), where('userId', '==', targetUserId))
        : query(collection(db, 'posts'), where('userId', '==', targetUserId), where('isPublic', '==', true));
      const querySnapshot = await getDocs(q);
      const posts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      posts.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setUserPosts(posts);
    } catch (error) {
      console.error('데이터 불러오기 오류:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleUpdateProfile = async () => {
    try {
      setLoading(true);
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const updatedData = { ...editData };
      delete updatedData.id;
      const { updateDoc } = await import('firebase/firestore');
      await updateDoc(userRef, updatedData);
      setUserData(updatedData);
      setShowEditModal(false);
      alert('우리 아이의 정보가 성공적으로 업데이트되었어요! 🐾');
    } catch (error) {
      console.error('수정 오류:', error);
      alert('수정 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const togglePersonalityTag = (tag) => {
    const currentTags = Array.isArray(editData.personalities) ? editData.personalities : [];
    if (currentTags.includes(tag)) {
      setEditData({ ...editData, personalities: currentTags.filter(t => t !== tag) });
    } else {
      setEditData({ ...editData, personalities: [...currentTags, tag] });
    }
  };

  const handleUnlockReport = async () => {
    if (userData?.coins < 1) {
      toast.error('우츄가 부족해요! 충전이 필요합니다 🐾');
      setShowPurchaseModal(true);
      return;
    }
    if (!window.confirm('1 우츄를 사용하여 종합 건강 리포트를 보시겠습니까?')) return;
    setReportLoading(true);
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      await updateDoc(userRef, { coins: (userData.coins || 0) - 1, isHealthReportUnlocked: true });
      setUserData(prev => ({ ...prev, coins: (prev.coins || 0) - 1, isHealthReportUnlocked: true }));
      setIsReportUnlocked(true);
      toast.success('건강 리포트가 성공적으로 생성되었습니다! 🐾');
    } catch (err) {
      console.error('Unlock report error:', err);
      toast.error('리포트 생성 중 오류가 발생했습니다.');
    } finally {
      setReportLoading(false);
    }
  };

  const bcsPosts = userPosts.filter(p => p.bcs_score);

  const toggleHealthTag = (tag) => {
    const currentTags = Array.isArray(editData.healthTags) ? editData.healthTags : [];
    if (currentTags.includes(tag)) {
      setEditData({ ...editData, healthTags: currentTags.filter(t => t !== tag) });
    } else {
      setEditData({ ...editData, healthTags: [...currentTags, tag] });
    }
  };

  const handleLogout = async () => {
    if (window.confirm('로그아웃 하시겠습니까?')) {
      try {
        await signOut(auth);
        toast.success('로그아웃 되었습니다');
      } catch (error) {
        toast.error('로그아웃 중 오류가 발생했습니다.');
      }
    }
  };

  const handleSocialLink = async (providerName) => {
    const provider = providerName === 'google' ? new GoogleAuthProvider() : new OAuthProvider('apple.com');
    if (providerName === 'apple') {
      provider.addScope('email');
      provider.addScope('name');
      provider.setCustomParameters({ locale: 'ko' });
    }
    setLoading(true);
    try {
      await linkWithRedirect(auth.currentUser, provider);
    } catch (error) {
      toast.error(`연동 중 오류가 발생했습니다: ${error.message || error.code}`);
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (userData?.xp !== undefined && userData?.level !== undefined) {
      const calculatedLevel = Math.floor(userData.xp / 100) + 1;
      if (calculatedLevel > userData.level) {
        updateDoc(doc(db, 'users', targetUserId), { level: calculatedLevel }).catch(console.error);
      }
    }
  }, [userData, targetUserId]);

  useEffect(() => {
    if (window.IMP) window.IMP.init('imp31023457');
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Activity className="spinning" color="var(--primary)" />
      </div>
    );
  }

  const pet = userData || {};
  const isNative = Capacitor.isNativePlatform();
  const stats = pet.stats || { translationCount: 0, followerCount: 0, followingCount: 0, likesReceived: 0 };
  const requiredFields = ['name', 'type', 'breed', 'gender', 'birthDate', 'neutered'];
  const optionalFields = ['weight', 'environment', 'personalities', 'favoriteSnacks', 'healthTags', 'allergies', 'vaccines', 'pastIllnesses'];
  const allFields = [...requiredFields, ...optionalFields];
  const completionRate = Math.round((allFields.filter(f => {
    const val = pet[f];
    return Array.isArray(val) ? val.length > 0 : (val !== undefined && val !== null && val !== '');
  }).length / allFields.length) * 100);

  return (
    <div style={{ background: 'var(--background)', minHeight: '100vh', position: 'relative' }}>
      <div className="fade-in-up" style={{ padding: '0 24px 100px' }}>
        <header className="header" style={{ marginLeft: '-24px', marginRight: '-24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent' }}>
          <h1 style={{ fontSize: '20px', fontWeight: '900' }}>{isOwnProfile ? '마이페이지' : `${pet.name}의 프로필`}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {isOwnProfile && (
              <>
                <div onClick={() => setShowPurchaseModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'white', padding: '6px 12px', borderRadius: '20px', boxShadow: '0 4px 12px var(--shadow-strong-color)', border: '1px solid var(--shadow-color)', cursor: 'pointer', transition: 'all 0.2s' }}>
                  <img src="/img_woochu.png" alt="Woo-Chu" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text)' }}>{userData?.coins ?? 0}</span>
                  <PlusCircle size={14} color="var(--primary)" opacity={0.6} />
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <Edit3 size={20} color="var(--text-secondary)" cursor="pointer" onClick={() => { setEditData(userData); setShowEditModal(true); }} />
                  <LogOut size={20} color="var(--text-secondary)" cursor="pointer" onClick={handleLogout} />
                </div>
              </>
            )}
          </div>
        </header>

        <div className="card" style={{ marginTop: '24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '60px', background: 'linear-gradient(to bottom, var(--secondary), transparent)', opacity: 0.3 }} />
          <div className="icon-circle" style={{ width: '100px', height: '100px', margin: '20px auto 16px', background: 'white', border: '4px solid var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <img src={pet.profileImage || '/mascot_kkotnim.png'} alt="pet" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.src = '/mascot_kkotnim.png'} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: '900' }}>{pet.name || '우리 아이 이름'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '4px' }}>{pet.type} · {pet.breed} · {pet.gender}</p>
          {pet.birthDate && (
            <p style={{ color: 'var(--text)', fontSize: '12px', fontWeight: 'bold', marginBottom: '12px' }}>
              🎂 {pet.birthDate.split('-')[0]}년 {pet.birthDate.split('-')[1]}월 {pet.birthDate.split('-')[2]}일생
            </p>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px', marginBottom: '20px', padding: '0 20px' }}>
            {pet.personalities?.map((tag, i) => (
              <span key={i} style={{ fontSize: '11px', background: 'var(--shadow-color)', color: 'var(--text)', padding: '4px 10px', borderRadius: '20px', fontWeight: '900', letterSpacing: '-0.3px' }}>#{tag}</span>
            )) || <span style={{ color: '#DDD', fontSize: '12px' }}>아직 성향이 등록되지 않았어요.</span>}
          </div>
          <div style={{ padding: '0 24px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '8px' }}>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text)', display: 'block', marginBottom: '2px' }}>
                  마음 온도 {pet.level || 1}단계 ({[...PET_TITLES].reverse().find(t => (pet.level || 1) >= t.minLevel)?.title || '소중한 친구'})
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Sparkles size={14} color="#FFD93D" fill="#FFD93D" />
                  <span style={{ fontSize: '14px', fontWeight: '900' }}>마음 온도가 올라가기까지 {Math.max(0, (pet.level || 1) * 100 - (pet.xp || 0))} XP</span>
                </div>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#AAA' }}>{pet.xp || 0} / {(pet.level || 1) * 100}</span>
            </div>
            <div style={{ height: '8px', background: '#F0F0F0', borderRadius: '4px', overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, ((pet.xp || 0) / ((pet.level || 1) * 100)) * 100)}%` }} style={{ height: '100%', background: 'linear-gradient(90deg, var(--primary), #8E7C72)', borderRadius: '4px' }} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', borderTop: '1px solid #F0F0F0', paddingTop: '16px' }}>
            <StatItem label="번역" value={stats.translationCount || 0} />
            <StatItem label="좋아요" value={stats.likesCount || 0} />
            <StatItem label="조회수" value={stats.viewCount || 0} />
          </div>
        </div>

        {auth.currentUser?.isAnonymous && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ marginTop: '20px', padding: '24px 20px', borderRadius: '24px', background: 'linear-gradient(135deg, #F5F0EA 0%, #FAF7F2 100%)', border: '1px solid var(--shadow-color)', textAlign: 'center', boxShadow: '0 8px 25px var(--shadow-color)' }}>
            <div style={{ background: 'white', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <Sparkles size={20} color="var(--primary)" />
            </div>
            <h4 style={{ margin: '0 0 6px', fontSize: '15px', fontWeight: '900' }}>현재 게스트로 이용 중이에요!</h4>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#666', lineHeight: '1.4', wordBreak: 'keep-all' }}>
              기록을 안전하게 보관하고 싶다면<br/>소셜 계정에 연동해 주세요 🐾
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button onClick={() => handleSocialLink('google')} className="chip-btn" style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="16" alt="google" />
                Google 연동
              </button>
              <button onClick={() => handleSocialLink('apple')} className="chip-btn" style={{ padding: '10px 14px', fontSize: '13px', background: '#000', color: '#FFF', border: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="14" height="14" viewBox="0 0 256 315" fill="white"><path d="M213.803 167.03c.442 47.58 41.74 63.413 42.147 63.615-.35 1.116-6.599 22.563-21.757 44.716-13.104 19.153-26.705 38.235-48.13 38.63-21.05.388-27.82-12.483-51.888-12.483-24.067 0-31.55 12.106-51.48 12.87-21.816.793-37.52-21.164-50.725-40.165-27.022-38.93-47.645-109.917-20.015-157.765C25.432 94.62 50.84 76.535 78.43 76.143c21.04-.388 40.913 14.13 53.793 14.13 12.873 0 37.123-17.513 62.64-14.933 10.686.442 40.67 4.312 59.905 32.483-1.576.967-35.816 20.89-35.452 64.12l-.003.093zM161.735 53.303c11.054-13.434 18.524-32.14 16.48-50.81-16.035.642-35.414 10.684-46.903 24.116-10.312 11.96-19.345 31.026-16.906 49.337 17.92 1.388 36.27-9.213 47.33-22.643z"/></svg>
                Apple 연동
              </button>
            </div>
          </motion.div>
        )}

        {isOwnProfile && (
          <div style={{ marginTop: '24px', background: 'white', padding: '20px', borderRadius: '24px', boxShadow: '0 8px 25px rgba(0,0,0,0.03)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#444', margin: '0 0 4px' }}>
                  프로필 완성도 <span style={{ color: 'var(--primary)' }}>{completionRate}%</span>
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>프로필을 완성하고 번역 정확도를 높여보세요!</p>
              </div>
              {completionRate < 100 && (
                <button onClick={() => { setEditData(userData); setShowEditModal(true); }} style={{ background: '#F5F5F5', color: 'var(--text)', border: 'none', padding: '6px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>입력하기</button>
              )}
            </div>
            <div style={{ height: '8px', background: '#F0F0F0', borderRadius: '4px', overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${completionRate}%` }} style={{ height: '100%', background: 'linear-gradient(90deg, #4CAF50, #8BC34A)', borderRadius: '4px' }} />
            </div>
          </div>
        )}

        {isOwnProfile && (
          <div style={{ marginTop: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Lock size={14} color="var(--primary)" />
              <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#444', margin: 0 }}>나만 보는 비밀 수첩</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
              <div style={{ gridColumn: 'span 2' }}><WeightStatusCard pet={pet} /></div>
              <div style={{ gridColumn: 'span 2' }}><BCSStatusCard posts={bcsPosts} isUnlocked={isReportUnlocked} onUnlock={handleUnlockReport} loading={reportLoading} /></div>
              <InfoCard icon={<Activity size={12} />} label="컨디션" value={pet.healthTags?.join(', ') || '양호해요'} />
              <InfoCard icon={<Home size={12} />} label="거주환경" value={pet.environment || '실내'} />
              <InfoCard icon={<Info size={12} />} label="중성화" value={pet.neutered || '미료'} />
            </div>
            <div style={{ marginTop: '16px', background: 'white', padding: '16px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '4px' }}>알레르기 정보</div>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px' }}>{pet.allergies || '없음'}</div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '4px' }}>접종 이력</div>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text)', marginBottom: '12px' }}>{pet.vaccines || '기록 없음'}</div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '4px' }}>과거 병력 및 수술 이력</div>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text)' }}>{pet.pastIllnesses || '기록 없음'}</div>
            </div>
          </div>
        )}

        <div style={{ marginTop: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Gem size={16} color="var(--primary)" />
            <h3 style={{ fontSize: '16px', fontWeight: '900', margin: 0 }}>🏅 칭호 도감</h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 'bold', marginLeft: 'auto' }}>{pet.unlockedTitles?.length || 0} / {PET_TITLES.length}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', background: 'white', padding: '20px', borderRadius: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
            {PET_TITLES.map((t, idx) => {
              const isUnlocked = pet.unlockedTitles?.includes(t.title);
              return (
                <div key={idx} style={{ textAlign: 'center', opacity: isUnlocked ? 1 : 0.3, filter: isUnlocked ? 'none' : 'grayscale(1)', transition: 'all 0.3s' }}>
                  <div style={{ width: '50px', height: '50px', background: isUnlocked ? 'var(--secondary)' : '#F5F5F5', borderRadius: '16px', margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', boxShadow: isUnlocked ? '0 4px 12px var(--shadow-color)' : 'none' }}>
                    {isUnlocked ? '🌟' : '🔒'}
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: '900', display: 'block', wordBreak: 'keep-all' }}>{isUnlocked ? t.title : '???'}</span>
                  <span style={{ fontSize: '9px', color: '#AAA', fontWeight: 'bold' }}>마음 온도 {t.level}단계</span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 'bold' }}>추억 보관함</h3>
            <Grid size={18} color="var(--text-secondary)" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
            {userPosts.length > 0 ? userPosts.map(post => (
              <div key={post.id} onClick={() => setSelectedPost(post)} style={{ aspectRatio: '1', background: '#DDD', borderRadius: '4px', overflow: 'hidden', position: 'relative', cursor: 'pointer' }}>
                {post.type === 'video' ? (
                  <video src={post.imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                ) : (
                  <img src={post.imageUrl || 'https://via.placeholder.com/150'} alt="post" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
                <div style={{ position: 'absolute', top: '4px', right: '4px' }}>
                  {post.type === 'video' && <Play size={10} color="white" fill="white" />}
                  {!post.isPublic && <Lock size={10} color="white" />}
                </div>
              </div>
            )) : (
              <div style={{ gridColumn: 'span 3', padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>아직 저장된 추억이 없어요</div>
            )}
          </div>
        </div>

        <div style={{ marginTop: '40px' }}>
          {isOwnProfile && (
            <>
              <MenuItem label="로그아웃" color="#FF3B30" onClick={() => auth.signOut()} />
              <div style={{ marginTop: '32px', textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '12px' }}>
                  <span onClick={() => navigate('/privacy')} style={{ fontSize: '12px', color: '#8C8273', cursor: 'pointer', textDecoration: 'underline' }}>개인정보 처리방침</span>
                  <span onClick={() => navigate('/terms')} style={{ fontSize: '12px', color: '#8C8273', cursor: 'pointer', textDecoration: 'underline' }}>이용약관</span>
                </div>
                <p style={{ fontSize: '11px', color: '#BBB' }}>문의: support@moongnyangfit.com | 뭉냥핏 Team</p>
              </div>
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedPost && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setSelectedPost(null)}>
            <motion.div initial={{ y: 50 }} animate={{ y: 0 }} style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '24px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
              <div style={{ padding: '16px', borderBottom: '1px solid #EEE', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 'bold' }}>기록 상세보기</span>
                <X size={24} onClick={() => setSelectedPost(null)} cursor="pointer" />
              </div>
              <div style={{ width: '100%', aspectRatio: '1', background: 'black' }}>
                {selectedPost.type === 'video' ? (
                  <video src={selectedPost.imageUrl} controls style={{ width: '100%', height: '100%' }} autoPlay />
                ) : (
                  <img src={selectedPost.imageUrl} alt="post" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                )}
              </div>
              <div style={{ padding: '20px' }}>
                <div style={{ background: 'var(--background)', padding: '16px', borderRadius: '16px', borderLeft: '4px solid var(--primary)' }}>
                  <p style={{ color: 'var(--text)', fontWeight: 'bold', fontSize: '18px' }}>"{selectedPost.translation || selectedPost['post-translation']}"</p>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>{selectedPost.action}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {isOwnProfile && (
        <AnimatePresence>
          {showPurchaseModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setShowPurchaseModal(false)}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '32px', padding: '32px 24px', position: 'relative', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }} onClick={e => e.stopPropagation()}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{ width: '40px', height: '4px', background: '#EEE', borderRadius: '2px', margin: '0 auto 16px' }} />
                  <h3 style={{ fontSize: '22px', fontWeight: '900', margin: '0 0 8px' }}>우츄 채우기 <img src="/img_woochu.png" style={{ width: '24px', height: '24px', verticalAlign: 'bottom' }} /></h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>아이와의 대화가 더 즐거워질 거예요</p>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  {PRICE_PACKAGES.map(pkg => (
                    <motion.div key={pkg.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setSelectedPackage(pkg)} style={{ padding: '20px 16px', borderRadius: '24px', textAlign: 'center', cursor: 'pointer', background: selectedPackage?.id === pkg.id ? 'var(--primary)' : 'white', border: selectedPackage?.id === pkg.id ? '2px solid var(--primary)' : '1.5px solid #F0F0F0', transition: 'all 0.2s' }}>
                      <div style={{ fontSize: '18px', fontWeight: '900' }}>{pkg.count}개</div>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginTop: '4px' }}>{pkg.price.toLocaleString()}원</div>
                    </motion.div>
                  ))}
                </div>
                <div style={{ marginTop: '32px' }}>
                  <motion.button whileTap={{ scale: 0.95 }} disabled={!selectedPackage || loading} onClick={async () => {
                    if (!selectedPackage || !window.IMP) return;
                    setLoading(true);
                    const { IMP } = window;
                    IMP.request_pay({ pg: 'html5_inicis', pay_method: 'card', merchant_uid: `mid_${Date.now()}`, name: `우츄 ${selectedPackage.count}개 충전`, amount: selectedPackage.price, buyer_email: auth.currentUser?.email || '' }, async (rsp) => {
                      if (rsp.success) {
                        try {
                          const verifyPayment = httpsCallable(functions, 'verifyPayment');
                          const result = await verifyPayment({ platform: 'portone', transactionId: rsp.imp_uid, productId: selectedPackage.id, amount: selectedPackage.count, price: selectedPackage.price });
                          if (result.data.success) {
                            const docSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                            if (docSnap.exists()) setUserData(docSnap.data());
                            setShowPurchaseModal(false);
                            setSelectedPackage(null);
                            toast.success(`우츄 ${selectedPackage.count}개가 성공적으로 충전되었어요! 🐾`);
                          }
                        } catch (err) { toast.error('결제 검증 중 오류가 발생했습니다.'); }
                      } else { toast.error(`결제 실패: ${rsp.error_msg}`); }
                      setLoading(false);
                    });
                  }} style={{ width: '100%', background: 'var(--primary)', color: 'var(--text)', border: 'none', borderRadius: '18px', padding: '16px', fontSize: '16px', fontWeight: '900', cursor: 'pointer', opacity: (!selectedPackage || loading) ? 0.6 : 1 }}>
                    {loading ? <Sparkles className="spinning" size={20} /> : '우츄 채우기'}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      <AnimatePresence>
        {showEditModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 2040, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setShowEditModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} style={{ background: 'white', width: '100%', maxWidth: '450px', borderRadius: '32px', maxHeight: '90vh', overflowY: 'auto', padding: '32px 24px' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '900' }}>기록 수정하기</h2>
                <X size={24} onClick={() => setShowEditModal(false)} cursor="pointer" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>아이 이름</label>
                  <input type="text" value={editData.name || ''} onChange={e => setEditData({...editData, name: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '15px', fontWeight: '700' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>아이 종류</label>
                    <select value={editData.type || '강아지'} onChange={e => setEditData({...editData, type: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }}>
                      <option value="강아지">강아지</option>
                      <option value="고양이">고양이</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>생년월일</label>
                    <input type="date" value={editData.birthDate || ''} onChange={e => setEditData({...editData, birthDate: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>품종</label>
                    <select value={editData.breed || ''} onChange={e => setEditData({...editData, breed: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }}>
                      <option value="">품종 선택</option>
                      {(editData.type === '고양이' ? CAT_BREEDS : DOG_BREEDS).map(b => (<option key={b} value={b}>{b}</option>))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>성별</label>
                    <select value={editData.gender || '남아'} onChange={e => setEditData({...editData, gender: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }}>
                      <option value="남아">남아</option>
                      <option value="여아">여아</option>
                      <option value="모름">모름</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>몸무게(kg)</label>
                    <input type="number" step="0.1" value={editData.weight || ''} onChange={e => setEditData({...editData, weight: e.target.value})} placeholder="예: 5.2" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>좋아하는 간식</label>
                    <input type="text" value={editData.favoriteSnacks || ''} onChange={e => setEditData({...editData, favoriteSnacks: e.target.value})} placeholder="예: 치킨 가슴살" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>아이의 성향 (다중 선택)</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(editData.type === '고양이' ? CAT_PERSONALITIES : DOG_PERSONALITIES).map(tag => (
                      <button key={tag} onClick={() => togglePersonalityTag(tag)} style={{ fontSize: '12px', padding: '8px 14px', borderRadius: '12px', border: 'none', background: editData.personalities?.includes(tag) ? 'var(--secondary)' : '#F5F5F7', color: editData.personalities?.includes(tag) ? 'white' : '#666', fontWeight: 'bold', transition: 'all 0.2s' }}>{tag}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>건강 상태</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {HEALTH_TAGS.map(tag => (
                      <button key={tag} onClick={() => toggleHealthTag(tag)} style={{ fontSize: '12px', padding: '8px 14px', borderRadius: '12px', border: 'none', background: editData.healthTags?.includes(tag) ? 'var(--primary)' : '#F5F5F7', color: editData.healthTags?.includes(tag) ? 'white' : '#666', fontWeight: 'bold' }}>{tag}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>생활 환경</label>
                    <select value={editData.environment || '실내'} onChange={e => setEditData({...editData, environment: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }}>
                      {ENVIRONMENTS.map(env => <option key={env} value={env}>{env}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>중성화 여부</label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {['예', '아니요'].map(opt => (
                        <button key={opt} onClick={() => setEditData({...editData, neutered: opt})} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: editData.neutered === opt ? '#444' : '#F5F5F7', color: editData.neutered === opt ? 'white' : '#666', fontWeight: 'bold' }}>{opt}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <button onClick={handleUpdateProfile} className="premium-btn shadow-strong gradient-bg" style={{ marginTop: '12px', padding: '18px', fontSize: '16px' }}>기록 저장하기 🐾</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const WeightStatusCard = ({ pet }) => {
  const breedWeight = BREED_WEIGHTS[pet.breed];
  const weight = parseFloat(pet.weight) || 0;
  if (!breedWeight || !weight) {
    return (
      <div style={{ background: 'white', padding: '16px', borderRadius: '20px', border: '1px solid #F0F0F0', textAlign: 'center' }}>
        <p style={{ fontSize: '13px', fontWeight: 'bold', margin: '0 0 4px' }}>몸무게 관리</p>
        <p style={{ fontSize: '11px', color: '#999' }}>품종과 몸무게를 입력하면<br/>평균 체이지와 비교해드려요!</p>
      </div>
    );
  }
  const { min, max } = breedWeight;
  const isNormal = weight >= min && weight <= max;
  const isUnder = weight < min;
  const status = isNormal ? '정상' : (isUnder ? '저체중' : '과체중');
  const statusColor = isNormal ? '#4CAF50' : '#FF9800';
  const rangeMin = min * 0.7;
  const rangeMax = max * 1.3;
  const percentage = Math.max(5, Math.min(95, ((weight - rangeMin) / (rangeMax - rangeMin)) * 100));
  return (
    <div style={{ background: 'white', padding: '16px', borderRadius: '20px', border: '1px solid #F0F0F0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{pet.breed} 평균 체중</span>
          <div style={{ fontSize: '16px', fontWeight: '900' }}>현재 {weight}kg <span style={{ color: statusColor, fontSize: '13px' }}>({status})</span></div>
        </div>
        <span style={{ fontSize: '10px', color: '#AAA', fontWeight: 'bold' }}>정상: {min}~{max}kg</span>
      </div>
      <div style={{ position: 'relative', height: '12px', background: '#F5F5F5', borderRadius: '6px', marginTop: '16px' }}>
        <div style={{ position: 'absolute', left: `${((min - rangeMin) / (rangeMax - rangeMin)) * 100}%`, width: `${((max - min) / (rangeMax - rangeMin)) * 100}%`, height: '100%', background: 'rgba(76, 175, 80, 0.15)', borderRadius: '2px' }} />
        <motion.div initial={{ left: 0 }} animate={{ left: `${percentage}%` }} style={{ position: 'absolute', top: '-4px', width: '20px', height: '20px', background: 'white', borderRadius: '50%', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', border: `3px solid ${statusColor}`, transform: 'translateX(-10px)' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '10px', color: '#BBB', fontWeight: 'bold' }}>
        <span>가벼움</span><span style={{ color: '#4CAF50' }}>정상 구간</span><span>무거움</span>
      </div>
    </div>
  );
};

const StatItem = ({ label, value }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: '18px', fontWeight: '900' }}>{value}</div>
    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</div>
  </div>
);

const BCSStatusCard = ({ posts, isUnlocked, onUnlock, loading }) => {
  if (posts.length === 0) {
    return (
      <div style={{ background: 'white', padding: '24px 16px', borderRadius: '24px', border: '1px dashed #DDD', textAlign: 'center' }}>
        <Activity size={24} color="#DDD" style={{ margin: '0 auto 12px', display: 'block' }} />
        <p style={{ fontSize: '14px', fontWeight: '900', color: '#666', marginBottom: '4px' }}>건강 데이터 모집 중</p>
        <p style={{ fontSize: '12px', color: '#AAA', lineHeight: '1.4' }}>영상 분석을 1회 이상 진행하면<br/>종합 건강 리포트가 만들어져요</p>
      </div>
    );
  }
  const latestPost = posts[0];
  const score = latestPost.bcs_score;
  const avgScore = isUnlocked ? (posts.reduce((acc, p) => acc + (p.bcs_score || 0), 0) / posts.length).toFixed(1) : null;
  const getStatus = (s) => {
    if (s <= 3) return { label: '저체중', color: '#5AC8FA' };
    if (s <= 5) return { label: '정상', color: '#4CD964' };
    if (s <= 7) return { label: '과체중', color: '#FF9500' };
    return { label: '비만', color: '#FF3B30' };
  };
  const status = getStatus(score);
  return (
    <div style={{ background: 'linear-gradient(135deg, #FDFBF7 0%, #F5E6D3 100%)', padding: '24px 20px', borderRadius: '28px', border: '1px solid rgba(142, 124, 114, 0.1)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="var(--primary)" />
          <span style={{ fontSize: '15px', fontWeight: '900', color: '#333' }}>AI 건강 분석 리포트</span>
        </div>
        {isUnlocked && <div style={{ background: status.color, color: 'white', padding: '4px 12px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>{status.label}</div>}
      </div>
      {!isUnlocked ? (
        <div style={{ textAlign: 'center', padding: '10px 0 6px' }}>
          <p style={{ fontSize: '13px', color: '#666', fontWeight: '700', marginBottom: '20px', lineHeight: '1.5' }}>
            지금까지 {posts.length}개의 데이터를 분석하여<br/>우리 아이의 건강 리포트를 생성할 수 있어요
          </p>
          <motion.button whileTap={{ scale: 0.95 }} onClick={onUnlock} disabled={loading} style={{ width: '100%', padding: '16px', borderRadius: '18px', border: 'none', background: 'var(--primary)', color: 'var(--text)', fontWeight: '900', fontSize: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {loading ? <Activity size={18} className="spinning" /> : <><Lock size={16} /> 리포트 확인하기 (1 우츄)</>}
          </motion.button>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '16px' }}>
            <span style={{ fontSize: '32px', fontWeight: '900', lineHeight: 1 }}>{score}</span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>BCS 지수(최근 평균 {avgScore})</span>
          </div>
          <div style={{ background: 'white', padding: '18px', borderRadius: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <Sparkles size={14} color="var(--primary)" />
              <span style={{ fontSize: '12px', fontWeight: '900', color: 'var(--primary)' }}>AI 건강 코멘트</span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text)', margin: 0, lineHeight: '1.6', fontWeight: '600', wordBreak: 'keep-all' }}>{latestPost.bcs_report}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
};

const InfoCard = ({ icon, label, value }) => (
  <div style={{ background: 'white', padding: '16px 12px', borderRadius: '20px', boxShadow: '0 8px 15px rgba(0,0,0,0.02)', border: '1px solid #F8F8F8', display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'center' }}>
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '4px', color: 'var(--primary)' }}>
      {icon}<span style={{ fontSize: '10px', fontWeight: '900', letterSpacing: '-0.3px' }}>{label}</span>
    </div>
    <div style={{ fontSize: '11px', fontWeight: '700', color: '#333', lineHeight: '1.3', wordBreak: 'keep-all' }}>{value}</div>
  </div>
);

const MenuItem = ({ label, color = 'inherit', onClick }) => (
  <div onClick={onClick} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #F0F0F0', cursor: 'pointer', color: color }}>
    <span style={{ fontSize: '15px', fontWeight: '600' }}>{label}</span>
    {color === 'inherit' && <ChevronRight size={16} color="#DDD" />}
  </div>
);

export default Profile;
"""

with open('src/Profile.jsx', 'w', encoding='utf-8') as f:
    f.write(code)

print(f"Written {len(code.splitlines())} lines to Profile.jsx")
