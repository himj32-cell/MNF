import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, SafeAreaView, Image, ActivityIndicator, Alert } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { ArrowRight, PawPrint, Camera, Check, ChevronLeft } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import BichonLoader from '../components/BichonLoader';

const BICHON_ICON = require('../../assets/bichon-icon.png');

import { auth, db, storage } from '../config/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const DOG_BREEDS = [
  '말티즈', '푸들', '포메라니안', '믹스견', '진돗개', 
  '골든 리트리버', '비숑 프리제', '시바견', '웰시코기', '치와와', 
  '요크셔테리어', '시츄', '닥스훈트', '스피츠', '보더콜리', 
  '프렌치 불독', '이탈리안 그레이하운드', '코카 스파니엘', '파피용', '기타'
];

const CAT_BREEDS = [
  '코리안 숏헤어', '러시안 블루', '페르시안', '샴', '뱅갈', 
  '먼치킨', '스코티시 폴드', '브리티시 숏헤어', '아비시니안', '메인쿤', 
  '렉돌', '노르웨이 숲', '터키쉬 앙고라', '믹스', '페르시안 친칠라',
  '아메리칸 숏헤어', '코니시 렉스', '데본 렉스', '버만', '기타'
];

const TRAITS = [
    '활발함', '소심함', '사교적', '독립적', '호기심 많음', 
    '식탐 왕', '잠만보', '장난꾸러기', '애교쟁이', '목소리 큼', 
    '경계심 강함', '겁쟁이', '산책 마니아', '집돌이/집순이', '터치 좋아함', 
    '낯가림', '질투쟁이', '점잖음', '똑똑함', '천하방축'
];

const PetTypeButton = ({ title, selected, onPress }) => (
  <TouchableOpacity 
    style={[styles.typeButton, selected && styles.activeTypeButton]} 
    onPress={onPress}
  >
    <Text style={[styles.typeText, selected && styles.activeTypeText]}>{title}</Text>
  </TouchableOpacity>
);

const TraitBadge = ({ title, selected, onPress }) => (
    <TouchableOpacity 
      style={[styles.traitBadge, selected && styles.activeTraitBadge]} 
      onPress={onPress}
    >
      <Text style={[styles.traitText, selected && styles.activeTraitText]}>{title}</Text>
      {selected && <Check size={14} color="#FFF" style={{marginLeft: 4}} />}
    </TouchableOpacity>
);

