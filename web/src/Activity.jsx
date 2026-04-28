import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Play, Square, Trophy, MapPin, Flame, Award, Pause, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth, persistLog } from './firebase';
import { doc, getDoc, updateDoc, serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { toast } from 'react-hot-toast';

const Activity = ({ petData }) => {
  const navigate = useNavigate();
  const isDog = petData?.type === '강아지';
  
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeValue, setTimeValue] = useState(0); // in seconds
  const [distanceValue, setDistanceValue] = useState(0); // in km
  
  const [path, setPath] = useState([]); // [[lat, lng], ...]
  const mapInstance = useRef(null);
  const polylineInstance = useRef(null);
  const markerInstance = useRef(null);
  const watchId = useRef(null);

  // Initialize Map
  useEffect(() => {
    if (isDog && !mapInstance.current) {
      const initMap = () => {
        const L = window.L;
        if (!L || !document.getElementById('map')) return;

        mapInstance.current = L.map('map', {
          zoomControl: false,
          attributionControl: false
        }).setView([37.5665, 126.9780], 16);

        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19
        }).addTo(mapInstance.current);

        polylineInstance.current = L.polyline([], {
          color: 'var(--primary)',
          weight: 6,
          opacity: 0.8,
          lineJoin: 'round'
        }).addTo(mapInstance.current);
      };

      // Small delay to ensure DOM is ready
      const timer = setTimeout(initMap, 100);
      return () => clearTimeout(timer);
    }
  }, [isDog]);

  // Initial Location Fetch when Map is Loaded
  useEffect(() => {
    if (isDog && !isActive && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const newPos = [latitude, longitude];
          const L = window.L;
          if (L && mapInstance.current && !markerInstance.current) {
            const dogIcon = L.divIcon({
              html: '<div style="background: var(--primary); width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 10px rgba(0,0,0,0.3);"></div>',
              className: 'custom-div-icon',
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            });
            markerInstance.current = L.marker(newPos, { icon: dogIcon }).addTo(mapInstance.current);
            mapInstance.current.setView(newPos, 17);
          }
        },
        (err) => console.error("Initial GPS Error:", err),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }
  }, [isDog, isActive]);

  // GPS Tracking during Activity
  useEffect(() => {
    if (isActive && !isPaused && isDog) {
      if ("geolocation" in navigator) {
        watchId.current = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const newPos = [latitude, longitude];
            const L = window.L;
            if (!L) return;

            // Immediately update marker and pan Map
            if (mapInstance.current) {
              if (!markerInstance.current) {
                const dogIcon = L.divIcon({
                  html: '<div style="background: var(--primary); width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 10px rgba(0,0,0,0.3);"></div>',
                  className: 'custom-div-icon',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                });
                markerInstance.current = L.marker(newPos, { icon: dogIcon }).addTo(mapInstance.current);
                mapInstance.current.setView(newPos, 17);
              } else {
                markerInstance.current.setLatLng(newPos);
                mapInstance.current.panTo(newPos);
              }
            }

            setPath((prev) => {
              const lastPos = prev[prev.length - 1];
              if (lastPos) {
                const dist = L.latLng(lastPos[0], lastPos[1]).distanceTo(L.latLng(latitude, longitude));
                // Only register if distance is practical (> 1.5 meters to exclude tiny GPS jitters, but responsive enough for walking)
                if (dist > 1.5) { 
                  setDistanceValue((d) => d + (dist / 1000));
                  const newPath = [...prev, newPos];
                  if (polylineInstance.current) {
                    polylineInstance.current.setLatLngs(newPath);
                  }
                  return newPath; // Return new array to trigger state update
                }
                return prev;
              } else {
                return [newPos];
              }
            });
          },
          (err) => console.error("GPS Tracking Error:", err),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
    } else {
      if (watchId.current) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    }
    return () => {
      if (watchId.current) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }
    };
  }, [isActive, isPaused, isDog]);

  const timerRef = useRef(null);

  useEffect(() => {
    if (isActive && !isPaused) {
      timerRef.current = setInterval(() => {
        setTimeValue((prev) => prev + 1);
        // Remove random distance increment for dog, now handled by GPS
        if (!isDog) {
          // Keep mock for cat if needed, but cat uses timer for calories anyway
        }
      }, 1000);
    } else if (!isActive && timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, isPaused, isDog]);

  const toggleActivity = () => {
    if (isActive) {
      setIsPaused(!isPaused);
    } else {
      setIsActive(true);
      setIsPaused(false);
      // Start location tracking or reset distance if it's a fresh start
      if (timeValue === 0) {
        setDistanceValue(0);
        setPath([]);
      }
    }
  };

  const finishActivity = async () => {
    setIsActive(false);
    setIsPaused(false);
    if (window.confirm("지금까지의 활동을 기록할까요?")) {
      try {
        if (auth.currentUser) {
          const userRef = doc(db, 'users', auth.currentUser.uid);
          const uSnap = await getDoc(userRef);
          if (uSnap.exists()) {
            const data = uSnap.data();
            const earnedXP = isDog ? Math.max(10, Math.floor(distanceValue * 100)) : Math.floor(timeValue / 6) * 10;
            const newXP = (data.xp || 0) + (earnedXP || 10);
            const newLevel = Math.floor(newXP / 100) + 1;
            
            await updateDoc(userRef, {
              xp: newXP,
              level: newLevel,
              lastActive: serverTimestamp()
            });
            alert(`수고하셨습니다! ✨\n마음 에너지 ${earnedXP || 10} XP를 획득했어요!`);

            if (window.confirm("오늘의 활동을 피드에 공유하시겠습니까?")) {
              const postData = {
                userId: auth.currentUser.uid,
                petName: data.name || '우리 아이',
                userProfileImage: data.profileImage || '',
                postType: 'general',
                content: `${isDog ? '산책' : '사냥놀이'} 완료! 🐾\n${isDog ? `이동 거리: ${distanceValue.toFixed(2)}km\n` : ''}소요 시간: ${formatTime(timeValue)}\n소모 칼로리: ${isDog ? (distanceValue * petWeight * 1.2).toFixed(1) : ((timeValue / 60) * petWeight * 0.1).toFixed(1)} kcal`,
                imageUrl: data.profileImage || 'https://via.placeholder.com/400x400?text=Activity',
                createdAt: serverTimestamp(),
                likesCount: 0,
                likes: [],
                commentsCount: 0,
                isPublic: true,
                type: 'image'
              };
              await addDoc(collection(db, 'posts'), postData);
              toast.success("피드에 공유되었습니다!");
            }
          }
        }
      } catch (e) {
        persistLog("Error saving activity:", e);
        toast.error("기록 저장 중 오류가 발생했습니다.");
      }
      setTimeValue(0);
      setDistanceValue(0);
      setPath([]);
      if (polylineInstance.current) polylineInstance.current.setLatLngs([]);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Convert weight to number, default to 5kg if not provided
  const petWeight = parseFloat(petData?.weight) || 5;

  const caloriesBurned = isDog 
    ? (distanceValue * petWeight * 1.2).toFixed(1)
    : ((timeValue / 60) * petWeight * 0.1).toFixed(1);

  const completionRate = Math.min(100, Math.floor((isDog ? distanceValue / 3 : timeValue / 900) * 100));

  return (
    <div className="fade-in-up" style={{ 
      minHeight: '100vh', 
      background: isDog ? '#FFF' : 'linear-gradient(180deg, #FFFFFF 0%, #FAFAFA 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      {/* Map Container for Dogs */}
      {isDog && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '60vh', zIndex: 0 }}>
          <div id="map" style={{ width: '100%', height: '100%', filter: 'contrast(1.05) saturate(1.1)' }} />
          {/* Gradient Overlay */}
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '120px', background: 'linear-gradient(to bottom, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 100%)', pointerEvents: 'none', zIndex: 2 }} />
        </div>
      )}


      {/* Header */}
      <header style={{ 
        display: 'flex', alignItems: 'center', justifyContent: 'center', 
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 20px)', position: 'relative',
        zIndex: 10, background: isDog ? 'none' : 'transparent',
        textShadow: isDog ? '0 1px 4px rgba(255,255,255,0.8)' : 'none'
      }}>
        <button 
          onClick={() => navigate(-1)} 
          style={{ position: 'absolute', left: '16px', background: isDog ? 'rgba(255,255,255,0.8)' : 'none', border: 'none', cursor: 'pointer', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
        >
          <ChevronLeft size={28} color="var(--text)" />
        </button>
        <h2 style={{ fontSize: '18px', fontWeight: '900', margin: 0, background: isDog ? 'rgba(255,255,255,0.8)' : 'none', padding: '6px 16px', borderRadius: '20px', backdropFilter: 'blur(4px)' }}>
          {isDog ? '오늘의 산책 🌿' : '오늘의 사냥 🎣'}
        </h2>
      </header>

      {/* Content Area */}
      <div style={{ 
        position: 'relative', zIndex: 1, 
        padding: '0px 24px 100px',
        marginTop: isDog ? '40vh' : '20px'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          {!isDog && (
            <p style={{ fontSize: '15px', color: '#666', marginBottom: '8px', fontWeight: '600' }}>
              {`${petData?.name || '아이'}의 사냥 본능을 깨워주세요!`}
            </p>
          )}
          
          {/* Main Display */}
          <div style={{ 
            margin: '0 auto', width: isDog ? '180px' : '220px', height: isDog ? '180px' : '220px', borderRadius: '50%', 
            background: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            boxShadow: isActive && !isPaused ? '0 0 0 15px rgba(212, 184, 149, 0.1), 0 0 0 30px rgba(212, 184, 149, 0.05)' : '0 10px 40px rgba(0,0,0,0.1)',
            border: `4px solid ${isActive && !isPaused ? 'var(--primary)' : '#F0F0F0'}`,
            transition: 'all 0.5s ease', position: 'relative'
          }}>
            {isActive && !isPaused && (
              <motion.div 
                animate={{ scale: [1, 1.1, 1] }} 
                transition={{ repeat: Infinity, duration: 2 }}
                style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'var(--primary)', opacity: 0.05, zIndex: 0 }}
              />
            )}
            
            <h1 style={{ fontSize: isDog ? '40px' : '48px', fontWeight: '900', color: 'var(--text)', fontVariantNumeric: 'tabular-nums', zIndex: 1, margin: 0, letterSpacing: '-1px' }}>
              {isDog ? `${distanceValue.toFixed(2)}` : formatTime(timeValue)}
              <span style={{ fontSize: '18px', marginLeft: '4px', color: '#AAA', fontWeight: 'bold' }}>
                {isDog ? 'km' : ''}
              </span>
            </h1>
            {isDog && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text)', marginTop: '4px', zIndex: 1, fontWeight: 'bold', background: '#FFF9FC', padding: '4px 12px', borderRadius: '12px' }}>
                <Clock size={14} />
                <span>{formatTime(timeValue)}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ 
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '40px' 
        }}>
          <div className="premium-card" style={{ background: '#FFF', borderRadius: '24px', padding: '20px 16px', textAlign: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '20px', background: '#FFF0F0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
              <Flame size={20} color="#FF6B6B" />
            </div>
            <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>칼로리 소모</div>
            <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text)' }}>
              {caloriesBurned} <span style={{ fontSize: '12px', color: '#AAA' }}>kcal</span>
            </div>
          </div>
          <div className="premium-card" style={{ background: '#FFF', borderRadius: '24px', padding: '20px 16px', textAlign: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '20px', background: isDog ? '#E0F8F5' : '#FFF9E6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px' }}>
              {isDog ? <MapPin size={20} color="#4ECDC4" /> : <Award size={20} color="#FFD93D" />}
            </div>
            <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>
              {isDog ? '오늘의 목표' : '사냥 성공률'}
            </div>
            <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text)' }}>
              {completionRate}<span style={{ fontSize: '12px', color: '#AAA' }}>%</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', alignItems: 'center' }}>
          {isActive ? (
            <>
              <button 
                onClick={finishActivity}
                style={{
                  width: '64px', height: '64px', borderRadius: '32px', border: 'none',
                  background: '#FFF', color: '#333',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.1)', transition: 'transform 0.2s'
                }}
              >
                <Square size={24} fill="#666" color="#666" />
              </button>
              <button 
                onClick={toggleActivity}
                className="premium-btn shadow-strong gradient-bg"
                style={{
                  flex: 1, height: '72px', borderRadius: '36px',
                  fontSize: '20px', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
              >
                {isPaused ? (
                  <><Play fill="white" size={24} /> 계속하기</>
                ) : (
                  <><Pause fill="white" size={24} /> 일시정지</>
                )}
              </button>
            </>
          ) : (
            <button 
              onClick={toggleActivity}
              className="premium-btn shadow-strong gradient-bg"
              style={{
                width: '100%', maxWidth: '320px', height: '80px', borderRadius: '40px',
                fontSize: '22px', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
                animation: 'pulse 2s infinite'
              }}
            >
              <Play fill="white" size={28} />
              {timeValue > 0 ? '이어서 하기' : '시작하기'}
            </button>
          )}
        </div>
      </div>

      <style>{`
        .tabular-nums { font-variant-numeric: tabular-nums; }
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(212, 184, 149, 0.4); }
          70% { box-shadow: 0 0 0 20px rgba(212, 184, 149, 0); }
          100% { box-shadow: 0 0 0 0 rgba(212, 184, 149, 0); }
        }
      `}</style>
    </div>
  );
};

export default Activity;
