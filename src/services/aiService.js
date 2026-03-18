import { GoogleGenerativeAI } from "@google/generative-ai";
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

const API_KEY = "AIzaSyDkwDyAZ4DeISbHfWeVdLNyT3KTZ8I8sC4";
const genAI = new GoogleGenerativeAI(API_KEY);

// Helper to get base64 regardless of platform
const getBase64 = async (uri) => {
    try {
        if (Platform.OS === 'web') {
            const response = await fetch(uri);
            const blob = await response.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64String = reader.result.split(',')[1];
                    resolve(base64String);
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        } else {
            // On Native (iOS/Android)
            // Use FileSystem.EncodingType if available, otherwise fallback
            const encoding = (FileSystem.EncodingType && FileSystem.EncodingType.Base64) || 'base64';
            return await FileSystem.readAsStringAsync(uri, {
                encoding: encoding,
            });
        }
    } catch (error) {
        console.error("Error getting base64:", error);
        throw error;
    }
};

export const analyzePetVideo = async (imageUri, petInfo) => {
    // Try multiple models in case of 404 or quota issues
    const modelsToTry = [
        "gemini-2.0-flash", 
        "gemini-2.5-flash", 
        "gemini-3-flash",
        "gemini-3.1-flash"
    ];
    let lastError = null;

    for (const modelName of modelsToTry) {
        try {
            console.log(`Trying AI model: ${modelName}...`);
            const model = genAI.getGenerativeModel({ model: modelName }, { apiVersion: 'v1beta' });

            const base64Data = await getBase64(imageUri);

            const prompt = `
                당신은 반려동물의 마음을 읽는 최고의 소통 전문가이자, 아이들의 영혼을 대변하는 작가입니다.
                제공된 이미지는 '${petInfo.name}'(${petInfo.breed}, ${petInfo.age}살)라는 아이의 영상 중 한 장면입니다.
                
                아이의 성격/특징: ${petInfo.traits?.join(', ') || '평범함'}

                [미션]
                1. 이 장면에서 아이가 보호자에게 하고 싶을 법한 말을 '1인칭 주인공 시점'으로 작성하세요.
                2. 절대로 분석적인 말투를 사용하지 마세요.
                3. 보호자의 감성을 자극하고 마음이 뭉클해지는 10자~40자 내외의 '대사'를 작성하세요. 
                4. 아주 다정하고 사랑스러운 말투(~해요, ~있잖아요, ~인가요 등)를 사용하세요.

                [반환 형식: JSON]
                {
                    "translation": "아이의 감성적인 대사 (한 문장, 최대 40자)",
                    "action": "아이의 현재 상태나 행동에 대한 짧은 묘사 (작가의 관점)",
                    "emotion": "아이의 현재 감정 (한 단어)"
                }
            `;

            const result = await model.generateContent([
                prompt,
                {
                    inlineData: {
                        data: base64Data,
                        mimeType: "image/jpeg",
                    },
                },
            ]);

            const response = await result.response;
            const text = response.text();
            
            const jsonMatch = text.match(/\{.*\}/s);
            const json = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(text);
            
            console.log(`Successfully analyzed with ${modelName}`);
            return json;
        } catch (error) {
            console.warn(`Model ${modelName} failed:`, error.message);
            lastError = error;
            // If it's a 404, we definitely want to try the next model
            continue;
        }
    }

    // If all failed
    throw lastError;
};
