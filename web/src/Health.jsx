import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ChevronLeft, Scale, TrendingUp, TrendingDown, Plus, 
  Calendar, Info, AlertCircle, CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { db, auth, persistLog } from './firebase';
import { 
  collection, query, orderBy, onSnapshot, addDoc, 
  serverTimestamp, limit, getDocs, doc, updateDoc, Timestamp
} from 'firebase/firestore';

const Health = ({ petData }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [weightHistory, setWeightHistory] = useState([]);
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(() => {
    const today = new Date();
    // Use local time, format YYYY-MM-DD
    const offset = today.getTimezoneOffset() * 60000;
    return new Date(today.getTime() - offset).toISOString().split('T')[0];
  });
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [foodResult, setFoodResult] = useState(location.state?.foodResult || null);
  const [foodPreview, setFoodPreview] = useState(location.state?.foodPreview || null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const weightRef = collection(db, 'users', auth.currentUser.uid, 'weightHistory');
    const q = query(weightRef, orderBy('date', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        // Format date for chart
        displayDate: doc.data().date?.toDate ? 
          new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric' }).format(doc.data().date.toDate()) : 
          ''
      }));
      setWeightHistory(history);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddWeight = async () => {
    if (!newWeight || isNaN(newWeight)) return;
    
    setIsAdding(true);
    try {
      const weightVal = parseFloat(newWeight);
      const userRef = doc(db, 'users', auth.currentUser.uid);
      
      // 1. Add to history subcollection
      let recordDate = serverTimestamp();
      if (newDate) {
        // Parse the YYYY-MM-DD date and set it to noon to avoid timezone issues
        const [year, month, day] = newDate.split('-');
        recordDate = Timestamp.fromDate(new Date(year, month - 1, day, 12, 0, 0));
      }

      await addDoc(collection(db, 'users', auth.currentUser.uid, 'weightHistory'), {
        weight: weightVal,
        date: recordDate
      });

      // 2. Update current weight in main pet profile
      await updateDoc(userRef, {
        weight: weightVal
      });

      setNewWeight('');
      setIsAdding(false);
      alert('체중이 기록되었습니다! 🐾');
    } catch (e) {
      persistLog("Error adding weight:", e);
      setIsAdding(false);
    }
  };


  const isDog = petData?.type !== '고양이';
  const currentWeight = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1].weight : (petData?.weight || 0);
  const prevWeight = weightHistory.length > 1 ? weightHistory[weightHistory.length - 2].weight : currentWeight;
  const weightDiff = (currentWeight - prevWeight).toFixed(2);
  const isGain = weightDiff > 0;
  const isLoss = weightDiff < 0;

  // Chart Data preparation
  const chartData = weightHistory.map(item => ({
    name: item.displayDate,
    weight: item.weight
  })).slice(-10); // Show last 10 records

  return (
    <div className="fade-in-up" style={{ 
      minHeight: '100vh', background: '#F8F9FA', 
      paddingBottom: '100px', position: 'relative'
    }}>
      {/* Header */}
      <header style={{ 
        display: 'flex', alignItems: 'center', padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 24px 20px',
        background: 'white', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
          <ChevronLeft size={24} color="#333" />
        </button>
        <h2 style={{ fontSize: '18px', fontWeight: '900', margin: '0 auto 0 12px' }}>건강 관리 🩺</h2>
      </header>

      <div style={{ padding: '24px' }}>
        {/* Summary Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="premium-card" 
          style={{ background: 'white', borderRadius: '24px', padding: '24px', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}
        >
          <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: 'var(--primary)', opacity: 0.05, borderRadius: '0 0 0 100px' }} />
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: '#FFF4E5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Scale size={24} color="var(--primary)" />
            </div>
            <div>
              <div style={{ fontSize: '13px', color: '#888', fontWeight: 'bold' }}>현재 체중</div>
              <div style={{ fontSize: '24px', fontWeight: '900' }}>
                {currentWeight}<span style={{ fontSize: '14px', color: '#AAA', marginLeft: '4px' }}>kg</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '20px', borderTop: '1px solid #F0F0F0', paddingTop: '16px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', color: '#AAA', marginBottom: '4px' }}>지난 기록 대비</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: isGain ? '#FF6B6B' : isLoss ? '#4ECDC4' : '#888', fontWeight: '900' }}>
                {isGain ? <TrendingUp size={16} /> : isLoss ? <TrendingDown size={16} /> : null}
                {weightDiff === "0.00" ? '변화 없음' : `${Math.abs(weightDiff)} kg ${isGain ? '증가' : '감소'}`}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', color: '#AAA', marginBottom: '4px' }}>상태</div>
              <div style={{ color: '#555', fontWeight: 'bold', fontSize: '14px' }}>
                {weightHistory.length === 0 ? '기록을 시작해보세요 📝' : weightDiff === '0.00' ? '안정적이에요 ✨' : isGain ? '증가 추세 ⚠️' : '감소 추세 📉'}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Input Area */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '900', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            새로운 기록 추가 <Plus size={18} color="var(--primary)" />
          </h3>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <input 
              type="date" 
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              style={{
                width: '120px', height: '56px', borderRadius: '16px', border: '2px solid #EEE',
                padding: '0 12px', fontSize: '14px', fontWeight: 'bold', outline: 'none', color: '#555'
              }}
            />
            <div style={{ flex: 1, position: 'relative' }}>
              <input 
                type="number" 
                placeholder="현재 체중 입력"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                style={{ 
                  width: '100%', height: '56px', borderRadius: '16px', border: '2px solid #EEE',
                  padding: '0 40px 0 16px', fontSize: '16px', fontWeight: 'bold', outline: 'none'
                }}
              />
              <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontWeight: 'bold', color: '#AAA' }}>kg</span>
            </div>
            <button 
              onClick={handleAddWeight}
              disabled={isAdding || !newWeight}
              className="premium-btn gradient-bg"
              style={{ padding: '0 24px', height: '56px', borderRadius: '16px', fontSize: '15px', fontWeight: 'bold', minWidth: '80px' }}
            >
              {isAdding ? '...' : '기록'}
            </button>
          </div>
        </div>

        {/* Graph Section */}
        <div style={{ background: 'white', borderRadius: '24px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '900', margin: 0 }}>체중 변화 그래프</h3>
            <div style={{ fontSize: '12px', color: '#888', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} /> 최근 10회
            </div>
          </div>

          <div style={{ width: '100%', height: '220px', marginLeft: '-20px' }}>
            {weightHistory.length > 1 ? (
              <ResponsiveContainer width="110%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#AAA' }}
                    dy={10}
                  />
                  <YAxis 
                    hide={true} 
                    domain={['dataMin - 0.5', 'dataMax + 0.5']}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px' }}
                    itemStyle={{ fontWeight: 'bold', color: 'var(--primary)' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="var(--primary)" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorWeight)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ 
                height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                color: '#CCC', gap: '12px'
              }}>
                <Info size={32} />
                <p style={{ fontSize: '13px', margin: 0 }}>데이터가 쌓이면 그래프가 나타나요!</p>
              </div>
            )}
          </div>
        </div>


        {/* Health Tips */}
        <div style={{ background: '#FFF9E6', borderRadius: '20px', padding: '16px 20px', display: 'flex', gap: '12px' }}>
          <AlertCircle size={20} color="#FFD93D" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#5C4A33', marginBottom: '4px' }}>전문가의 조언</div>
            <p style={{ fontSize: '13px', color: '#7C6A53', margin: 0, lineHeight: '1.5', wordBreak: 'keep-all' }}>
              {isDog ? 
                '강아지의 체중은 관절 건강에 매우 중요합니다. 적정 체중을 유지하면 수명이 최대 2년까지 늘어날 수 있어요!' :
                '고양이는 비만이 되면 당뇨 위험이 높습니다. 사료 조절과 꾸준한 사냥 놀이로 체중을 관리해 주세요.'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Health;
