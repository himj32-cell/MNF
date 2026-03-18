import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, SafeAreaView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Video } from 'expo-av';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { Plus, Sparkle } from 'lucide-react-native';
import { getThumbnailAsync } from 'expo-video-thumbnails';
import { analyzePetVideo } from '../services/aiService';
import { storage, db, auth } from '../config/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import BichonLoader from '../components/BichonLoader';

const BICHON_ICON = require('../../assets/bichon-icon.png');
const DEFAULT_IMAGE = BICHON_ICON; 

export default function UploadScreen({ navigation }) {
    const [video, setVideo] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [petName, setPetName] = useState('아이');

    const pickVideo = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Videos,
            allowsEditing: true,
            // aspect: [1, 1], // Unfortunately video aspect is not widely supported in ImagePicker.
            quality: 1,
        });

        if (!result.canceled) {
            setVideo(result.assets[0]);
        }
    };

    const handleAnalyze = async () => {
        if (!video) return;
        
        setAnalyzing(true);
        try {
            // 0. Fetch LATEST pet info
            let petInfo = { type: '강아지', name: '우다다 친구', profileImage: null, breed: '믹스견', age: '?', traits: [] };
            if (auth.currentUser) {
                const docRef = doc(db, 'users', auth.currentUser.uid);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    petInfo = { ...petInfo, ...data.petInfo };
                    setPetName(petInfo.name);
                    
                    // Check last analysis date
                    const lastDate = data.lastAnalysisDate?.toDate();
                    if (lastDate) {
                        const today = new Date();
                        if (lastDate.toDateString() === today.toDateString()) {
                            setAnalyzing(false);
                            Alert.alert("하루 1회 제한", "아이의 속마음 읽기는 하루에 한 번만 가능합니다.\n내일 다시 아이의 진심을 들어보세요! 🐾");
                            return;
                        }
                    }
                }
            }

            // 1. Extract a thumbnail
            let thumbUri = DEFAULT_IMAGE;
            try {
                const { uri } = await getThumbnailAsync(video.uri, {
                    time: 100, // 0.1s is safer than 0ms for first frame
                });
                thumbUri = uri;
            } catch (thumbErr) {
                console.warn("Thumbnailing failed, using default:", thumbErr);
            }

            // 2. AI Analysis
            console.log("Calling AI Analysis...");
            const result = await analyzePetVideo(thumbUri, petInfo); 

            // Update last analysis date upon success
            if (auth.currentUser) {
                await updateDoc(doc(db, 'users', auth.currentUser.uid), {
                    lastAnalysisDate: serverTimestamp()
                });
            }

            // 3. Upload to Firebase (We upload now so posting is fast)
            setUploading(true);
            const videoResponse = await fetch(video.uri);
            const videoBlob = await videoResponse.blob();
            const videoRef = ref(storage, `videos/${auth.currentUser?.uid || 'anon'}_${Date.now()}.mp4`);
            await uploadBytes(videoRef, videoBlob);
            const downloadUrl = await getDownloadURL(videoRef);

            let thumbUrl = thumbUri;
            if (thumbUri && thumbUri !== '') {
                const thumbResponse = await fetch(thumbUri);
                const thumbBlob = await thumbResponse.blob();
                const thumbRef = ref(storage, `thumbnails/${auth.currentUser?.uid || 'anon'}_${Date.now()}.jpg`);
                await uploadBytes(thumbRef, thumbBlob);
                thumbUrl = await getDownloadURL(thumbRef);
            }

            // 4. Navigate to Result (Post creation moves to AnalysisResultScreen)
            navigation.navigate('AnalysisResult', { 
                translation: result.translation,
                action: result.action,
                videoUrl: downloadUrl,
                imageUrl: thumbUrl,
                petInfo: petInfo,
            });
            
            setVideo(null);
        } catch (error) {
            console.error("AI/Upload flow error:", error);
            Alert.alert("분석 실패", "AI가 영상을 확인하는 중에 문제가 발생했습니다.");
        } finally {
            setAnalyzing(false);
            setUploading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>속마음 확인할 영상 선택</Text>
            </View>

            <View style={styles.content}>
                {!video ? (
                    <TouchableOpacity style={styles.uploadBox} onPress={pickVideo}>
                        <View style={styles.iconCircle}>
                            <Plus size={40} color={COLORS.primary} />
                        </View>
                        <Text style={styles.uploadText}>영상 선택하기</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.videoPreviewContainer}>
                        <View style={styles.squareFrame}>
                            <Video
                                source={{ uri: video.uri }}
                                style={styles.videoPreview}
                                useNativeControls={true}
                                isLooping
                                resizeMode="contain" // Letterbox, no crop
                            />
                        </View>
                        <TouchableOpacity style={styles.changeButton} onPress={pickVideo}>
                            <Text style={styles.changeButtonText}>다른 영상 선택</Text>
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={[styles.analyzeButton, (analyzing || uploading) && {opacity: 0.7}]} 
                            onPress={handleAnalyze}
                            disabled={analyzing || uploading}
                        >
                            {analyzing || uploading ? (
                                <BichonLoader size={40} />
                            ) : (
                                <>
                                    <Sparkle size={20} color="#FFF" />
                                    <Text style={styles.analyzeButtonText}>아이의 속마음 읽어보기</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                )}

                {(analyzing || uploading) && (
                    <View style={styles.loadingOverlay}>
                        <BichonLoader size={100} />
                        <Text style={styles.loadingText}>
                            {uploading ? `${petName}의 목소리를 담는 중...` : `${petName}의 속마음을 소중히 읽고 있어요...`}
                        </Text>
                        <Text style={styles.loadingSubtext}>잠시만 기다려주세요, {petName}의 진심이 들려옵니다.</Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.white,
    },
    header: {
        padding: SPACING.m,
        paddingTop: 40,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    content: {
        flex: 1,
        padding: SPACING.m,
        justifyContent: 'center',
    },
    uploadBox: {
        height: 300,
        borderRadius: RADIUS.l,
        borderWidth: 2,
        borderColor: COLORS.primary,
        borderStyle: 'dashed',
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SPACING.xl,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F3E5F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SPACING.m,
    },
    uploadText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: SPACING.s,
    },
    uploadSubtext: {
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
    videoPreviewContainer: {
        flex: 1,
        alignItems: 'center',
        paddingTop: SPACING.l,
    },
    squareFrame: {
        width: '100%',
        aspectRatio: 1, // 1:1 Aspect Ratio
        borderRadius: RADIUS.l,
        overflow: 'hidden',
        backgroundColor: '#000',
        ...SHADOW.medium,
    },
    videoPreview: {
        width: '100%',
        height: '100%',
    },
    changeButton: {
        marginTop: SPACING.m,
        padding: SPACING.s,
    },
    changeButtonText: {
        color: COLORS.primary,
        fontWeight: '600',
    },
    analyzeButton: {
        position: 'absolute',
        bottom: 20,
        left: 0,
        right: 0,
        height: 60,
        backgroundColor: COLORS.primary,
        borderRadius: RADIUS.m,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOW.medium,
    },
    analyzeButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 18,
        marginLeft: SPACING.s,
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255,255,255,0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    loadingText: {
        marginTop: SPACING.m,
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.primary,
    },
    loadingSubtext: {
        marginTop: 8,
        fontSize: 12,
        color: COLORS.textSecondary,
    }
});
