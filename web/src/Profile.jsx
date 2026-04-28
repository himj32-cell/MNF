import React, { useState, useEffect, useCallback } from 'react';
import { db, auth } from './firebase';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { doc, getDoc, collection, query, where, getDocs, updateDoc, orderBy, onSnapshot } from 'firebase/firestore';
import { GoogleAuthProvider, linkWithRedirect, signOut, deleteUser } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { User, Settings, Edit3, Heart, Activity, Home, Info, ChevronRight, LogOut, Grid, Lock, Play, X, Globe, Sparkles, Cookie, Gem, PlusCircle, Scale, TrendingUp, TrendingDown } from 'lucide-react';
import { PRICE_PACKAGES } from './constants/priceConfig';
import { IAP_PRODUCTS, purchaseSnack, restorePurchases } from './services/iap';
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
  const [activeTab, setActiveTab] = useState('health');
  const [weightHistory, setWeightHistory] = useState([]);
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
  }, [targetUserId, isOwnProfile]);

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
      if (Capacitor.isNativePlatform()) {
        toast.error('간식이 부족해요! 충전은 웹사이트(moongnyangfit.com)에서 가능합니다 🐾', { duration: 4000 });
      } else {
        toast.error('간식이 부족해요! 충전이 필요합니다 🐾');
        setShowPurchaseModal(true);
      }
      return;
    }
    if (!window.confirm('1 간식을 사용하여 종합 건강 리포트를 보시겠습니까?')) return;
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
      } catch {
        toast.error('로그아웃 중 오류가 발생했습니다.');
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (window.confirm('정말 탈퇴하시겠습니까? 모든 데이터와 남은 간식이 삭제되며 복구할 수 없습니다.')) {
      try {
        setLoading(true);
        const user = auth.currentUser;
        if (user) {
          await deleteUser(user);
          toast.success('회원 탈퇴가 완료되었습니다.');
        }
      } catch (error) {
        if (error.code === 'auth/requires-recent-login') {
          toast.error('안전을 위해 로그아웃 후 다시 로그인한 뒤 탈퇴해 주세요.');
          await signOut(auth);
        } else {
          toast.error('탈퇴 중 오류가 발생했습니다.');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSocialLink = async () => {
    const provider = new GoogleAuthProvider();
    setLoading(true);
    try {
      await linkWithRedirect(auth.currentUser, provider);
    } catch (error) {
      toast.error(`연동 중 오류가 발생했습니다: ${error.message || error.code}`);
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  // Fetch weight history for profile chart
  useEffect(() => {
    if (!auth.currentUser) return;
    const weightRef = collection(db, 'users', auth.currentUser.uid, 'weightHistory');
    const q = query(weightRef, orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(d => ({
        id: d.id,
        weight: d.data().weight,
        name: d.data().date?.toDate
          ? new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(d.data().date.toDate())
          : '',
      }));
      setWeightHistory(history);
    });
    return () => unsubscribe();
  }, []);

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
  const isNativePlatform = Capacitor.isNativePlatform();
  // 하위 호환을 위해 isNative 변수명 유지
  const isNative = isNativePlatform;
  const stats = pet.stats || { translationCount: 0, followerCount: 0, followingCount: 0, likesReceived: 0 };
  const completionFields = ['name', 'type', 'breed', 'gender', 'birthDate', 'neutered', 'weight', 'environment', 'favoriteSnacks', 'personalities'];
  const completionRate = Math.round((completionFields.filter(f => {
    const val = pet[f];
    return Array.isArray(val) ? val.length > 0 : (val !== undefined && val !== null && val !== '');
  }).length / completionFields.length) * 100);

  return (
    <div style={{ background: 'var(--background)', minHeight: '100vh', position: 'relative' }}>
      <div className="fade-in-up" style={{ padding: '0 24px calc(env(safe-area-inset-bottom, 0px) + 100px)' }}>
        <header className="header" style={{ marginLeft: '-24px', marginRight: '-24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)' }}>
          <h1 style={{ fontSize: '20px', fontWeight: '900' }}>{isOwnProfile ? '마이페이지' : `${pet.name}의 프로필`}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {isOwnProfile && (
              <>
                <div onClick={() => setShowPurchaseModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'white', padding: '6px 12px', borderRadius: '20px', boxShadow: '0 4px 12px var(--shadow-strong-color)', border: '1px solid var(--shadow-color)', cursor: 'pointer', transition: 'all 0.2s' }}>
                  <img src="/img_woochu.png" alt="간식" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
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

        {/* ── Compact Hero Card ── */}
        <div style={{ marginTop: '20px', background: 'white', borderRadius: '28px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '72px', height: '72px', borderRadius: '22px', border: '3px solid var(--secondary)', overflow: 'hidden', flexShrink: 0 }}>
            <img src={pet.profileImage || '/mascot_kkotnim.png'} alt="pet" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => e.target.src = '/mascot_kkotnim.png'} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>{pet.name || '아이 이름'}</h2>
              <span style={{ fontSize: '11px', background: 'var(--secondary)', color: 'var(--text)', padding: '2px 8px', borderRadius: '20px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                {[...PET_TITLES].reverse().find(t => (pet.level || 1) >= t.minLevel)?.title || '소중한 친구'}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', margin: '0 0 8px', fontWeight: '600' }}>{pet.type} · {pet.breed} · {pet.gender}</p>
            <div style={{ height: '6px', background: '#F0F0F0', borderRadius: '3px', overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, ((pet.xp || 0) / ((pet.level || 1) * 100)) * 100)}%` }} style={{ height: '100%', background: 'linear-gradient(90deg, var(--primary), #8E7C72)', borderRadius: '3px' }} />
            </div>
            <div style={{ fontSize: '10px', color: '#888', fontWeight: 'bold', marginTop: '3px' }}>
              Lv.{pet.level || 1} · {Math.max(0, (pet.level || 1) * 100 - (pet.xp || 0))} XP 남음
            </div>
          </div>
        </div>

        {/* ── Stat Row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '12px' }}>
          {[
            { label: '번역', value: stats.translationCount || 0, emoji: '🐾' },
            { label: '좋아요', value: stats.likesCount || 0, emoji: '❤️' },
            { label: '조회수', value: stats.viewCount || 0, emoji: '👀' },
          ].map(s => (
            <div key={s.label} style={{ background: 'white', borderRadius: '18px', padding: '14px 8px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: '18px', fontWeight: '900' }}>{s.emoji} {s.value}</div>
              <div style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', marginTop: '2px' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div style={{ display: 'flex', gap: '6px', marginTop: '20px', background: 'white', borderRadius: '18px', padding: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
          {[
            { id: 'health', label: '📊 건강' },
            { id: 'titles', label: '🏅 칭호' },
            { id: 'memories', label: '📸 추억' },
            { id: 'settings', label: '⚙️ 설정' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              flex: 1, padding: '10px 4px', borderRadius: '12px', border: 'none', fontSize: '12px',
              fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s',
              background: activeTab === tab.id ? 'var(--primary)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text)' : 'var(--text-secondary)',
            }}>{tab.label}</button>
          ))}
        </div>

        {/* ── Tab Content ── */}
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>

          {/* ─ Health Tab ─ */}
          {activeTab === 'health' && (
            <div style={{ marginTop: '16px' }}>
              {/* Weight Chart */}
              <div style={{ background: 'white', borderRadius: '24px', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '900', margin: 0 }}>⚖️ 체중 변화</h3>
                  <button onClick={() => navigate('/health')} style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 'bold', background: 'none', border: 'none', cursor: 'pointer' }}>기록 추가 →</button>
                </div>
                {weightHistory.length > 0 ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '8px 0 12px' }}>
                      <span style={{ fontSize: '28px', fontWeight: '900' }}>{weightHistory[weightHistory.length - 1].weight}</span>
                      <span style={{ fontSize: '13px', color: '#888', fontWeight: 'bold' }}>kg</span>
                      {weightHistory.length > 1 && (() => {
                        const diff = (weightHistory[weightHistory.length-1].weight - weightHistory[weightHistory.length-2].weight).toFixed(2);
                        const isUp = diff > 0;
                        return (
                          <span style={{ fontSize: '13px', fontWeight: 'bold', color: isUp ? '#FF6B6B' : '#4ECDC4', marginLeft: '4px' }}>
                            {isUp ? '▲' : '▼'} {Math.abs(diff)}kg
                          </span>
                        );
                      })()}
                    </div>
                    <div style={{ width: '100%', height: '160px', marginLeft: '-16px' }}>
                      <ResponsiveContainer width="110%" height="100%">
                        <AreaChart data={weightHistory.slice(-15)}>
                          <defs>
                            <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F5F5" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#CCC' }} dy={8} />
                          <YAxis hide domain={['dataMin - 0.3', 'dataMax + 0.3']} />
                          <Tooltip
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                            formatter={(v) => [`${v}kg`, '체중']}
                          />
                          <Area type="monotone" dataKey="weight" stroke="var(--primary)" strokeWidth={2.5} fill="url(#wGrad)" dot={{ r: 3, fill: 'var(--primary)', strokeWidth: 0 }} activeDot={{ r: 5 }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: '#888' }}>
                    <Scale size={32} style={{ marginBottom: '8px' }} />
                    <p style={{ fontSize: '13px', margin: 0, fontWeight: 'bold' }}>아직 체중 기록이 없어요</p>
                    <button onClick={() => navigate('/health')} style={{ marginTop: '12px', padding: '8px 20px', borderRadius: '12px', background: 'var(--primary)', color: 'var(--text)', border: 'none', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' }}>기록 시작하기</button>
                  </div>
                )}
              </div>

              {/* Weight Status Card */}
              <div style={{ marginBottom: '16px' }}><WeightStatusCard pet={pet} onDetail={() => navigate('/health')} /></div>

              {/* BCS Report */}
              <BCSStatusCard posts={bcsPosts} isUnlocked={isReportUnlocked} onUnlock={handleUnlockReport} loading={reportLoading} />

              {/* Quick Info */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginTop: '16px' }}>
                <InfoCard icon={<Activity size={12} />} label="컨디션" value={pet.healthTags?.join(', ') || '양호해요'} />
                <InfoCard icon={<Home size={12} />} label="거주환경" value={pet.environment || '실내'} />
                <InfoCard icon={<Info size={12} />} label="중성화" value={pet.neutered || '미완료'} />
              </div>
            </div>
          )}

          {/* ─ Titles Tab ─ */}
          {activeTab === 'titles' && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '900', margin: 0 }}>🏅 칭호 도감</h3>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{pet.unlockedTitles?.length || 0} / {PET_TITLES.length}</span>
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
                      <span style={{ fontSize: '9px', color: '#888', fontWeight: 'bold' }}>Lv.{t.minLevel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ─ Memories Tab ─ */}
          {activeTab === 'memories' && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '900', margin: 0 }}>📸 추억 보관함</h3>
                <Grid size={16} color="var(--text-secondary)" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px' }}>
                {userPosts.length > 0 ? userPosts.map(post => (
                  <div key={post.id} onClick={() => setSelectedPost(post)} style={{ aspectRatio: '1', background: '#888', borderRadius: '10px', overflow: 'hidden', position: 'relative', cursor: 'pointer' }}>
                    {post.type === 'video' ? (
                      <video src={post.imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                    ) : (
                      <img src={post.imageUrl || 'https://via.placeholder.com/150'} alt="post" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    )}
                    <div style={{ position: 'absolute', top: '4px', right: '4px', display: 'flex', gap: '4px', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.5))' }}>
                      {post.type === 'video' && <Play size={12} color="white" fill="white" />}
                      {!post.isPublic && <Lock size={12} color="white" fill="white" />}
                    </div>
                  </div>
                )) : (
                  <div style={{ gridColumn: 'span 3', padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>아직 저장된 추억이 없어요</div>
                )}
              </div>
            </div>
          )}

          {/* ─ Settings Tab ─ */}
          {activeTab === 'settings' && (
            <div style={{ marginTop: '16px' }}>
              {/* Profile completion */}
              {isOwnProfile && (
                <div style={{ background: 'white', padding: '20px', borderRadius: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h3 style={{ fontSize: '14px', fontWeight: '900', color: '#444', margin: 0 }}>프로필 완성도 <span style={{ color: 'var(--primary)' }}>{completionRate}%</span></h3>
                    {completionRate < 100 && (
                      <button onClick={() => { setEditData(userData); setShowEditModal(true); }} style={{ background: '#F5F5F5', color: 'var(--text)', border: 'none', padding: '6px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>입력하기</button>
                    )}
                  </div>
                  <div style={{ height: '8px', background: '#F0F0F0', borderRadius: '4px', overflow: 'hidden' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${completionRate}%` }} style={{ height: '100%', background: 'linear-gradient(90deg, #4CAF50, #8BC34A)', borderRadius: '4px' }} />
                  </div>
                </div>
              )}


              {isOwnProfile && (
                <>
                  <MenuItem label="로그아웃" color="#FF3B30" onClick={handleLogout} />
                  <MenuItem label="회원 탈퇴" color="#FF3B30" onClick={handleDeleteAccount} />
                  <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '12px' }}>
                      <span onClick={() => navigate('/privacy')} style={{ fontSize: '12px', color: '#8C8273', cursor: 'pointer', textDecoration: 'underline' }}>개인정보 처리방침</span>
                      <span onClick={() => navigate('/terms')} style={{ fontSize: '12px', color: '#8C8273', cursor: 'pointer', textDecoration: 'underline' }}>이용약관</span>
                    </div>
                    <p style={{ fontSize: '11px', color: '#888' }}>문의: support@moongnyangfit.com | 뭉냥핏 Team</p>
                  </div>
                </>
              )}
            </div>
          )}

          </motion.div>
        </AnimatePresence>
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
                  <h3 style={{ fontSize: '22px', fontWeight: '900', margin: '0 0 8px' }}>간식 채우기 <img src="/img_woochu.png" style={{ width: '24px', height: '24px', verticalAlign: 'bottom' }} /></h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>아이와의 대화가 더 즐거워질 거예요</p>
                </div>

                {/* 상품 목록 - 네이티브/웹 공통 표시 (상품 ID만 다름) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  {(isNative ? IAP_PRODUCTS : PRICE_PACKAGES).map(pkg => (
                    <motion.div key={pkg.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setSelectedPackage(pkg)} style={{ padding: '20px 16px', borderRadius: '24px', textAlign: 'center', cursor: 'pointer', background: selectedPackage?.id === pkg.id ? 'var(--primary)' : 'white', border: selectedPackage?.id === pkg.id ? '2px solid var(--primary)' : '1.5px solid #F0F0F0', transition: 'all 0.2s' }}>
                      <div style={{ fontSize: '18px', fontWeight: '900' }}>{pkg.count}개</div>
                      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {isNative ? pkg.label : `${pkg.price.toLocaleString()}원`}
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* 구매 버튼 - 네이티브: Google Play IAP / 웹: PortOne */}
                <div style={{ marginTop: '32px' }}>
                  <motion.button whileTap={{ scale: 0.95 }} disabled={!selectedPackage || loading}
                    onClick={async () => {
                      if (!selectedPackage) return;
                      setLoading(true);

                      if (isNative) {
                        // ── Google Play 인앱결제 ──
                        await purchaseSnack(
                          selectedPackage.id,
                          async (count) => {
                            // 구매 성공: UI 코인 갱신
                            const docSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                            if (docSnap.exists()) setUserData(docSnap.data());
                            setShowPurchaseModal(false);
                            setSelectedPackage(null);
                            toast.success(`간식 ${count}개가 충전되었어요! 🐾`);
                            setLoading(false);
                          },
                          (errMsg) => {
                            toast.error(errMsg || '결제에 실패했습니다.');
                            setLoading(false);
                          }
                        );
                      } else {
                        // ── 웹: PortOne 결제 ──
                        if (!window.IMP) { toast.error('결제 모듈 로드 실패'); setLoading(false); return; }
                        const { IMP } = window;
                        IMP.request_pay({ pg: 'html5_inicis', pay_method: 'card', merchant_uid: `mid_${Date.now()}`, name: `간식 ${selectedPackage.count}개 충전`, amount: selectedPackage.price, buyer_email: auth.currentUser?.email || '', m_redirect_url: window.location.origin + '/profile' }, async (rsp) => {
                          if (rsp.success) {
                            try {
                              const verifyPayment = httpsCallable(functions, 'verifyPayment');
                              const result = await verifyPayment({ platform: 'portone', transactionId: rsp.imp_uid, productId: selectedPackage.id, amount: selectedPackage.count, price: selectedPackage.price });
                              if (result.data.success) {
                                const docSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                                if (docSnap.exists()) setUserData(docSnap.data());
                                setShowPurchaseModal(false);
                                setSelectedPackage(null);
                                toast.success(`간식 ${selectedPackage.count}개가 성공적으로 충전되었어요! 🐾`);
                              }
                            } catch { toast.error('결제 검증 중 오류가 발생했습니다.'); }
                          } else { toast.error(`결제 실패: ${rsp.error_msg}`); }
                          setLoading(false);
                        });
                      }
                    }}
                    style={{ width: '100%', background: 'var(--primary)', color: 'var(--text)', border: 'none', borderRadius: '18px', padding: '16px', fontSize: '16px', fontWeight: '900', cursor: 'pointer', opacity: (!selectedPackage || loading) ? 0.6 : 1 }}>
                    {loading ? <Sparkles className="spinning" size={20} /> : (isNative ? '구글 플레이로 결제' : '간식 채우기')}
                  </motion.button>

                  {/* 구매 복원 버튼 (네이티브 전용) */}
                  {isNative && (
                    <button onClick={() => restorePurchases((msg) => toast(msg))} style={{ marginTop: '12px', width: '100%', background: 'none', border: 'none', fontSize: '13px', color: '#888', fontWeight: 'bold', cursor: 'pointer' }}>
                      구매 복원하기
                    </button>
                  )}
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
                      <button key={tag} onClick={() => togglePersonalityTag(tag)} style={{ fontSize: '12px', padding: '8px 14px', borderRadius: '12px', border: 'none', background: editData.personalities?.includes(tag) ? 'var(--primary)' : '#F5F5F7', color: editData.personalities?.includes(tag) ? 'var(--text)' : '#666', fontWeight: 'bold', transition: 'all 0.2s' }}>{tag}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '12px', display: 'block' }}>건강 상태</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {HEALTH_TAGS.map(tag => (
                      <button key={tag} onClick={() => toggleHealthTag(tag)} style={{ fontSize: '12px', padding: '8px 14px', borderRadius: '12px', border: 'none', background: editData.healthTags?.includes(tag) ? 'var(--primary)' : '#F5F5F7', color: editData.healthTags?.includes(tag) ? 'var(--text)' : '#666', fontWeight: 'bold' }}>{tag}</button>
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
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>알레르기 정보</label>
                  <input type="text" value={editData.allergies || ''} onChange={e => setEditData({...editData, allergies: e.target.value})} placeholder="예: 닭고기 알러지, 진드기 등" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>접종 이력</label>
                  <input type="text" value={editData.vaccines || ''} onChange={e => setEditData({...editData, vaccines: e.target.value})} placeholder="예: 5차 완료, 광견병 접종 등" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text)', marginBottom: '8px', display: 'block' }}>과거 병력 및 수술 이력</label>
                  <input type="text" value={editData.pastIllnesses || ''} onChange={e => setEditData({...editData, pastIllnesses: e.target.value})} placeholder="예: 슬개골 탈구 수술, 없음 등" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: 'none', background: '#F5F5F7', fontSize: '14px' }} />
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

