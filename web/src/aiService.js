import { GoogleGenerativeAI } from "@google/generative-ai";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

// [TimeOut 헬퍼]
const withTimeout = (promise, ms) => {
    return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`요청이 시간 초과되었습니다 (${Math.round(ms/1000)}초).`)), ms))
    ]);
};

// [JSON 파싱 헬퍼 (마크다운 대응)]
const parseJsonSafe = (text) => {
    try {
        return JSON.parse(text);
    } catch (e) {
        const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (match) {
            return JSON.parse(match[1]);
        }
        throw e;
    }
};

// [이미지 리사이징 최적화 헬퍼]
const resizeImage = (file, maxSize = 800) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objUrl = URL.createObjectURL(file);
        img.src = objUrl;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let { width, height } = img;
            if (width > maxSize || height > maxSize) {
                if (width > height) {
                    height = Math.round((height * maxSize) / width);
                    width = maxSize;
                } else {
                    width = Math.round((width * maxSize) / height);
                    height = maxSize;
                }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            URL.revokeObjectURL(objUrl); // drawImage 이후에 해제
            resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
        };
        img.onerror = (err) => {
            URL.revokeObjectURL(objUrl);
            reject(err);
        };
    });
};

// [반려동물 행동 분석]
export const analyzePetContent = async (files, petInfo, userId) => {
    // 1. 사용자 간식(코인) 확인
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) throw new Error("사용자 정보를 찾을 수 없습니다.");

    const userData = userSnap.data();
    if ((userData.coins || 0) < 1) {
        throw new Error("간식이 부족합니다. 간식을 충전해 주세요! 🍪");
    }

    // 2. 간식 차감
    await updateDoc(userRef, { coins: (userData.coins || 1) - 1 });

    // 3. Gemini 분석 수행
    const model = genAI.getGenerativeModel({ 
        model: "gemini-2.0-flash",
        generationConfig: { responseMimeType: "application/json" }
    });

    const petName = petInfo?.name || "우리 아이";
    const petBreed = petInfo?.breed || "반려동물";
    const petGender = petInfo?.gender || "";
    const petTraits = petInfo?.traits?.join(", ") || "";

    const prompt = `당신은 세계 최고의 반려동물 행동 전문가이자 동물 심리학자입니다.
아래 반려동물의 사진 또는 영상을 보고 이 동물이 지금 무슨 생각/감정을 가지고 있는지 분석하세요.

반려동물 정보:
- 이름: ${petName}
- 품종: ${petBreed}
- 성별: ${petGender}
- 성격 특성: ${petTraits}

분석 기준:
1. 표정, 눈빛, 귀 위치, 꼬리 움직임, 몸짓 언어를 모두 종합
2. 현재 감정 상태 (예: 행복, 불안, 흥분, 졸림, 배고픔 등)
3. ${petName}이(가) 지금 하고 싶은 말을 1인칭 한국어로 표현 (귀엽고 애교 있게, 반말)
4. BCS(체형 점수): 1~9점 척도 중 해당하는 점수와 간단한 이유

반드시 다음 JSON 형식으로만 답변하세요:
{
  "translation": "${petName}의 속마음 (1~2문장, 1인칭, 반말, 귀엽게)",
  "emotion": "핵심 감정 키워드 (예: 행복, 설렘, 배고픔)",
  "action": "행동 분석 설명 (2~3문장, 존댓말, 전문적으로)",
  "bcs_score": 5,
  "bcs_report": "BCS 점수 근거 한 줄 설명",
  "voice_pitch": 1.2,
  "voice_speed": 1.0
}`;

    try {
        // 파일을 인라인 데이터로 변환 (최적화)
        const parts = [{ text: prompt }];
        for (const file of files) {
            if (file.type.startsWith("video/")) {
                const frames = await extractFramesFromVideo(file, 6);
                for (const frame of frames) {
                    parts.push({
                        inlineData: { data: frame.data, mimeType: "image/jpeg" },
                    });
                }
            } else {
                const base64 = await resizeImage(file);
                parts.push({
                    inlineData: { data: base64, mimeType: "image/jpeg" },
                });
            }
        }

        let result;
        let retries = 3;
        while (retries > 0) {
            try {
                result = await withTimeout(model.generateContent(parts), 45000);
                break;
            } catch (err) {
                retries -= 1;
                console.warn(`[AI] API call failed, retries left: ${retries}`, err);
                if (retries === 0) throw err;
                await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));
            }
        }

        const text = result.response.text();
        const parsed = parseJsonSafe(text);

        // 4. 성공 시 XP 지급
        const currentXP = userData.xp || 0;
        const newXP = currentXP + 15; // 성공 시 15XP
        const newLevel = Math.floor(newXP / 100) + 1;
        await updateDoc(userRef, { xp: newXP, level: newLevel, updatedAt: new Date().toISOString() });

        return parsed;
    } catch (e) {
        // 5. 실패 시 간식 환불 + 소량 XP
        await updateDoc(userRef, { coins: (userData.coins || 0) }); // 환불
        const currentXP = userData.xp || 0;
        const newXP = currentXP + 5; // 실패 시 5XP
        const newLevel = Math.floor(newXP / 100) + 1;
        await updateDoc(userRef, { xp: newXP, level: newLevel, updatedAt: new Date().toISOString() });

        await new Promise((r) => setTimeout(r, 2000));
        throw e;
    }
};

