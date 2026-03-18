import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Image, SafeAreaView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { Camera, Check, X, ChevronRight } from 'lucide-react-native';
import BichonLoader from '../components/BichonLoader';

const BICHON_ICON = require('../../assets/bichon-icon.png');
import * as ImagePicker from 'expo-image-picker';
import { db, auth, storage } from '../config/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const BREEDS = [
  "말티즈", "푸들", "포메라니안", "치와와", "시바견", 
  "진돗개", "골든 리트리버", "비숑 프리제", "웰시 코기", "요크셔 테리어", 
  "닥스훈트", "프렌치 불독", "코리안 숏헤어", "페르시안", "러시안 블루", 
  "샴", "먼치킨", "스코티시 폴드", "뱅갈", "직접 입력"
];

const TRAITS = [
    '활발함', '소심함', '사교적', '독립적', '호기심 많음', 
    '식탐 왕', '잠만보', '장난꾸러기', '애교쟁이', '목소리 큼', 
    '경계심 강함', '겁쟁이', '산책 마니아', '집돌이/집순이', '터치 좋아함', 
    '낯가림', '질투쟁이', '똑똑함', '점잖음', '천하방축'
];

export default function EditProfileScreen({ navigation }) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [petInfo, setPetInfo] = useState({
        name: '',
        breed: '',
        age: '',
        traits: [],
        profileImage: null
    });
    const [customBreed, setCustomBreed] = useState('');
    const [showBreedPicker, setShowBreedPicker] = useState(false);

    useEffect(() => {
        const fetchUserData = async () => {
            if (!auth.currentUser) return;
            try {
                const docSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                if (docSnap.exists()) {
                    const data = docSnap.data().petInfo;
                    setPetInfo({
                        ...data,
                        traits: data.traits || []
                    });
                    if (!BREEDS.includes(data.breed) && data.breed) {
                        setCustomBreed(data.breed);
                        setPetInfo(prev => ({ ...prev, breed: '직접 입력' }));
                    }
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchUserData();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setPetInfo({ ...petInfo, profileImage: result.assets[0].uri });
        }
    };

    const toggleTrait = (trait) => {
        const newTraits = petInfo.traits.includes(trait)
            ? petInfo.traits.filter(t => t !== trait)
            : [...petInfo.traits, trait];
        setPetInfo({ ...petInfo, traits: newTraits });
    };

    const handleSave = async () => {
        if (!petInfo.name.trim()) return Alert.alert("이름 입력", "아이의 이름을 입력해주세요.");
        setSaving(true);
        try {
            const userId = auth.currentUser.uid;
            let finalImageUrl = petInfo.profileImage;

            // If it's a new local image, upload it
            if (petInfo.profileImage && petInfo.profileImage.startsWith('file://')) {
                const response = await fetch(petInfo.profileImage);
                const blob = await response.blob();
                const imageRef = ref(storage, `profiles/${userId}`);
                await uploadBytes(imageRef, blob);
                finalImageUrl = await getDownloadURL(imageRef);
            }

            const finalBreed = petInfo.breed === '직접 입력' ? customBreed : petInfo.breed;

            await updateDoc(doc(db, 'users', userId), {
                petInfo: {
                    ...petInfo,
                    breed: finalBreed,
                    profileImage: finalImageUrl
                }
            });

            Alert.alert("저장 완료", "아이의 정보가 수정되었습니다.");
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("오류", "정보를 저장하는 중에 문제가 발생했습니다.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <View style={styles.centered}><BichonLoader size={80} /></View>;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}><X size={24} color="#000"/></TouchableOpacity>
                <Text style={styles.headerTitle}>프로필 편집</Text>
                <TouchableOpacity onPress={handleSave} disabled={saving}>
                    {saving ? <BichonLoader size={24} /> : <Check size={24} color={COLORS.primary}/>}
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.imageEditSection}>
                    <TouchableOpacity onPress={pickImage}>
                        <Image source={petInfo.profileImage ? { uri: petInfo.profileImage } : BICHON_ICON} style={styles.profileImage} />
                        <View style={styles.cameraIconBadge}>
                            <Camera size={16} color="#FFF" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.editPhotoText}>사진 변경</Text>
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>이름</Text>
                    <TextInput 
                        style={styles.input} 
                        value={petInfo.name} 
                        onChangeText={(t) => setPetInfo({...petInfo, name: t})}
                        placeholder="아이의 이름"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>품종</Text>
                    <TouchableOpacity style={styles.pickerTrigger} onPress={() => setShowBreedPicker(!showBreedPicker)}>
                        <Text style={[styles.pickerValue, !petInfo.breed && {color: '#CCC'}]}>
                            {petInfo.breed === '직접 입력' ? (customBreed || '입력해주세요') : (petInfo.breed || '품종 선택')}
                        </Text>
                        <ChevronRight size={20} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                    
                    {showBreedPicker && (
                        <View style={styles.breedGrid}>
                            {BREEDS.map(b => (
                                <TouchableOpacity 
                                    key={b} 
                                    style={[styles.breedChip, petInfo.breed === b && styles.breedChipActive]}
                                    onPress={() => {
                                        setPetInfo({...petInfo, breed: b});
                                        if (b !== '직접 입력') setShowBreedPicker(false);
                                    }}
                                >
                                    <Text style={[styles.breedChipText, petInfo.breed === b && styles.breedChipTextActive]}>{b}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    {petInfo.breed === '직접 입력' && (
                        <TextInput 
                            style={[styles.input, {marginTop: 10}]} 
                            value={customBreed} 
                            onChangeText={setCustomBreed}
                            placeholder="품종 직접 입력"
                        />
                    )}
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>나이</Text>
                    <TextInput 
                        style={styles.input} 
                        value={petInfo.age?.toString()} 
                        onChangeText={(t) => setPetInfo({...petInfo, age: t})}
                        placeholder="나이 (숫자만)"
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>특징 & 성격</Text>
                    <View style={styles.traitGrid}>
                        {TRAITS.map(trait => (
                            <TouchableOpacity 
                                key={trait} 
                                style={[styles.traitChip, petInfo.traits.includes(trait) && styles.traitChipActive]}
                                onPress={() => toggleTrait(trait)}
                            >
                                <Text style={[styles.traitChipText, petInfo.traits.includes(trait) && styles.traitChipTextActive]}>{trait}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={{height: 100}} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFF' },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.m, paddingTop: 50, paddingBottom: 15, borderBottomWidth: 0.5, borderBottomColor: '#EEE' },
    headerTitle: { fontSize: 17, fontWeight: 'bold' },
    content: { flex: 1, padding: SPACING.m },
    imageEditSection: { alignItems: 'center', marginVertical: 30 },
    profileImage: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F0F0' },
    cameraIconBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: COLORS.primary, width: 30, height: 30, borderRadius: 15, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#FFF' },
    editPhotoText: { marginTop: 12, color: COLORS.primary, fontWeight: 'bold', fontSize: 14 },
    inputGroup: { marginBottom: 25 },
    label: { fontSize: 14, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
    input: { height: 50, borderBottomWidth: 1, borderBottomColor: '#EEE', fontSize: 16, color: COLORS.text },
    pickerTrigger: { height: 50, borderBottomWidth: 1, borderBottomColor: '#EEE', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    pickerValue: { fontSize: 16, color: COLORS.text },
    breedGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 15, backgroundColor: '#F9F9F9', padding: 10, borderRadius: RADIUS.m },
    breedChip: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFF', marginRight: 8, marginBottom: 8, borderWidth: 1, borderColor: '#EEE' },
    breedChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    breedChipText: { fontSize: 13, color: COLORS.textSecondary },
    breedChipTextActive: { color: '#FFF', fontWeight: 'bold' },
    traitGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
    traitChip: { paddingHorizontal: 15, paddingVertical: 10, borderRadius: 25, backgroundColor: '#F5F5F5', marginRight: 10, marginBottom: 10 },
    traitChipActive: { backgroundColor: COLORS.primary },
    traitChipText: { color: COLORS.textSecondary, fontSize: 13 },
    traitChipTextActive: { color: '#FFF', fontWeight: 'bold' }
});