const WeightStatusCard = ({ pet, onDetail }) => {
  const breedWeight = BREED_WEIGHTS[pet.breed];
  const weight = parseFloat(pet.weight) || 0;
  if (!breedWeight || !weight) {
    return (
      <div style={{ background: 'white', padding: '16px', borderRadius: '20px', border: '1px solid #F0F0F0', textAlign: 'center' }}>
        <p style={{ fontSize: '13px', fontWeight: 'bold', margin: '0 0 4px' }}>몸무게 관리</p>
        <p style={{ fontSize: '11px', color: '#999' }}>품종과 몸무게를 입력하면<br/>평균 체중과 비교해드려요!</p>
        <button 
          onClick={onDetail}
          style={{ 
            marginTop: '12px', width: '100%', padding: '8px', borderRadius: '10px', 
            background: 'var(--primary)', border: 'none', color: 'var(--text)', fontSize: '12px', 
            fontWeight: 'bold', cursor: 'pointer' 
          }}
        >
          기록 시작하기
        </button>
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
        <span style={{ fontSize: '10px', color: '#888', fontWeight: 'bold' }}>정상: {min}~{max}kg</span>
      </div>
      <div style={{ position: 'relative', height: '12px', background: '#F5F5F5', borderRadius: '6px', marginTop: '16px' }}>
        <div style={{ position: 'absolute', left: `${((min - rangeMin) / (rangeMax - rangeMin)) * 100}%`, width: `${((max - min) / (rangeMax - rangeMin)) * 100}%`, height: '100%', background: 'rgba(76, 175, 80, 0.15)', borderRadius: '2px' }} />
        <motion.div initial={{ left: 0 }} animate={{ left: `${percentage}%` }} style={{ position: 'absolute', top: '-4px', width: '20px', height: '20px', background: 'white', borderRadius: '50%', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', border: `3px solid ${statusColor}`, transform: 'translateX(-10px)' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '10px', color: '#888', fontWeight: 'bold' }}>
        <span>가벼움</span><span style={{ color: '#4CAF50' }}>정상 구간</span><span>무거움</span>
      </div>
      <button 
        onClick={onDetail} 
        style={{ 
          marginTop: '16px', width: '100%', padding: '10px', borderRadius: '12px', 
          background: '#F5F5F7', border: 'none', color: '#333', fontSize: '12px', 
          fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', gap: '6px' 
        }}
      >
        상세 변화 그래프 보기 <ChevronRight size={14} />
      </button>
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
  if (posts.length < 10) {
    return (
      <div style={{ background: 'white', padding: '24px 16px', borderRadius: '24px', border: '1px dashed #888', textAlign: 'center' }}>
        <Activity size={24} color="#888" style={{ margin: '0 auto 12px', display: 'block' }} />
        <p style={{ fontSize: '14px', fontWeight: '900', color: '#666', marginBottom: '4px' }}>건강 데이터 수집 중 ({posts.length}/10)</p>
        <div style={{ background: '#F5F5F5', height: '6px', borderRadius: '3px', width: '60%', margin: '12px auto', overflow: 'hidden' }}>
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (posts.length / 10) * 100)}%` }} style={{ height: '100%', background: 'var(--primary)' }} />
        </div>
        <p style={{ fontSize: '12px', color: '#888', lineHeight: '1.4' }}>더 정확한 분석을 위해<br/>영상 분석을 10회 이상 진행해 주세요</p>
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
            {loading ? <Activity size={18} className="spinning" /> : <><Lock size={16} /> 리포트 확인하기 (1 간식)</>}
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
    {color === 'inherit' && <ChevronRight size={16} color="#888" />}
  </div>
);

export default Profile;