export default function OnboardingSurvey({ onFinish }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [customBreed, setCustomBreed] = useState(false);
  const [petData, setPetData] = useState({
    type: '강아지',
    breed: '',
    age: '',
    name: '',
    traits: [],
    profileImage: null,
  });

  const pickImage = async () => {
    try {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.5,
        });

        if (!result.canceled) {
          setPetData({ ...petData, profileImage: result.assets[0].uri });
        }
    } catch (err) {
        console.error("Image pick error:", err);
        Alert.alert("오류", "이미지를 불러오는 중에 오류가 발생했습니다.");
    }
  };

  const toggleTrait = (trait) => {
    if (petData.traits.includes(trait)) {
      setPetData({ ...petData, traits: petData.traits.filter(t => t !== trait) });
    } else {
      setPetData({ ...petData, traits: [...petData.traits, trait] });
    }
  };

  const finishOnboarding = async () => {
    setLoading(true);
    try {
        setErrorText('');
        const user = auth.currentUser;
        if (!user) {
            setErrorText("로그인이 필요합니다.");
            setLoading(false);
            return;
        }

        const DEFAULT_IMAGE = BICHON_ICON;
        let finalImageUrl = DEFAULT_IMAGE;
        
        // Upload image if picked
        if (petData.profileImage) {
            try {
                const response = await fetch(petData.profileImage);
                const blob = await response.blob();
                // Append timestamp to avoid caching issues
                const storageRef = ref(storage, `profiles/${user.uid}_${Date.now()}`);
                await uploadBytes(storageRef, blob);
                finalImageUrl = await getDownloadURL(storageRef);
                console.log("Profile image uploaded successfully:", finalImageUrl);
            } catch (imgErr) {
                console.error("이미지 업로드 실패:", imgErr);
                // Fail-safe: continue with default image but notify developer
            }
        }
        
        // Save pet info to Firestore
        const userDocData = {
            petInfo: {
                name: petData.name || '우다다 친구',
                type: petData.type,
                breed: petData.breed || '믹스견',
                age: petData.age || '?',
                traits: petData.traits,
                profileImage: finalImageUrl
            },
            stats: {
                translationCount: 0,
                likesReceived: 0,
                rank: '브론즈'
            },
            onboardingComplete: true,
            updatedAt: new Date().toISOString()
        };

        await setDoc(doc(db, 'users', user.uid), userDocData, { merge: true });
        console.log("User doc saved successfully");
        
        onFinish();
    } catch (error) {
        console.error("온보딩 처리 중 오류 발생:", error);
        setErrorText("정보 저장 중 오류가 발생했습니다: " + error.message);
    } finally {
        setLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 3 && petData.breed === '') {
        setErrorText("품종을 선택해 주세요.");
        return;
    }
    if (step < 5) {
        setErrorText('');
        setStep(step + 1);
    }
    else finishOnboarding();
  };

  const prevStep = () => {
      if (step > 1) {
          setErrorText('');
          setStep(step - 1);
      }
  };

  const breeds = petData.type === '강아지' ? DOG_BREEDS : CAT_BREEDS;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
            {step > 1 && (
                <TouchableOpacity onPress={prevStep} style={styles.backBtn}>
                    <ChevronLeft size={24} color={COLORS.text} />
                </TouchableOpacity>
            )}
            <View style={styles.iconContainer}>
                <PawPrint size={step === 1 ? 64 : 40} color={COLORS.primary} strokeWidth={1.5} />
            </View>
            <View style={{width: 40}} />
        </View>

        <Text style={styles.title}>
            {step === 1 && "우다다에 오신 것을 환영합니다!"}
            {step === 2 && "기본 정보를 알려주세요"}
            {step === 3 && "품종이 무엇인가요?"}
            {step === 4 && "나이를 알려주세요"}
            {step === 5 && "아이의 성격을 선택해주세요"}
        </Text>
        <Text style={styles.subtitle}>
            {step === 1 && "우리 아이가 무슨 말을 하는지 알아볼까요?"}
            {step > 1 && "아이에게 딱 맞는 분석을 위해 필요해요."}
        </Text>

        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.label}>어떤 반려동물과 함께하시나요?</Text>
            <View style={styles.row}>
              <PetTypeButton 
                title="🐶 강아지" 
                selected={petData.type === '강아지'} 
                onPress={() => setPetData({...petData, type: '강아지', breed: ''})} 
              />
              <PetTypeButton 
                title="🐱 고양이" 
                selected={petData.type === '고양이'} 
                onPress={() => setPetData({...petData, type: '고양이', breed: ''})} 
              />
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.imagePickerContainer}>
                <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                    {petData.profileImage ? (
                        <Image source={{ uri: petData.profileImage }} style={styles.previewImage} />
                    ) : (
                        <View style={styles.cameraPlaceholder}>
                            <Camera size={32} color={COLORS.textSecondary} />
                            <Text style={styles.cameraLabel}>사진 추가</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>
            <Text style={styles.label}>아이의 이름</Text>
            <TextInput
              style={styles.input}
              placeholder="이름 입력"
              value={petData.name}
              onChangeText={(t) => setPetData({...petData, name: t})}
            />
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.breedsGrid}>
                {breeds.map(b => (
                    <TouchableOpacity 
                        key={b} 
                        style={[styles.breedBtn, petData.breed === b && styles.activeBreedBtn]}
                        onPress={() => {
                            if (b === '기타') {
                                setPetData({...petData, breed: ''});
                                setCustomBreed(true);
                            }
                            else {
                                setPetData({...petData, breed: b});
                                setCustomBreed(false);
                            }
                        }}
                    >
                        <Text style={[styles.breedText, petData.breed === b && styles.activeBreedText]}>{b}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            {(customBreed || (!breeds.includes(petData.breed) && petData.breed !== '')) && (
                <TextInput
                    style={[styles.input, {marginTop: SPACING.m}]}
                    placeholder="직접 입력"
                    value={petData.breed}
                    onChangeText={(t) => setPetData({...petData, breed: t})}
                    autoFocus
                />
            )}
          </View>
        )}

        {step === 4 && (
            <View style={styles.stepContainer}>
                <Text style={styles.label}>나이를 알려주세요 (예: 5)</Text>
                <TextInput
                    style={styles.input}
                    placeholder="나이 (숫자만 입력)"
                    keyboardType="numeric"
                    value={petData.age}
                    onChangeText={(t) => setPetData({...petData, age: t})}
                />
            </View>
        )}

        {step === 5 && (
          <View style={styles.stepContainer}>
            <View style={styles.traitsGrid}>
                {TRAITS.map(trait => (
                    <TraitBadge 
                        key={trait} 
                        title={trait} 
                        selected={petData.traits.includes(trait)}
                        onPress={() => toggleTrait(trait)}
                    />
                ))}
            </View>
          </View>
        )}

        {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

        <TouchableOpacity 
            style={[styles.nextButton, loading && {opacity: 0.7}]} 
            onPress={nextStep} 
            disabled={loading}
        >
          {loading ? <BichonLoader size={30} /> : (
              <>
                <Text style={styles.buttonText}>
                    {step === 5 ? "시작하기" : "다음"}
                </Text>
                <ArrowRight size={20} color="#FFF" />
              </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.l,
    minHeight: 40,
  },
  backBtn: {
      padding: SPACING.s,
  },
  content: {
    padding: SPACING.xl,
    paddingTop: 60,
    paddingBottom: 40,
  },
  iconContainer: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.s,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  stepContainer: {
    marginTop: SPACING.m,
    marginBottom: SPACING.xl,
    minHeight: 200,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.m,
  },
  imagePickerContainer: {
    alignItems: 'center',
    marginBottom: SPACING.l,
  },
  imagePicker: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEE',
    ...SHADOW.soft,
  },
  cameraPlaceholder: {
    alignItems: 'center',
  },
  cameraLabel: {
      marginTop: 8,
      fontSize: 12,
      color: COLORS.textSecondary,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.m,
    padding: SPACING.m,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  typeButton: {
    flex: 0.48,
    padding: SPACING.m,
    borderRadius: RADIUS.m,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeTypeButton: {
    backgroundColor: '#F3E5F5',
    borderColor: COLORS.primary,
  },
  typeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },
  activeTypeText: {
    color: COLORS.primary,
  },
  breedsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      justifyContent: 'center',
  },
  breedBtn: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: RADIUS.s,
      backgroundColor: COLORS.background,
      borderWidth: 1,
      borderColor: '#EEE',
  },
  activeBreedBtn: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
  },
  breedText: {
      fontSize: 14,
      color: COLORS.text,
  },
  activeBreedText: {
      color: '#FFF',
      fontWeight: 'bold',
  },
  traitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  traitBadge: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  activeTraitBadge: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  traitText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  activeTraitText: {
    color: '#FFF',
  },
  nextButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: RADIUS.m,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.l,
    ...SHADOW.soft,
    minHeight: 56,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 18,
    marginRight: SPACING.s,
  },
  errorText: {
    color: '#FF5252',
    textAlign: 'center',
    marginTop: SPACING.m,
    fontSize: 14,
    fontWeight: '500',
  }
});