// [프레임 추출]
export const extractFramesFromVideo = async (file, maxFrames = 15) => {
    return new Promise((resolve, reject) => {
        const video = document.createElement("video");
        const objUrl = URL.createObjectURL(file);
        video.src = objUrl;
        video.muted = true;
        video.playsInline = true;
        video.crossOrigin = "anonymous";
        
        let loaded = false;
        video.onloadedmetadata = async () => {
            loaded = true;
            try {
                const canvas = document.createElement("canvas");
                const frames = [];
                const ctx = canvas.getContext("2d");
                const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
                canvas.width = video.videoWidth * scale;
                canvas.height = video.videoHeight * scale;

                for (let i = 0; i < maxFrames; i++) {
                    video.currentTime = (video.duration / (maxFrames + 1)) * (i + 1);
                    await new Promise((r, rj) => {
                        video.onseeked = () => {
                            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                            frames.push({
                                isBase64: true,
                                data: canvas.toDataURL("image/jpeg", 0.8).split(",")[1],
                            });
                            r();
                        };
                        video.onerror = rj;
                    });
                }
                URL.revokeObjectURL(objUrl);
                resolve(frames);
            } catch (err) {
                URL.revokeObjectURL(objUrl);
                reject(err);
            }
        };
        video.onerror = () => {
            loaded = true;
            URL.revokeObjectURL(objUrl);
            reject(new Error("Video load failed"));
        };

        // iOS/Android WebView에서 강제 로드
        video.load();

        // 30초 내에 안되면 타임아웃
        setTimeout(() => {
            if (!loaded) {
                URL.revokeObjectURL(objUrl);
                reject(new Error("영상 프레임 추출 대기 초과"));
            }
        }, 30000);
    });
};

// [음식 칼로리 분석]
export const analyzeFoodCalories = async (imageFile, petInfo) => {
    try {
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.0-flash",
            generationConfig: { responseMimeType: "application/json" }
        });
        const petType = petInfo?.type === "고양이" ? "고양이" : "강아지";
        const petWeight = petInfo?.weight || 5;
        const petName = petInfo?.name || "반려동물";

        const prompt = `당신은 반려동물 전문 영양사이자 수의사입니다.
이미지에 있는 음식(사료, 간식, 일반 음식 등)을 분석하여 ${petType}(${petWeight}kg, 이름: ${petName})에게 미치는 영향을 평가하세요.

분석 항목:
1. 음식 종류 식별 (사료인지, 간식인지, 사람 음식인지, 어떤 종류인지)
2. 예상 1회 제공량(그람) 기준 칼로리 계산
3. 영양소 구성 (단백질, 지방, 탄수화물 대략적 비율)
4. ${petType}에게 안전한지 여부 (독성 성분 포함 여부)
5. ${petWeight}kg ${petType}의 하루 권장 칼로리 대비 이 음식의 비율

반드시 아래 JSON 형식으로만 답변하세요:
{
  "foodName": "음식 이름",
  "isSafe": true,
  "dangerReason": "위험한 경우 이유, 안전하면 null",
  "servingGram": 100,
  "calories": 350,
  "protein": 30,
  "fat": 15,
  "carbs": 5,
  "dailyCalorieNeeded": 400,
  "dailyRatio": 87,
  "advice": "${petName}에게 맞춤화된 2줄 이내 조언",
  "emoji": "음식을 나타내는 이모지 1개"
}`;

        const base64 = await resizeImage(imageFile);
        
        const parts = [
            { text: prompt },
            { inlineData: { data: base64, mimeType: "image/jpeg" } }
        ];

        let result;
        let retries = 3;
        while (retries > 0) {
            try {
                result = await withTimeout(model.generateContent(parts), 45000);
                break;
            } catch (err) {
                retries -= 1;
                console.warn(`[AI Food] API call failed, retries left: ${retries}`, err);
                if (retries === 0) throw err;
                await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000));
            }
        }

        const text = result.response.text();
        return parseJsonSafe(text);
    } catch (e) {
        console.error("음식 칼로리 분석 실패:", e);
        throw e;
    }
};