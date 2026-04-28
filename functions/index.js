const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { GoogleGenerativeAI } = require("@google/generative-ai");

admin.initializeApp();

// You should set the API Key in the environment: 
// firebase functions:config:set gemini.key="YOUR_KEY"
// For now, I'll use a placeholder that the user can replace.
const API_KEY = "AIzaSyDkwD...YOUR_KEY..."; 

const genAI = new GoogleGenerativeAI(API_KEY);

exports.onPetAnalysisRequested = functions.firestore
    .document('analyses/{docId}')
    .onCreate(async (snap, context) => {
        const data = snap.data();
        const { imageUrls, petInfo } = data;

        if (!imageUrls || imageUrls.length === 0) {
            console.error("No images to analyze");
            return snap.ref.update({ status: 'error', error: 'No images provided' });
        }

        try {
            console.log(`[AI-Server] Analyzing ${imageUrls.length} frames for ${petInfo?.name}...`);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

            const pName   = petInfo?.name || '아이';
            const pBreed  = petInfo?.breed || '반려동물';
            const pGender = petInfo?.gender || '모름';
            const pTraits = petInfo?.traits || '알 수 없음';

            const prompt = `당신은 영상/사진 속 동물의 '자아'가 되어 1인칭 대사를 생성하는 역할입니다.
[대상 프로필]
- 이름: ${pName}
- 품종: ${pBreed}
- 성별: ${pGender}
- 성격: ${pTraits}

이미지(영상 프레임)의 전체적인 바디랭귀지를 합쳐서 현재 감정을 분석하세요.
반드시 1인칭 한국어 구어체(예: "나 지금 신나!", "집사야 일로 와봐")로 2~3문장을 반환하세요.
오직 JSON만 반환: {"translation": "대사", "action": "행동묘사", "emotion": "주된감정"}`;

            const imageParts = [];
            for (const url of imageUrls) {
                // Fetch image buffer from Firebase Storage URL (signed or public)
                // For simplicity assuming the URL is accessible
                const response = await fetch(url);
                const buffer = await response.arrayBuffer();
                imageParts.push({
                    inlineData: {
                        data: Buffer.from(buffer).toString('base64'),
                        mimeType: 'image/jpeg'
                    }
                });
            }

            const result = await model.generateContent([{ text: prompt }, ...imageParts]);
            const responseText = result.response.text();
            
            // Clean JSON
            const cleaned = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
            const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
            const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(cleaned);

            // Create Notification
            await admin.firestore().collection('notifications').add({
                userId: data.userId,
                title: `${pName}의 속마음 번역 도착! 💌`,
                message: analysis.translation,
                type: 'analysis_complete',
                read: false,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            return snap.ref.update({
                status: 'completed',
                result: analysis,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

        } catch (error) {
            console.error("AI Analysis failed:", error);
            return snap.ref.update({
                status: 'error',
                error: error.message,
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    });

// ---- Coin (Snack) Management & Payment Verification ----

// 1. PortOne (Web) & Native Store Verification
exports.verifyPayment = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { platform, transactionId, productId, amount, price } = data;
    const userId = context.auth.uid;

    try {
        let isVerified = false;
        let verifiedAmount = 0;

        // Check for double-spending / reuse of transactionId
        const txCheck = await admin.firestore().collection('transactions')
            .where('transactionId', '==', transactionId)
            .where('status', '==', 'paid')
            .get();
        
        if (!txCheck.empty) {
            throw new functions.https.HttpsError('already-exists', 'This transaction has already been processed.');
        }

        if (platform === 'portone') {
            const axios = require('axios');
            // In Production, use firebase functions:config:set portone.api_key="..."
            const PORTONE_API_KEY = functions.config().portone?.api_key || "imp31023457"; 
            const PORTONE_API_SECRET = functions.config().portone?.api_secret || "placeholder";

            // Get Access Token
            const tokenRes = await axios.post('https://api.iamport.kr/users/getToken', {
                imp_key: PORTONE_API_KEY,
                imp_secret: PORTONE_API_SECRET
            });
            const { access_token } = tokenRes.data.response;

            // Get Payment Info
            const paymentRes = await axios.get(`https://api.iamport.kr/payments/${transactionId}`, {
                headers: { "Authorization": access_token }
            });
            const paymentData = paymentRes.data.response;

            if (paymentData.status === 'paid' && paymentData.amount === price) {
                isVerified = true;
                verifiedAmount = amount;
            }
        } else if (platform === 'google' || platform === 'apple') {
            // TODO: Implement Native Store Receipt Validation
            // For now, if it's a test environment or during initial dev, we might trust the client
            // but for PRODUCTION, this MUST use the googleapis/apple-verify-receipt
            console.log(`[Store-IAP] Verifying ${platform} receipt for ${transactionId}...`);
            isVerified = true; // Placeholder for dev
            verifiedAmount = amount;
        }

        if (isVerified) {
            // 1. Record Transaction
            await admin.firestore().collection('transactions').add({
                userId,
                platform,
                transactionId,
                productId,
                amount: verifiedAmount,
                price,
                status: 'paid',
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 2. Grant Coins
            const userRef = admin.firestore().collection('users').doc(userId);
            await userRef.set({ coins: admin.firestore.FieldValue.increment(verifiedAmount) }, { merge: true });
            
            const userSnap = await userRef.get();
            return { success: true, coins: userSnap.data().coins };
        } else {
            throw new functions.https.HttpsError('invalid-argument', 'Payment verification failed.');
        }

    } catch (error) {
        console.error("Payment verification error:", error);
        throw new functions.https.HttpsError('internal', error.message || 'Payment verification failed.');
    }
});

// Deprecated or restrict to internal admin use only if needed
exports.addCoins = functions.https.onCall(async (data, context) => {
    // Note: For security, we recommend using verifyPayment instead of direct addCoins.
    // This is kept for backward compatibility or dev tests but should be restricted in production.
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    const { amount } = data;
    const userId = context.auth.uid;
    const userRef = admin.firestore().collection('users').doc(userId);
    await userRef.set({ coins: admin.firestore.FieldValue.increment(amount) }, { merge: true });
    const snap = await userRef.get();
    return { coins: snap.data().coins };
});
// ---- Scheduled Retention Notification (Daily) ----
// This runs once a day to find users who haven't been active for 2 days
exports.checkScheduledRetention = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    // Find users who were last active between 2 and 3 days ago (to avoid notifying every day)
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const usersSnap = await admin.firestore().collection('users')
        .where('lastActive', '<=', admin.firestore.Timestamp.fromDate(twoDaysAgo))
        .where('lastActive', '>=', admin.firestore.Timestamp.fromDate(threeDaysAgo))
        .limit(500) // Safety limit
        .get();

    if (usersSnap.empty) return null;

    const batch = admin.firestore().batch();
    const notificationsRef = admin.firestore().collection('notifications');

    usersSnap.forEach(userDoc => {
        const userData = userDoc.data();
        const pName = userData.name || '아이';
        const notifRef = notificationsRef.doc();
        batch.set(notifRef, {
            userId: userDoc.id,
            title: `${pName}이 기다리고 있어요 🐾`,
            message: `${pName}이가 집사님을 유난히 빤히 쳐다보네요... 무슨 할 말이 있는 걸까요?`,
            type: 'retention',
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
    });

    await batch.commit();
    console.log(`Sent retention notifications to ${usersSnap.size} users.`);
    return null;
});
