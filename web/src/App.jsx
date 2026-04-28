import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation, Navigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Camera, User, Heart, Share2, Sparkles,
  Settings, ChevronRight, Activity, LogIn, Globe, Bell, X, Trash2, MessageCircle, Send, Plus, Image as ImageIcon,
  MoreHorizontal, AlertTriangle, ShieldBan
} from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { auth, db, storage, persistLog } from './firebase';
import { onAuthStateChanged, GoogleAuthProvider, OAuthProvider, getRedirectResult } from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import {
  doc, getDoc, setDoc, collection, query, orderBy,
  onSnapshot, limit, where, updateDoc, serverTimestamp, deleteDoc, getDocs, addDoc
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { analyzeFoodCalories } from './aiService';
import Onboarding from './Onboarding';
import Profile from './Profile';
import Result from './Result';
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import TermsOfService from './pages/legal/TermsOfService';
import LandingPage from './LandingPage';
import ActivityScreen from './Activity';
import Health from './Health';


// --- Components ---

const NavBar = ({ petData }) => {
  const location = useLocation();
  const navItems = [
    { icon: <Home size={24} />, label: '피드', path: '/home' },
    { icon: <Activity size={24} />, label: petData?.type === '고양이' ? '사냥' : '산책', path: '/activity' },
    { icon: <Camera size={24} />, label: '분석', path: '/upload' },
    { icon: <User size={24} />, label: '프로필', path: '/profile' }
  ];

  return (
    <nav className="nav-bar">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link key={item.path} to={item.path} className={`nav-item ${isActive ? 'active' : ''}`}>
            {item.icon}
            <span style={{ fontSize: '10px', marginTop: '4px', fontWeight: isActive ? 'bold' : 'normal' }}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};

const ActionMenu = ({ targetId, targetUserId, type }) => {
  const [open, setOpen] = useState(false);
  
  const handleReport = async () => {
    if (window.confirm(`${type === 'post' ? '게시물' : '댓글'}을 신고하시겠습니까? 신고된 콘텐츠는 관리자 검토 후 조치됩니다.`)) {
      try {
        await addDoc(collection(db, 'reports'), {
          reporterId: auth.currentUser?.uid || 'anonymous',
          targetId, type, targetUserId, createdAt: serverTimestamp()
        });
        toast.success('신고가 접수되었습니다.');
      } catch { toast.error('오류가 발생했습니다.'); }
    }
    setOpen(false);
  };

  const handleBlock = () => {
    if (window.confirm('이 사용자를 차단하시겠습니까? 차단한 사용자의 글/댓글은 더 이상 보이지 않습니다.')) {
      const blockedUsers = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
      if (!blockedUsers.includes(targetUserId)) {
        blockedUsers.push(targetUserId);
        localStorage.setItem('blockedUsers', JSON.stringify(blockedUsers));
      }
      toast.success('사용자가 차단되었습니다.');
      window.location.reload();
    }
    setOpen(false);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', padding: '4px' }}>
        <MoreHorizontal size={18} />
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: '24px', background: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', borderRadius: '8px', zIndex: 10, minWidth: '120px', border: '1px solid #eee', overflow: 'hidden' }}>
          <button onClick={handleReport} style={{ width: '100%', padding: '12px', background: 'none', border: 'none', borderBottom: '1px solid #EEE', textAlign: 'left', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#FF3B30' }}>
            <AlertTriangle size={14} /> 신고하기
          </button>
          <button onClick={handleBlock} style={{ width: '100%', padding: '12px', background: 'none', border: 'none', textAlign: 'left', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#666' }}>
            <ShieldBan size={14} /> 차단하기
          </button>
        </div>
      )}
    </div>
  );
};


const CreatePostModal = ({ isOpen, onClose, petData }) => {
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setFiles([]);
      previews.forEach(p => URL.revokeObjectURL(p.url));
      setPreviews([]);
      setCaption('');
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps -- previews in deps would cause infinite loop; revoking on close is cleanup only

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length > 0) {
      const newFiles = [...files, ...selectedFiles].slice(0, 10); // Max 10 items
      setFiles(newFiles);

      const newPreviews = selectedFiles.map(file => ({
        url: URL.createObjectURL(file),
        type: file.type.startsWith('video/') ? 'video' : 'image'
      }));
      setPreviews([...previews, ...newPreviews].slice(0, 10));
    }
  };

  const removeFile = (index) => {
    const newFiles = [...files];
    newFiles.splice(index, 1);
    setFiles(newFiles);

    const newPreviews = [...previews];
    URL.revokeObjectURL(newPreviews[index].url);
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
  };

  const handleUpload = async () => {
    if (files.length === 0 || !auth.currentUser) {
      toast.error('사진이나 영상을 선택해주세요!');
      return;
    }
    setLoading(true);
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
        imageUrls: uploadedUrls, // Array of {url, type}
        imageUrl: uploadedUrls[0].url,
        type: uploadedUrls[0].type,
        userComment: caption,
        postType: 'general',
        isPublic: true,
        createdAt: serverTimestamp(),
        likes: [],
        likesCount: 0
      });

      toast.success('게시글이 공유되었습니다! 🐾');
      onClose();
    } catch (e) {
      persistLog("Upload error:", e);
      toast.error('업로드에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 5000 }}
        onClick={onClose}
      />
      <motion.div
        key="sheet"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: 'white',
          borderTopLeftRadius: '28px', borderTopRightRadius: '28px',
          padding: '0 20px',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)',
          zIndex: 5001,
          maxWidth: '440px', margin: '0 auto',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
          maxHeight: '90vh', overflowY: 'auto'
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* 핸들바 */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 0 4px' }}>
          <div style={{ width: '40px', height: '4px', background: '#E0E0E0', borderRadius: '2px' }} />
        </div>

        {/* 헤더 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', paddingTop: '8px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>새로운 소식 나누기</h3>
            <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>최대 5장까지 선택 가능해요</p>
          </div>
          <button onClick={onClose} style={{ background: '#F5F5F5', border: 'none', width: '36px', height: '36px', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {/* 미디어 미리보기 */}
        <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '16px', marginBottom: '16px', scrollbarWidth: 'none', minHeight: '120px' }} className="no-scrollbar">
          {previews.map((preview, idx) => (
            <div key={idx} style={{ position: 'relative', flexShrink: 0, width: '108px', height: '108px', borderRadius: '16px', overflow: 'hidden', background: '#F8F9FA', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              {preview.type === 'video' ? (
                <video src={preview.url} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <img src={preview.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="preview" />
              )}
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(0,0,0,0.6)', border: 'none', width: '24px', height: '24px', borderRadius: '12px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 2 }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
          {previews.length < 5 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{ flexShrink: 0, width: '108px', height: '108px', background: '#FDFDFD', borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px dashed #E0E0E0', color: '#888', gap: '6px' }}
            >
              <div style={{ width: '40px', height: '40px', borderRadius: '20px', background: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ImageIcon size={20} color="var(--primary)" />
              </div>
              <p style={{ fontSize: '11px', margin: 0, fontWeight: 'bold' }}>사진/영상 추가</p>
            </div>
          )}
        </div>

        <input type="file" accept="image/*,video/*" ref={fileInputRef} style={{ display: 'none' }} multiple onChange={handleFileChange} />

        {/* 캡션 입력 */}
        <textarea
          value={caption}
          onChange={e => setCaption(e.target.value)}
          placeholder="아이와 어떤 일이 있었나요? 자유롭게 들려주세요..."
          style={{
            width: '100%', height: '90px',
            border: '1.5px solid #EFEFEF', borderRadius: '16px',
            padding: '14px 16px', fontSize: '14px', resize: 'none',
            marginBottom: '16px', background: '#FAFAFA',
            fontFamily: 'inherit', lineHeight: '1.5', outline: 'none'
          }}
        />

        {/* 공유 버튼 */}
        <button
          onClick={handleUpload}
          disabled={files.length === 0 || loading}
          className="premium-btn gradient-bg"
          style={{
            width: '100%', height: '56px', borderRadius: '18px',
            fontWeight: '900', border: 'none', color: '#FFF',
            fontSize: '16px', opacity: (files.length === 0 || loading) ? 0.5 : 1,
            transition: 'opacity 0.2s'
          }}
        >
          {loading ? '게시 중... 🐾' : '게시하기 🐾'}
        </button>
      </motion.div>
    </AnimatePresence>
  );
};

const DailyRewardModal = ({ isOpen, onClose, reward }) => {
  if (!isOpen) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
        style={{ background: 'white', borderRadius: '32px', width: '100%', maxWidth: '360px', padding: '40px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}
      >
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '8px', background: 'var(--primary)' }} />
        <div style={{ width: '80px', height: '80px', background: 'var(--secondary)', borderRadius: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
          <Sparkles size={40} color="var(--primary)" className="floating" />
        </div>
        <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px' }}>오늘의 선물! 🎁</h2>
        <p style={{ color: '#666', fontSize: '15px', lineHeight: '1.6', marginBottom: '32px' }}>
          매일매일 찾아주셔서 감사해요!<br />
          아이를 위한 <span style={{ color: 'var(--text)', fontWeight: 'bold' }}>{reward.snack} 간식 1개</span>와<br />
          <span style={{ color: 'var(--text)', fontWeight: 'bold' }}>마음 에너지 30 XP</span>가 충전되었어요!
        </p>
        <button onClick={onClose} className="premium-btn shadow-strong gradient-bg" style={{ height: '60px', borderRadius: '18px', width: '100%', fontSize: '16px', fontWeight: 'bold' }}>고마워요! 👍</button>
      </motion.div>
    </motion.div>
  );
};

// --- Screens ---

const CommentSection = ({ postId, petData }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  // No need for myPetInfo since we can rely purely on petData passed from props
  // and we don't want to fallback to Google account names.

  useEffect(() => {
    const q = query(
      collection(db, 'posts', postId, 'comments'),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      const blockedUsers = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => !blockedUsers.includes(c.userId)));
    });
    return () => unsubscribe();
  }, [postId]);

  const handleSubmit = async () => {
    if (!newComment.trim() || !auth.currentUser) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'posts', postId, 'comments'), {
        text: newComment,
        userId: auth.currentUser.uid,
        userName: petData?.name || petData?.petName || '우리 아이',
        userProfileImage: petData?.profileImage || '',
        createdAt: serverTimestamp()
      });
      setNewComment('');
    } catch (e) {
      persistLog(e);
      toast.error('댓글 작성 실패');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '16px', borderTop: '1px solid #F5F5F5', paddingTop: '16px' }}>
      {comments.map(c => (
        <div key={c.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', gap: '10px', flex: 1 }}>
            <div style={{ width: '24px', height: '24px', borderRadius: '12px', background: '#EEE', overflow: 'hidden', flexShrink: 0 }}>
              {c.userProfileImage ? <img src={c.userProfileImage} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : '🐶'}
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#333' }}>{c.userName}</div>
              <div style={{ fontSize: '13px', color: '#555' }}>{c.text}</div>
            </div>
          </div>
          {c.userId !== auth.currentUser?.uid && (
            <ActionMenu targetId={c.id} targetUserId={c.userId} type="comment" />
          )}
        </div>
      ))}
      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <input
          type="text"
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="댓글 달기..."
          style={{ flex: 1, border: 'none', background: '#F8F9FA', padding: '10px 16px', borderRadius: '20px', fontSize: '13px' }}
        />
        <button disabled={loading} style={{ background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer' }}>
          <Send size={18} onClick={handleSubmit} />
        </button>
      </div>
    </div>
  );
};

const FeedPostItem = ({ post, auth, petData, activeCommentPost, setActiveCommentPost, handleLike, handleExternalShare, navigate }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const mediaList = post.imageUrls || [{ url: post.imageUrl, type: post.type }];

  const handleScroll = (e) => {
    const scrollLeft = e.target.scrollLeft;
    const clientWidth = e.target.clientWidth;
    if (clientWidth > 0) {
      const index = Math.round(scrollLeft / clientWidth);
      if (index !== currentSlide) {
        setCurrentSlide(index);
      }
    }
  };

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', margin: '0 24px' }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', background: '#f5f5f5', overflow: 'hidden' }}>
        <div 
          style={{ display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', width: '100%', height: '100%' }} 
          className="no-scrollbar"
          onScroll={handleScroll}
        >
          {mediaList.map((media, mIdx) => (
            <div key={mIdx} className="skeleton-loading" style={{ flexShrink: 0, width: '100%', height: '100%', scrollSnapAlign: 'start', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {media.type === 'video' ? (
                <video
                  src={media.url}
                  muted
                  autoPlay
                  loop
                  playsInline
                  preload="metadata"
                  onLoadedData={(e) => { e.target.style.opacity = 1; }}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', opacity: 0, transition: 'opacity 0.5s ease-in-out' }}
                />
              ) : (
                <img
                  src={media.url || '/icon.png'}
                  alt="post content"
                  loading="lazy"
                  onLoad={(e) => { e.target.style.opacity = 1; }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0, transition: 'opacity 0.5s ease-in-out' }}
                />
              )}
            </div>
          ))}
        </div>
        {(mediaList.length > 1) && (
          <>
            <div style={{ position: 'absolute', bottom: '12px', right: '12px', background: 'rgba(0,0,0,0.5)', color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold', zIndex: 2 }}>
              {currentSlide + 1} / {mediaList.length}
            </div>
            <div style={{ position: 'absolute', bottom: '16px', left: '0', right: '0', display: 'flex', justifyContent: 'center', gap: '6px', padding: '0 24px', zIndex: 2 }}>
              {mediaList.map((_, i) => (
                <div key={i} style={{
                  width: currentSlide === i ? '6px' : '4px',
                  height: currentSlide === i ? '6px' : '4px',
                  borderRadius: '10px',
                  background: currentSlide === i ? 'white' : 'rgba(255,255,255,0.6)',
                  transition: 'all 0.2s',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }} />
              ))}
            </div>
          </>
        )}
        {post.postType === 'analysis' && (
          <div style={{ position: 'absolute', top: '15px', right: '15px', background: 'rgba(255,255,255,0.85)', padding: '6px 12px', borderRadius: '10px', backdropFilter: 'blur(5px)', zIndex: 2 }}>
            <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text)' }}># {post.emotion}</span>
          </div>
        )}
      </div>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              onClick={() => navigate(`/user/${post.userId}`)}
              style={{
                width: '32px', height: '32px', borderRadius: '16px',
                backgroundImage: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '12px',
                overflow: 'hidden', cursor: 'pointer'
              }}>
              {post.userProfileImage ? (
                <img src={post.userProfileImage} alt="profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => e.target.style.display = 'none'} />
              ) : (
                <img src="/mascot_kkotnim.png" alt="default" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
            </div>
            <div onClick={() => navigate(`/user/${post.userId}`)} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <strong style={{ fontSize: '15px' }}>{post.petName || '우리 아이'}</strong>
                {post.personalityTags && post.personalityTags.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {post.personalityTags.map((tag, i) => (
                      <span key={i} style={{ fontSize: '10px', background: 'var(--shadow-color)', color: 'var(--text)', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span style={{ fontSize: '11px', color: '#888' }}>
                {post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString() : ''}
              </span>
            </div>
          </div>
          {post.userId !== auth.currentUser?.uid && (
            <ActionMenu targetId={post.id} targetUserId={post.userId} type="post" />
          )}
        </div>
        {post.postType === 'analysis' ? (
          <h3 style={{
            fontSize: '17px', fontWeight: '800', marginBottom: '8px', color: 'var(--text)'
          }}>
            "{post.translation || post['post-translation']}"
          </h3>
        ) : (
          <div style={{ marginBottom: '12px', fontSize: '15px', lineHeight: '1.5', color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
            {post.userComment}
          </div>
        )}
        {post.postType === 'analysis' && post.userComment && (
          <div style={{
            padding: '12px', background: '#F9F9F9', borderRadius: '12px', marginBottom: '12px', fontSize: '13px', color: '#555', borderLeft: '3px solid var(--secondary)', whiteSpace: 'pre-wrap'
          }}>
            {post.userComment}
          </div>
        )}
        {post.action && (
          <p style={{
            fontSize: '14px', color: '#666', lineHeight: '1.5', marginBottom: '20px'
          }}>
            {post.action}
          </p>
        )}
        <div style={{ display: 'flex', gap: '20px', color: '#888', borderTop: '1px solid #F5F5F5', paddingTop: '15px' }}>
          <div
            onClick={() => handleLike(post)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer',
              color: post.likes && post.likes.includes(auth?.currentUser?.uid) ? 'var(--primary)' : '#888'
            }}
          >
            <Heart
              size={18}
              fill={post.likes && post.likes.includes(auth?.currentUser?.uid) ? 'var(--primary)' : 'none'}
            />
            <span style={{ fontSize: '13px' }}>
              {post.likesCount > 0 ? `좋아요 ${post.likesCount}개` : '좋아요'}
            </span>
          </div>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
            onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}
          >
            <MessageCircle size={18} /> <span style={{ fontSize: '13px' }}>댓글</span>
          </div>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
            onClick={() => handleExternalShare(post)}
          >
            <Share2 size={18} /> <span style={{ fontSize: '13px' }}>공유</span>
          </div>
        </div>
        {activeCommentPost === post.id && (
          <CommentSection postId={post.id} petData={petData} />
        )}
      </div>
    </div>
  );
};

const FeedScreen = ({ petData, unreadCount, setShowNotifications }) => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCommentPost, setActiveCommentPost] = useState(null);
  const petName = petData?.name;

  useEffect(() => {
    const q = query(collection(db, 'posts'), where('isPublic', '==', true), orderBy('createdAt', 'desc'), limit(20));
    const unsubscribe = onSnapshot(q, (snap) => {
      const blockedUsers = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => !blockedUsers.includes(p.userId)));
      setLoading(false);
    }, (error) => {
      persistLog("Feed fetch error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleExternalShare = async (post) => {
    const shareText = `우리 아이가 "${post.translation}"라고 한대요! 🐾\n#뭉냥핏 #반려동물번역기`;
    const shareUrl = window.location.origin;

    try {
      if (navigator.share) {
        await navigator.share({ title: '뭉냥핏 (MoongNyangFit)', text: shareText, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        toast.success('링크가 복사되었습니다!');
      }
    } catch (err) {
      persistLog('Share error:', err);
    }
  };

  const handleLike = async (post) => {
    if (!auth.currentUser) return;
    try {
      const { updateDoc: ud, doc: d, increment, arrayUnion, arrayRemove } = await import('firebase/firestore');

      const postRef = d(db, 'posts', post.id);
      const userRef = d(db, 'users', post.userId);

      const isLiked = post.likes && post.likes.includes(auth.currentUser.uid);

      if (isLiked) {
        await ud(postRef, {
          likes: arrayRemove(auth.currentUser.uid),
          likesCount: increment(-1)
        });
        await ud(userRef, { 'stats.likesCount': increment(-1) });
      } else {
        await ud(postRef, {
          likes: arrayUnion(auth.currentUser.uid),
          likesCount: increment(1)
        });
        await ud(userRef, { 'stats.likesCount': increment(1) });
      }
    } catch (e) {
      persistLog("Like update error:", e);
    }
  };

  return (
    <>
      <div className="fade-in-up" style={{ padding: '0 0 calc(env(safe-area-inset-bottom, 0px) + 100px)' }}>
        <header className="header" style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)',
        paddingBottom: '20px', paddingLeft: '24px', paddingRight: '24px',
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)'
      }}>
        <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text)' }}>
          뭉냥핏 <span style={{ fontSize: '12px', fontWeight: '500', color: '#888' }}>MoongNyangFit</span>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowNotifications(true)}>
            <Bell size={24} color="var(--text)" />
            {unreadCount > 0 && (
              <div style={{ position: 'absolute', top: '-4px', right: '-4px', width: '16px', height: '16px', background: 'var(--primary)', borderRadius: '8px', fontSize: '10px', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                {unreadCount}
              </div>
            )}
          </div>
        </div>
        </header>

        <div style={{ padding: '0 24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#333' }}>
          {petName ? `${petName}와(과) 함께하는 오늘` : '반가워요!'} 🐾
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px', fontWeight: '600' }}>
          아이들의 속마음을 공유해보세요.
        </p>
      </div>


      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px 0' }}>
          <Activity size={32} className="spinning" color="var(--primary)" />
          <p style={{ marginTop: '16px', color: 'var(--text-secondary)' }}>피드를 불러오는 중...</p>
        </div>
      ) : posts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#F9F9F9', margin: '0 24px', borderRadius: '24px' }}>
          <img src="/img_empty.png" alt="Empty Feed" style={{ width: '160px', borderRadius: '24px', marginBottom: '16px' }} />
          <p style={{ color: '#999', fontSize: '15px' }}>아직 기록된 이야기가 없어요<br />첫 번째 아이의 마음을 분석해 보세요!</p>
          <Link to="/upload" style={{ display: 'inline-block', marginTop: '20px', padding: '12px 24px', background: 'var(--primary)', color: 'var(--text)', borderRadius: '16px', fontWeight: 'bold', textDecoration: 'none' }}>
            지금 분석하기
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {posts.map((post) => (
            <FeedPostItem
              key={post.id}
              post={post}
              auth={auth}
              petData={petData}
              activeCommentPost={activeCommentPost}
              setActiveCommentPost={setActiveCommentPost}
              handleLike={handleLike}
              handleExternalShare={handleExternalShare}
              navigate={navigate}
            />
          ))}
        </div>
      )}

      </div> {/* end of fade-in-up */}
    </>
  );
};

const UploadScreen = ({ petName, petData }) => {
  const navigate = useNavigate();
  const fileInputRef = React.useRef(null);
  const foodInputRef = React.useRef(null);
  const [mode, setMode] = React.useState(null); // null | 'behavior' | 'food'
  const [analyzing, setAnalyzing] = React.useState(false);

  const handleBehaviorFile = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) navigate('/result', { state: { files } });
  };

  const handleFoodFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    try {
      const result = await analyzeFoodCalories(file, petData);
      navigate('/health', { state: { foodResult: result, foodPreview: URL.createObjectURL(file) } });
    } catch (err) {
      alert(`음식 분석 실패: ${err.message || String(err)}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const MODES = [
    {
      id: 'behavior',
      emoji: '🐾',
      title: '행동 번역',
      desc: '사진·영상으로 우리 아이의\n속마음을 분석해요',
      color: 'var(--primary)',
      bg: 'var(--secondary)',
    },
    {
      id: 'food',
      emoji: '🍽️',
      title: '밥 칼로리 분석',
      desc: '밥그릇 사진으로 칼로리·영양소와\n급여 안전 여부를 확인해요',
      color: '#4ECDC4',
      bg: '#E8F9F8',
    },
  ];

  return (
    <div className="fade-in-up" style={{ padding: '40px 24px', textAlign: 'center' }}>
      <div style={{ display: 'inline-block', padding: '20px', background: 'var(--secondary)', borderRadius: '30px', marginBottom: '28px' }}>
        <img src="/mascot_kkotnim.png" alt="mascot" style={{ width: '90px' }} className="floating" />
      </div>
      <h2 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '8px' }}>
        {petName ? `${petName} 분석하기` : '분석하기'}
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', lineHeight: '1.6', fontWeight: '600', fontSize: '14px' }}>
        어떤 분석을 원하시나요?
      </p>

      {/* Mode Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '28px' }}>
        {MODES.map(m => (
          <motion.button
            key={m.id}
            whileTap={{ scale: 0.95 }}
            onClick={() => setMode(m.id)}
            style={{
              padding: '24px 16px', borderRadius: '24px', border: 'none', cursor: 'pointer',
              background: mode === m.id ? m.color : m.bg,
              color: mode === m.id ? 'white' : '#333',
              textAlign: 'center',
              boxShadow: mode === m.id ? `0 8px 24px ${m.color}55` : '0 2px 8px rgba(0,0,0,0.04)',
              transition: 'all 0.2s',
            }}
          >
            <div style={{ fontSize: '36px', marginBottom: '10px' }}>{m.emoji}</div>
            <div style={{ fontWeight: '900', fontSize: '15px', marginBottom: '6px' }}>{m.title}</div>
            <div style={{ fontSize: '12px', opacity: mode === m.id ? 0.85 : 0.6, lineHeight: '1.4', whiteSpace: 'pre-line' }}>{m.desc}</div>
          </motion.button>
        ))}
      </div>

      {/* Hidden inputs */}
      <input type="file" accept="video/*,image/*" multiple ref={fileInputRef}
        style={{ display: 'none' }} onChange={handleBehaviorFile} />
      <input type="file" accept="image/*" ref={foodInputRef}
        style={{ display: 'none' }} onChange={handleFoodFile} />

      {/* CTA Button */}
      <motion.button
        className="premium-btn shadow-strong gradient-bg"
        onClick={() => {
          if (!mode) { alert('분석 종류를 먼저 선택해 주세요!'); return; }
          if (mode === 'behavior') fileInputRef.current.click();
          else foodInputRef.current.click();
        }}
        disabled={analyzing}
        whileTap={{ scale: 0.97 }}
        style={{ width: '100%', height: '66px', borderRadius: '20px', fontSize: '17px', fontWeight: 'bold',
          opacity: mode ? 1 : 0.5 }}
      >
        {analyzing ? (
          <span>🔍 AI 분석 중...</span>
        ) : (
          <><Camera style={{ marginRight: '10px' }} />
          {mode === 'food' ? '밥그릇 사진 선택' : '사진 · 영상 선택'}</>
        )}
      </motion.button>

      <div style={{ marginTop: '20px', padding: '14px 18px', background: '#F9F6F0', borderRadius: '14px', border: '1px dashed var(--primary)', fontSize: '12px', color: 'var(--text)', fontWeight: 'bold' }}>
        {mode === 'food'
          ? '💡 TIP: 밥그릇 전체가 잘 나오도록 위에서 찍어주세요!'
          : '💡 TIP: 아이 표정이 잘 보이는 사진일수록 정확해요!'}
      </div>
    </div>
  );
};


// --- App Component ---

const UserProfileView = () => {
  const { userId } = useParams();
  const [userData, setUserData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const uDoc = await getDoc(doc(db, 'users', userId));
        if (uDoc.exists()) setUserData(uDoc.data());

        const q = query(collection(db, 'posts'), where('userId', '==', userId), where('isPublic', '==', true));
        const snap = await getDocs(q);
        setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) { persistLog(e); }
      finally { setLoading(false); }
    };
    fetchData();
  }, [userId]);

  if (loading) return <div style={{ textAlign: 'center', padding: '100px 0' }}><Activity size={32} className="spinning" color="var(--primary)" /></div>;
  if (!userData) return <div style={{ textAlign: 'center', padding: '100px 0' }}>사용자를 찾을 수 없습니다.</div>;

  return (
    <div className="fade-in-up" style={{ padding: '0px 24px 100px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none' }}><ChevronRight size={24} style={{ transform: 'rotate(180deg)' }} /></button>
        <h2 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>{userData.name}의 프로필</h2>
      </header>

      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: '#EEE', margin: '0 auto 16px', border: '4px solid var(--secondary)', overflow: 'hidden' }}>
          <img src={userData.profileImage || '/mascot_kkotnim.png'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <h3 style={{ fontSize: '24px', fontWeight: '900', margin: '0 0 4px' }}>{userData.name}</h3>
        <p style={{ color: '#666', fontSize: '14px', marginBottom: '4px' }}>{userData.type} · {userData.breed}</p>
        {userData.birthDate && (
          <p style={{ color: 'var(--text)', fontSize: '13px', fontWeight: 'bold', margin: '0 0 12px' }}>
            🎂 {userData.birthDate.split('-')[0]}년 {userData.birthDate.split('-')[1]}월 {userData.birthDate.split('-')[2]}일생
          </p>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px', marginTop: '12px' }}>
          {userData.personalities?.map(t => <span key={t} style={{ fontSize: '11px', background: '#F5F0EA', color: 'var(--text)', padding: '4px 10px', borderRadius: '12px', fontWeight: 'bold' }}>#{t}</span>)}
        </div>
        <div style={{ marginTop: '12px', fontSize: '13px', color: '#888' }}>
          {userData.neutered === '예' ? '중성화 완료 ✅' : '중성화 미완료'} · {userData.environment}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
        {posts.map(post => (
          <div key={post.id} style={{ aspectRatio: '1', background: '#EEE', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
            {post.type === 'video' ? (
              <video src={post.imageUrl} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <img src={post.imageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [petData, setPetData] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [rewardData, setRewardData] = useState({ snack: '고구마' });

  useEffect(() => {
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.read).length);
    });

    const handleCheckIn = async () => {
      try {
        const uSnap = await getDoc(userRef);
        if (!uSnap.exists()) return;
        const data = uSnap.data();
        const today = new Date().toISOString().split('T')[0];

        const updateData = { lastActive: serverTimestamp() };

        if (data.lastLoginDate !== today) {
          setRewardData({ snack: data.favoriteSnack || '고구마' });

          const currentXP = data.xp || 0;
          const addedXP = 30;
          const newXP = currentXP + addedXP;
          const newLevel = Math.floor(newXP / 100) + 1;

          await updateDoc(userRef, {
            ...updateData,
            coins: (data.coins || 0) + 1,
            xp: newXP,
            level: newLevel,
            lastLoginDate: today
          });

          setShowDailyModal(true);
        } else {
          await updateDoc(userRef, updateData);
        }
      } catch (e) { persistLog(e); }
    };
    handleCheckIn();

    return () => unsubscribe();
  }, [user]);

  const handleReadNotification = async (notif) => {
    if (notif.read) return;
    try {
      await updateDoc(doc(db, 'notifications', notif.id), { read: true });
    } catch (e) {
      persistLog(e);
    }
  };

  const clearNotification = async (id) => {
    try { await deleteDoc(doc(db, 'notifications', id)); } catch (e) { persistLog(e); }
  };


  const handleReset = async () => {
    if (!auth.currentUser) return;
    try {
      if (window.confirm("모든 프로필 정보가 초기화됩니다. 다시 가입하시겠습니까?")) {
        await setDoc(doc(db, 'users', auth.currentUser.uid), { onboardingComplete: false }, { merge: true });
        setOnboardingComplete(false);
        setPetData(null);
        navigate('/onboarding');
      }
    } catch (e) {
      persistLog(e);
    }
  };

  const checkOnboardingStatus = async (u) => {
    if (!u) return;
    try {
      const docRef = doc(db, 'users', u.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().onboardingComplete) {
        setOnboardingComplete(true);
        setPetData(docSnap.data());
      } else {
        setOnboardingComplete(false);
        setPetData(null);
      }
    } catch (err) {
      persistLog("Error checking onboarding:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 브라우저: 네이티브 redirect 로그인 결과 수신 (Android Capacitor)
    if (Capacitor.isNativePlatform()) {
      getRedirectResult(auth).then(result => {
        if (result?.user) {
          persistLog(`[App] Redirect login success: ${result.user.uid.substring(0,5)}`);
        }
      }).catch(e => {
        persistLog(`[App] getRedirectResult error: ${e.code}`);
      });
    }

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await checkOnboardingStatus(u);
      } else {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ 
        height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', 
        background: 'linear-gradient(135deg, #FFF6E5 0%, #FFFFFF 100%)', textAlign: 'center', position: 'relative', overflow: 'hidden' 
      }}>
        {/* Background Blur Elements */}
        <div style={{ position: 'absolute', top: '10%', left: '0%', width: '250px', height: '250px', background: 'rgba(255, 160, 122, 0.15)', borderRadius: '50%', filter: 'blur(60px)', zIndex: 1 }} />
        <div style={{ position: 'absolute', bottom: '15%', right: '5%', width: '200px', height: '200px', background: 'rgba(135, 206, 250, 0.15)', borderRadius: '50%', filter: 'blur(50px)', zIndex: 1 }} />
        
        <div style={{ zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', padding: '0 24px' }}>
          <div style={{ 
            width: '130px', height: '130px', borderRadius: '36px', 
            background: 'white', padding: '12px', boxShadow: '0 24px 48px rgba(0,0,0,0.06)', 
            marginBottom: '32px'
          }} className="floating">
            <img src="/mascot_trendy.png" alt="loading mascot" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '24px' }} />
          </div>
          
          <h2 style={{ fontSize: '24px', fontWeight: '900', color: '#111', marginBottom: '10px', letterSpacing: '-0.5px' }}>
            뭉냥핏 준비중 🐾
          </h2>
          <p style={{ fontSize: '15px', color: '#666', fontWeight: '500', marginBottom: '32px' }}>
            아이들의 속마음을 해석하고 있어요!
          </p>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '48px' }}>
            <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0 }} style={{ width: '8px', height: '8px', borderRadius: '4px', background: 'var(--primary)' }} />
            <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.2 }} style={{ width: '8px', height: '8px', borderRadius: '4px', background: 'var(--primary)' }} />
            <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.4 }} style={{ width: '8px', height: '8px', borderRadius: '4px', background: 'var(--primary)' }} />
          </div>


        </div>
      </div>
    );
  }

  const showNav = user && onboardingComplete && !showCreateModal &&
    (location.pathname === '/home' || location.pathname === '/activity' || location.pathname === '/health' || location.pathname === '/upload' || location.pathname.startsWith('/profile') || location.pathname.startsWith('/user/'));

  return (
    <div className="app-shell" style={{ 
      maxWidth: location.pathname === '/' ? '100%' : '440px', 
      margin: '0 auto', 
      background: 'white', 
      minHeight: '100vh', 
      position: 'relative',
      boxShadow: location.pathname === '/' ? 'none' : '0 10px 50px rgba(0,0,0,0.1)'
    }}>
      <Toaster position="top-center" />
      <DailyRewardModal
        isOpen={showDailyModal}
        onClose={() => setShowDailyModal(false)}
        reward={rewardData}
      />
      <div className="content">
        <Routes>
          <Route path="/" element={Capacitor.isNativePlatform() ? <Navigate to="/onboarding" /> : <LandingPage />} />
          <Route path="/home" element={
            !user ? <Navigate to="/onboarding" /> :
              !onboardingComplete ? <Navigate to="/onboarding" /> :
                <FeedScreen onReset={handleReset} petData={petData} unreadCount={unreadCount} setShowNotifications={setShowNotifications} setShowCreateModal={setShowCreateModal} />
          } />
          <Route path="/onboarding" element={
            (user && onboardingComplete) ? <Navigate to="/home" /> : <Onboarding onComplete={() => checkOnboardingStatus(auth.currentUser)} />
          } />
          <Route path="/upload" element={user && onboardingComplete ? <UploadScreen petName={petData?.name} petData={petData} /> : <Navigate to="/onboarding" />} />
          <Route path="/result" element={user && onboardingComplete ? <Result petData={petData} /> : <Navigate to="/onboarding" />} />
          <Route path="/activity" element={user && onboardingComplete ? <ActivityScreen petData={petData} /> : <Navigate to="/onboarding" />} />
          <Route path="/health" element={user && onboardingComplete ? <Health petData={petData} /> : <Navigate to="/onboarding" />} />
          <Route path="/profile" element={user && onboardingComplete ? <Profile petData={petData} onReset={handleReset} /> : <Navigate to="/onboarding" />} />
          <Route path="/user/:userId" element={
            user && onboardingComplete
              ? <UserProfileView />
              : <Navigate to="/onboarding" />
          } />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
        </Routes>
      </div>

      {showNav && (
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            position: 'fixed', bottom: 'calc(env(safe-area-inset-bottom, 0px) + 90px)', right: '24px', width: '60px', height: '60px',
            borderRadius: '30px', background: 'var(--primary)', color: 'var(--text)', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 20px rgba(0,0,0,0.25)', cursor: 'pointer', zIndex: 1500
          }}
        >
          <Plus size={32} />
        </button>
      )}
      {showNav && <NavBar petData={petData} />}

      {/* Notifications Bottom Sheet */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 4000, display: 'flex', alignItems: 'flex-end' }}
            onClick={() => setShowNotifications(false)}
          >
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              style={{
                background: 'white', width: '100%', maxWidth: '500px', margin: '0 auto',
                borderTopLeftRadius: '32px', borderTopRightRadius: '32px',
                padding: '32px 24px 48px', maxHeight: '80vh', overflowY: 'auto'
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: '900', margin: 0 }}>알림 보관함</h3>
                <X size={24} onClick={() => setShowNotifications(false)} cursor="pointer" />
              </div>

              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>
                  <Bell size={48} opacity={0.3} style={{ marginBottom: '16px' }} />
                  <p>새로운 소식이 아직 없어요</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {notifications.map(notif => (
                    <div
                      key={notif.id}
                      onClick={() => handleReadNotification(notif)}
                      style={{
                        padding: '16px', borderRadius: '20px',
                        background: notif.read ? '#FAFAFA' : 'var(--secondary)',
                        border: notif.read ? '1px solid #EEE' : '1px solid var(--shadow-strong-color)',
                        display: 'flex', gap: '12px', alignItems: 'start', position: 'relative'
                      }}
                    >
                      <div style={{ width: '10px', height: '10px', borderRadius: '5px', background: 'var(--primary)', marginTop: '4px', opacity: notif.read ? 0 : 1 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#333' }}>{notif.title}</div>
                        <div style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>{notif.message}</div>
                        <div style={{ fontSize: '11px', color: '#888', marginTop: '8px' }}>
                          {notif.createdAt?.seconds ? new Date(notif.createdAt.seconds * 1000).toLocaleString() : '방금 전'}
                        </div>
                      </div>
                      <Trash2 size={16} color="#888" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); clearNotification(notif.id); }} />
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCreateModal && (
          <CreatePostModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} petData={petData} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
