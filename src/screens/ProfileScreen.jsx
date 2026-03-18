import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, Dimensions, Modal } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { Settings, PawPrint, Heart, Camera, Play, Trash2, X, UserPlus, UserCheck, ArrowLeft, MoreHorizontal, Lock } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { Video } from 'expo-av';

import { auth, db, storage } from '../config/firebase';
import { doc, getDoc, updateDoc, collection, query, where, orderBy, getDocs, deleteDoc, setDoc, increment } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import BichonLoader from '../components/BichonLoader';
import { signOut } from 'firebase/auth';
import { formatTimeAgo } from '../utils/timeAgo';

const { width } = Dimensions.get('window');

const BICHON_ICON = require('../../assets/bichon-icon.png');
const TopStat = ({ label, value }) => (
    <View style={styles.topStatItem}>
        <Text style={styles.topStatValue}>{value}</Text>
        <Text style={styles.topStatLabel}>{label}</Text>
    </View>
);

const DEFAULT_IMAGE = BICHON_ICON;

export default function ProfileScreen({ route, navigation }) {
  const { userId: paramUserId } = route.params || {};
  const isOwnProfile = !paramUserId || paramUserId === auth.currentUser?.uid;
  const targetUserId = paramUserId || auth.currentUser?.uid;

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [userData, setUserData] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const fetchProfileData = useCallback(async () => {
    if (!targetUserId) return;
    try {
      setLoading(true);
      const docRef = doc(db, 'users', targetUserId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) setUserData(docSnap.data());
      
      const q = query(collection(db, 'posts'), where('userId', '==', targetUserId));
      const querySnapshot = await getDocs(q);
      let posts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Filter Private Posts
      if (!isOwnProfile) {
          posts = posts.filter(p => p.isPrivate !== true);
      }

      // Sort in JS instead of Firestore to avoid composite index requirement
      posts.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setUserPosts(posts);

      if (!isOwnProfile && auth.currentUser) {
        const followSnap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'following', targetUserId));
        setIsFollowing(followSnap.exists());
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [targetUserId, isOwnProfile]);

  useFocusEffect(useCallback(() => { fetchProfileData(); }, [fetchProfileData]));

  const handleFollowToggle = async () => {
    if (!auth.currentUser) return;
    const currentUID = auth.currentUser.uid;
    const followRef = doc(db, 'users', currentUID, 'following', targetUserId);
    const followerRef = doc(db, 'users', targetUserId, 'followers', currentUID);
    const targetRef = doc(db, 'users', targetUserId);
    const currentRef = doc(db, 'users', currentUID);

    try {
      if (isFollowing) {
        await deleteDoc(followRef); await deleteDoc(followerRef);
        await updateDoc(targetRef, { "stats.followerCount": increment(-1) });
        await updateDoc(currentRef, { "stats.followingCount": increment(-1) });
        setIsFollowing(false);
      } else {
        await setDoc(followRef, { createdAt: new Date() }); await setDoc(followerRef, { createdAt: new Date() });
        await updateDoc(targetRef, { "stats.followerCount": increment(1) });
        await updateDoc(currentRef, { "stats.followingCount": increment(1) });
        setIsFollowing(true);
      }
      fetchProfileData();
    } catch (error) { console.error(error); }
  };

  if (loading && !userData) return <View style={styles.centered}><BichonLoader size={80} /></View>;

  const pet = userData?.petInfo || {};
  const stats = userData?.stats || { translationCount: 0, followerCount: 0, followingCount: 0, likesReceived: 0 };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {!isOwnProfile && <TouchableOpacity onPress={() => navigation.goBack()}><ArrowLeft size={24} color="#000"/></TouchableOpacity>}
        <Text style={styles.headerTitle}>{isOwnProfile ? '마이 페이지' : pet.name}</Text>
        <TouchableOpacity onPress={() => isOwnProfile ? signOut(auth) : null}>
            {isOwnProfile ? <Text style={styles.logoutText}>로그아웃</Text> : <MoreHorizontal size={24} color="#000"/>}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Header Block: Image Left, Stats Right */}
        <View style={styles.profileHeaderBlock}>
            <View style={styles.imageWrapper}>
                <Image source={pet.profileImage ? { uri: pet.profileImage } : BICHON_ICON} style={styles.mainAvatar} />
                {isOwnProfile && (
                    <TouchableOpacity style={styles.cameraIcon} onPress={() => Alert.alert("프로필 수정", "갤러리에서 사진을 골라주세요.")}>
                        <Camera size={14} color="#FFF" />
                    </TouchableOpacity>
                )}
            </View>
            <View style={styles.statsWrapper}>
                <View style={styles.topStatsRow}>
                    <TopStat label="게시물" value={userPosts.length} />
                    <TopStat label="팔로워" value={stats.followerCount || 0} />
                    <TopStat label="팔로잉" value={stats.followingCount || 0} />
                </View>
                {/* Action Button */}
                {isOwnProfile ? (
                    <TouchableOpacity style={styles.editProfileBtn} onPress={() => navigation.navigate('EditProfile')}>
                        <Text style={styles.editProfileBtnText}>프로필 편집</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity 
                        style={[styles.actionBtn, isFollowing && styles.followingActionBtn]} 
                        onPress={handleFollowToggle}
                    >
                        <Text style={[styles.actionBtnText, isFollowing && styles.followingActionBtnText]}>
                            {isFollowing ? '팔로잉' : '팔로우'}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>

        {/* Bio Section */}
        <View style={styles.bioSection}>
            <Text style={styles.bioName}>{pet.name}</Text>
            <Text style={styles.bioText}>{pet.breed} • {pet.age}살</Text>
            <View style={styles.likesBadge}>
                <Heart size={12} color={COLORS.primary} fill={COLORS.primary} />
                <Text style={styles.likesBadgeText}>받은 좋아요 {stats.likesReceived || 0}개</Text>
                <View style={{width: 10}} />
                <PawPrint size={12} color={COLORS.primary} />
                <Text style={styles.likesBadgeText}>번역 {stats.translationCount || 0}회</Text>
            </View>

            {pet.traits && pet.traits.length > 0 && (
                <View style={styles.traitBadgeContainer}>
                    {pet.traits.map((trait, idx) => (
                        <View key={idx} style={styles.traitBadgeItem}>
                            <Text style={styles.traitBadgeText}>#{trait}</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>

        <View style={styles.galleryContainer}>
            <View style={styles.galleryHeader}>
                <Text style={styles.galleryTitle}>추억 보관함</Text>
            </View>
            <View style={styles.gallery}>
                {userPosts.map(post => (
                    <TouchableOpacity key={post.id} style={styles.galleryItem} onPress={() => {setSelectedPost(post); setDetailVisible(true);}}>
                        <Image source={{ uri: post.imageUrl }} style={styles.galleryImage} />
                        <View style={styles.galleryTags}>
                            {post.isPrivate && <Lock size={12} color="#FFF" style={{marginRight: 4}} />}
                            {post.type === 'video' && <Play size={10} color="#FFF" fill="#FFF" />}
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
      </ScrollView>

      {/* Detail Modal */}
      <Modal visible={detailVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>기록 상세보기</Text>
                    <TouchableOpacity onPress={() => setDetailVisible(false)}><X size={26} color="#000"/></TouchableOpacity>
                  </View>
                  {selectedPost && (
                      <ScrollView style={{padding: SPACING.m}}>
                          <View style={styles.detailVideoFrame}>
                            <Video 
                                source={{ uri: selectedPost.videoUrl }} 
                                style={styles.detailVideo} 
                                useNativeControls 
                                shouldPlay 
                                isLooping 
                                resizeMode="contain" // Letterbox, no crop
                            />
                          </View>
                          <View style={styles.detailResultBox}>
                                <Text style={styles.detailTranslation}>"{selectedPost.translation}"</Text>
                                <Text style={styles.detailAction}>{selectedPost.action}</Text>
                          </View>
                          {selectedPost.content && <Text style={styles.detailDesc}>{selectedPost.content}</Text>}
                          {isOwnProfile && (
                              <TouchableOpacity style={styles.deleteBtn} onPress={async () => {
                                  await deleteDoc(doc(db, 'posts', selectedPost.id));
                                  setUserPosts(prev => prev.filter(p => p.id !== selectedPost.id));
                                  setDetailVisible(false);
                              }}>
                                  <Trash2 size={18} color={COLORS.error}/><Text style={{color: COLORS.error, marginLeft: 8, fontWeight: 'bold'}}>이 기록 삭제</Text>
                                </TouchableOpacity>
                          )}
                          <View style={{height: 40}} />
                      </ScrollView>
                  )}
              </View>
          </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.m, paddingTop: 50, height: 100, borderBottomWidth: 0.5, borderBottomColor: '#F0F0F0' },
  headerTitle: { fontSize: 16, fontWeight: 'bold' },
  logoutText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  content: { padding: SPACING.m },
  profileHeaderBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.m },
  imageWrapper: { position: 'relative' },
  mainAvatar: { width: 86, height: 86, borderRadius: 43, backgroundColor: '#F0F0F0', borderWidth: 1, borderColor: '#EEE' },
  cameraIcon: { position: 'absolute', bottom: 0, right: 0, backgroundColor: COLORS.primary, width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center', borderSize: 2, borderColor: '#FFF' },
  statsWrapper: { flex: 1, marginLeft: 20 },
  topStatsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 12 },
  topStatItem: { alignItems: 'center' },
  topStatValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.text },
  topStatLabel: { fontSize: 12, color: COLORS.textSecondary },
  editProfileBtn: { backgroundColor: '#F0F0F0', height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  editProfileBtnText: { fontSize: 13, fontWeight: 'bold', color: COLORS.text },
  actionBtn: { backgroundColor: COLORS.primary, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  actionBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  followingActionBtn: { backgroundColor: '#F0F0F0' },
  followingActionBtnText: { color: COLORS.text },
  bioSection: { marginBottom: SPACING.l },
  bioName: { fontSize: 15, fontWeight: 'bold', marginBottom: 2 },
  bioText: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  likesBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF0F5', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  likesBadgeText: { fontSize: 11, color: COLORS.primary, fontWeight: 'bold', marginLeft: 4 },
  traitBadgeContainer: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  traitBadgeItem: { backgroundColor: '#F0F0F0', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, marginRight: 6, marginBottom: 6 },
  traitBadgeText: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '600' },
  galleryContainer: { borderTopWidth: 0.5, borderTopColor: '#EEE', paddingTop: SPACING.m },
  galleryHeader: { marginBottom: SPACING.m },
  galleryTitle: { fontSize: 14, fontWeight: 'bold' },
  gallery: { flexDirection: 'row', flexWrap: 'wrap' },
  galleryItem: { width: (width - SPACING.m*2 - 8)/3, aspectRatio: 1, marginRight: 4, marginBottom: 4, borderRadius: 0, overflow: 'hidden', backgroundColor: '#000' },
  galleryImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  galleryTags: { position: 'absolute', top: 5, right: 5, flexDirection: 'row', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', height: '85%', borderTopLeftRadius: RADIUS.l, borderTopRightRadius: RADIUS.l },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: SPACING.m, alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: '#EEE' },
  modalTitle: { fontWeight: 'bold' },
  detailVideoFrame: { width: width - SPACING.m*2, aspectRatio: 1, backgroundColor: '#000', borderRadius: RADIUS.m, overflow: 'hidden' },
  detailVideo: { flex: 1 },
  detailResultBox: { backgroundColor: '#F9F9F9', padding: 15, borderRadius: 12, marginVertical: 15, borderLeftWidth: 4, borderLeftColor: COLORS.primary },
  detailTranslation: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary, marginBottom: 4 },
  detailAction: { fontSize: 14, color: COLORS.textSecondary },
  detailDesc: { fontSize: 14, color: COLORS.text, lineHeight: 20 },
  deleteBtn: { flexDirection: 'row', justifyContent: 'center', marginTop: 30, paddingVertical: 15, backgroundColor: '#FFF5F5', borderRadius: 12 }
});
