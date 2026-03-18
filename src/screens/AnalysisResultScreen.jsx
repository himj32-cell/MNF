import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Share, SafeAreaView, TextInput, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Video } from 'expo-av';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { Send, Home, MessageCircle, Sparkles, X } from 'lucide-react-native';
import { db, auth } from '../config/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment, getDoc } from 'firebase/firestore';

import BichonLoader from '../components/BichonLoader';

const BICHON_ICON = require('../../assets/bichon-icon.png');
const DEFAULT_IMAGE = BICHON_ICON;
// Removed 'strange' retriever image placeholder.

export default function AnalysisResultScreen({ route, navigation }) {
    const { translation, action, videoUrl, imageUrl, petInfo } = route.params || {};
    const [description, setDescription] = useState('');
    const [isPosting, setIsPosting] = useState(false);

    const handleShareExternal = async () => {
        try {
            await Share.share({
                message: `우리 ${petInfo?.name}가 하는 말을 "우다다"가 분석해줬어요! \n"${translation}" \n행동: ${action}`,
                url: videoUrl,
            });
        } catch (error) {
            console.error(error);
        }
    };

    const handlePostToFeed = async (isPrivate = false) => {
        if (isPosting) return;
        setIsPosting(true);

        try {
            const postData = {
                userId: auth.currentUser?.uid || 'anonymous',
                userName: petInfo?.name || '우다다 친구',
                userImage: petInfo?.profileImage || DEFAULT_IMAGE,
                videoUrl: videoUrl,
                imageUrl: imageUrl, 
                content: description,
                translation: translation,
                action: action,
                petName: petInfo?.name || '우다다 친구', 
                petBreed: petInfo?.breed || '믹스견',
                petTraits: petInfo?.traits || [],
                createdAt: serverTimestamp(),
                likes: 0,
                likedBy: [],
                commentCount: 0,
                type: 'video',
                isPrivate: isPrivate, // New Field
            };

            await addDoc(collection(db, 'posts'), postData);

            if (auth.currentUser) {
                const userRef = doc(db, 'users', auth.currentUser.uid);
                await updateDoc(userRef, { "stats.translationCount": increment(1) });
                
                const userSnap = await getDoc(userRef);
                const count = userSnap.data().stats?.translationCount || 0;
                let newRank = '브론즈';
                if (count >= 50) newRank = '골드';
                else if (count >= 10) newRank = '실버';
                await updateDoc(userRef, { "stats.rank": newRank });
            }

            Alert.alert(
                isPrivate ? "보관 완료" : "공유 완료", 
                isPrivate ? "나만의 추억보관함에 소중히 저장되었습니다." : "우다다 피드에 성공적으로 업로드되었습니다!"
            );
            navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        } catch (error) {
            console.error(error);
            Alert.alert("실패", "처리 중 오류가 발생했습니다.");
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <X size={24} color="#000"/>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>아이의 진심이 도착했어요</Text>
                    <View style={{width: 40}} />
                </View>

                <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Video Card: Enforce 1:1 and Letterbox */}
                    <View style={styles.videoCard}>
                        <Video
                            source={{ uri: videoUrl }}
                            style={styles.video}
                            useNativeControls
                            isLooping
                            shouldPlay
                            resizeMode="contain"
                        />
                    </View>

                    {/* Result Box: Below Video */}
                    <View style={styles.resultBox}>
                        <View style={styles.aiBadge}>
                            <Sparkles size={16} color={COLORS.primary} strokeWidth={3} />
                            <Text style={styles.aiLabel}>오늘의 속마음</Text>
                        </View>
                        <Text style={styles.translationText}>"{translation}"</Text>
                        <Text style={styles.actionText}>{action}</Text>
                    </View>

                    <View style={styles.inputSection}>
                        <Text style={styles.inputLabel}>아이와 어떤 추억을 남길까요?</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="분석 결과와 함께 기록하고 싶은 글을 적어보세요..."
                            placeholderTextColor={COLORS.textSecondary}
                            multiline
                            value={description}
                            onChangeText={setDescription}
                        />
                    </View>

                    <View style={styles.buttonContainer}>
                        {isPosting ? (
                            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 56 }}>
                                <BichonLoader size={40} />
                                <Text style={{ color: COLORS.primary, fontWeight: 'bold', marginTop: 5 }}>기록하는 중...</Text>
                            </View>
                        ) : (
                            <>
                                <TouchableOpacity 
                                    style={[styles.button, styles.privateButton]} 
                                    onPress={() => handlePostToFeed(true)}
                                    disabled={isPosting}
                                >
                                    <View style={styles.btnIconCircle}><Home size={18} color={COLORS.primary}/></View>
                                    <Text style={styles.privateButtonText}>보관함 저장</Text>
                                </TouchableOpacity>

                                <TouchableOpacity 
                                    style={[styles.button, styles.postButton]} 
                                    onPress={() => handlePostToFeed(false)}
                                    disabled={isPosting}
                                >
                                    <View style={styles.btnIconCircle}><Send size={18} color={COLORS.primary}/></View>
                                    <Text style={styles.postButtonText}>피드 공유</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>

                    <TouchableOpacity style={styles.externalShareBtn} onPress={handleShareExternal}>
                        <MessageCircle size={18} color="#3B1E1E" />
                        <Text style={styles.externalShareText}>카카오톡 외부 공유</Text>
                    </TouchableOpacity>
                    <View style={{ height: 100 }} />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.m, paddingTop: 50, paddingBottom: 15, borderBottomWidth: 0.5, borderBottomColor: '#EEE' },
    headerTitle: { fontSize: 17, fontWeight: 'bold' },
    backBtn: { width: 40, height: 40, justifyContent: 'center' },
    content: { flex: 1, padding: SPACING.m },
    videoCard: { width: '100%', aspectRatio: 1, backgroundColor: '#000', borderRadius: RADIUS.l, overflow: 'hidden', ...SHADOW.medium, marginBottom: SPACING.l },
    video: { width: '100%', height: '100%' },
    resultBox: { backgroundColor: '#F9F9F9', padding: SPACING.l, borderRadius: RADIUS.l, marginBottom: SPACING.l, borderLeftWidth: 5, borderLeftColor: COLORS.primary },
    aiBadge: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    aiLabel: { fontSize: 12, fontWeight: 'bold', color: COLORS.primary, marginLeft: 6 },
    translationText: { fontSize: 20, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
    actionText: { fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic' },
    inputSection: { marginBottom: SPACING.xl },
    inputLabel: { fontSize: 15, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
    input: { backgroundColor: '#F5F5F5', borderRadius: RADIUS.m, padding: SPACING.m, height: 120, textAlignVertical: 'top', fontSize: 15, color: COLORS.text },
    buttonContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.m },
    button: { flex: 0.48, height: 56, borderRadius: RADIUS.m, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', ...SHADOW.soft },
    privateButton: { backgroundColor: '#F0F0F0', borderWidth: 1, borderColor: '#EEE' },
    privateButtonText: { fontWeight: 'bold', color: COLORS.text, marginLeft: 8 },
    btnIconCircle: { backgroundColor: '#FFF', padding: 5, borderRadius: 10 },
    postButton: { backgroundColor: COLORS.primary },
    postButtonText: { fontWeight: 'bold', color: '#FFF', marginLeft: 8 },
    externalShareBtn: { height: 48, backgroundColor: '#FEE500', borderRadius: RADIUS.m, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: SPACING.s },
    externalShareText: { fontWeight: 'bold', color: '#3B1E1E', marginLeft: 8, fontSize: 14 }
});
