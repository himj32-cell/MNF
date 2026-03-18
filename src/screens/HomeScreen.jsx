import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Image, Dimensions, TouchableOpacity, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { COLORS, SPACING, SHADOW, RADIUS } from '../constants/theme';
import { db, auth } from '../config/firebase';
import { collection, query, orderBy, getDocs, doc, updateDoc, increment, arrayUnion, arrayRemove, addDoc, serverTimestamp, onSnapshot, getDoc } from 'firebase/firestore';
import { Video } from 'expo-av';
import { Heart, MessageCircle, Share2, Send, X, Sparkles } from 'lucide-react-native';
import { formatTimeAgo } from '../utils/timeAgo';
import BichonLoader from '../components/BichonLoader';

const BICHON_ICON = require('../../assets/bichon-icon.png');

const { width } = Dimensions.get('window');

const CommentModal = ({ visible, onClose, postId, currentUserId, userData }) => {
    const [commentText, setCommentText] = useState('');
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!visible || !postId) return;
        const q = query(collection(db, 'posts', postId, 'comments'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });
        return () => unsubscribe();
    }, [visible, postId]);

    const handleSendComment = async () => {
        if (!commentText.trim()) return;
        setLoading(true);
        try {
            await addDoc(collection(db, 'posts', postId, 'comments'), {
                userId: currentUserId,
                userName: userData?.petInfo?.name || '우다다 친구',
                userImage: userData?.petInfo?.profileImage || null,
                text: commentText.trim(),
                createdAt: serverTimestamp(),
                likes: 0,
                likedBy: []
            });
            await updateDoc(doc(db, 'posts', postId), { commentCount: increment(1) });
            setCommentText('');
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true}>
            <View style={styles.modalOverlay}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>댓글</Text>
                        <TouchableOpacity onPress={onClose}><X size={24} color={COLORS.text} /></TouchableOpacity>
                    </View>
                    <ScrollView style={styles.commentsList}>
                        {comments.map(comment => (
                            <View key={comment.id} style={styles.commentItem}>
                                <Image source={comment.userImage ? { uri: comment.userImage } : BICHON_ICON} style={styles.commentAvatar} />
                                <View style={styles.commentTextContainer}>
                                    <View style={styles.commentTextRow}>
                                        <Text style={styles.commentUserName}>{comment.userName}</Text>
                                        <Text style={styles.commentText}>{comment.text}</Text>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                    <View style={styles.inputContainer}>
                        <TextInput style={styles.commentInput} placeholder="댓글 달기..." value={commentText} onChangeText={setCommentText} multiline />
                        <TouchableOpacity onPress={handleSendComment} disabled={loading}>
                            {loading ? <BichonLoader size={30} /> : <Send size={24} color={COLORS.primary} />}
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
};

const PostCard = ({ item, currentUserId, onLikeToggle, onOpenComments, onProfilePress }) => {
  const isLiked = item.likedBy?.includes(currentUserId);

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <TouchableOpacity style={styles.userInfo} onPress={() => onProfilePress(item.userId)}>
          <Image source={item.userImage ? { uri: item.userImage } : BICHON_ICON} style={styles.avatar} />
          <Text style={styles.userName}>{item.userName || '집사'}</Text>
        </TouchableOpacity>
        <Text style={styles.timeStamp}>{formatTimeAgo(item.createdAt)}</Text>
      </View>

      {/* Media: 1:1 with letterbox (contain) */}
      <View style={styles.mediaContainer}>
        <Video
          source={{ uri: item.videoUrl }}
          style={styles.media}
          useNativeControls={false}
          resizeMode="contain"
          isLooping
          shouldPlay={true}
          isMuted={true}
          posterSource={{ uri: item.imageUrl }}
          usePoster={true}
          posterStyle={{ resizeMode: 'contain' }}
        />
      </View>

      {/* Translation Result: Moved below video, not overlapping */}
      <View style={styles.translationBox}>
        <View style={styles.aiBadge}>
            <Sparkles size={14} color={COLORS.primary} />
            <Text style={styles.aiLabel}>아이의 속마음</Text>
        </View>
        <Text style={styles.translationText}>"{item.translation}"</Text>
        <Text style={styles.actionText}>{item.action}</Text>
      </View>

      {/* Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.actionIcon} onPress={() => onLikeToggle(item.id, item.userId, isLiked)}>
          <Heart size={26} color={isLiked ? COLORS.primary : COLORS.text} fill={isLiked ? COLORS.primary : 'none'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionIcon} onPress={() => onOpenComments(item.id)}>
          <MessageCircle size={26} color={COLORS.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionIcon}>
          <Share2 size={26} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.infoSection}>
        <Text style={styles.likesText}>좋아요 {item.likes || 0}개</Text>
        {item.content && (
            <Text style={styles.caption}>
                <Text style={styles.boldUserName}>{item.userName} </Text>
                {item.content}
            </Text>
        )}
        <TouchableOpacity onPress={() => onOpenComments(item.id)}>
            <Text style={styles.viewComments}>댓글 {item.commentCount || 0}개 모두 보기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function HomeScreen({ navigation }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  
  const currentUserId = auth.currentUser?.uid;

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const allPosts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), likedBy: doc.data().likedBy || [] }));
      // Filter out private posts (except if they are missing the field, treat as public)
      setPosts(allPosts.filter(p => p.isPrivate !== true));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
    if (currentUserId) {
        getDoc(doc(db, 'users', currentUserId)).then(snap => snap.exists() && setUserData(snap.data()));
    }
  }, [fetchPosts, currentUserId]);

  const handleProfilePress = (userId) => {
    navigation.navigate('Profile', { userId: userId });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}><Text style={styles.headerTitle}>우다다</Text></View>
      <FlatList
        data={posts}
        renderItem={({ item }) => (
            <PostCard 
                item={item} 
                currentUserId={currentUserId} 
                onLikeToggle={async (id, owner, liked) => {
                    const postRef = doc(db, 'posts', id);
                    await updateDoc(postRef, { likes: increment(liked ? -1 : 1), likedBy: liked ? arrayRemove(currentUserId) : arrayUnion(currentUserId) });
                    fetchPosts();
                }} 
                onOpenComments={(id) => { setSelectedPostId(id); setCommentModalVisible(true); }}
                onProfilePress={handleProfilePress}
            />
        )}
        keyExtractor={item => item.id}
        onRefresh={fetchPosts}
        refreshing={loading}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
      <CommentModal visible={commentModalVisible} onClose={() => setCommentModalVisible(false)} postId={selectedPostId} currentUserId={currentUserId} userData={userData} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingTop: 60, paddingHorizontal: SPACING.m, paddingBottom: SPACING.s, borderBottomWidth: 0.5, borderBottomColor: '#DBDBDB', backgroundColor: '#FFF' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.primary },
  card: { backgroundColor: '#FFF', marginBottom: SPACING.xl },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: SPACING.m },
  userInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 32, height: 32, borderRadius: 16, marginRight: SPACING.s },
  userName: { fontWeight: 'bold', fontSize: 14 },
  timeStamp: { color: COLORS.textSecondary, fontSize: 12 },
  mediaContainer: { width: width, height: width, backgroundColor: '#000' },
  media: { width: '100%', height: '100%' },
  translationBox: {
    padding: SPACING.m,
    backgroundColor: '#F9F9F9',
    marginHorizontal: SPACING.m,
    marginTop: SPACING.s,
    borderRadius: RADIUS.m,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  aiBadge: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  aiLabel: { fontSize: 11, fontWeight: 'bold', color: COLORS.primary, marginLeft: 4 },
  translationText: { fontSize: 17, fontWeight: 'bold', color: COLORS.text, marginBottom: 2 },
  actionText: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic' },
  actionRow: { flexDirection: 'row', padding: SPACING.m, paddingBottom: 0 },
  actionIcon: { marginRight: SPACING.m },
  infoSection: { paddingHorizontal: SPACING.m, paddingTop: 8 },
  likesText: { fontWeight: 'bold', marginBottom: 4, color: COLORS.text },
  caption: { lineHeight: 18, color: COLORS.text },
  boldUserName: { fontWeight: 'bold' },
  viewComments: { color: COLORS.textSecondary, marginTop: 4, fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', height: '80%', borderTopLeftRadius: RADIUS.l, borderTopRightRadius: RADIUS.l },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: SPACING.m, borderBottomWidth: 0.5, borderBottomColor: '#DBDBDB' },
  modalTitle: { fontWeight: 'bold' },
  commentsList: { flex: 1, padding: SPACING.m },
  commentItem: { flexDirection: 'row', marginBottom: SPACING.m },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, marginRight: SPACING.s },
  commentTextContainer: { flex: 1 },
  commentTextRow: { flexDirection: 'row', flexWrap: 'wrap' },
  commentUserName: { fontWeight: 'bold', marginRight: 6 },
  commentText: { fontSize: 13 },
  inputContainer: { flexDirection: 'row', padding: SPACING.m, borderTopWidth: 0.5, borderTopColor: '#DBDBDB' },
  commentInput: { flex: 1, backgroundColor: '#F0F0F0', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, marginRight: 10 }
});
