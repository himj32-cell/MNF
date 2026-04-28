/**
 * In-App Purchase (IAP) Service
 * Google Play Billing via @capgo/native-purchases
 *
 * ─── 플레이스토어 콘솔 설정 필수 ───
 * 아래 상품 ID를 Google Play Console > 인앱 상품에 등록하세요 (소비성 상품):
 *   snack_1    → 간식 1개   (₩2,500)
 *   snack_5    → 간식 5개   (₩9,900)
 *   snack_10   → 간식 10개  (₩17,900)
 *   snack_20   → 간식 20개  (₩29,900)
 */

import { Capacitor } from '@capacitor/core';
import { db, auth } from '../firebase';
import { doc, updateDoc, increment, addDoc, collection, serverTimestamp } from 'firebase/firestore';

// 플레이스토어 인앱 상품 ID (콘솔 등록 ID와 반드시 일치)
export const IAP_PRODUCTS = [
  { id: 'snack_1',  count: 1,  price: 2500,  label: '간식 1개 (₩2,500)' },
  { id: 'snack_5',  count: 5,  price: 9900,  label: '간식 5개 (₩9,900)' },
  { id: 'snack_10', count: 10, price: 17900, label: '간식 10개 (₩17,900)' },
  { id: 'snack_20', count: 20, price: 29900, label: '간식 20개 (₩29,900)' },
];

export const isNativePlatform = () => Capacitor.isNativePlatform();

/**
 * 간식 구매
 * @param {string} productId - IAP_PRODUCTS의 id 값
 * @param {function} onSuccess - 성공 콜백 (지급된 코인 수)
 * @param {function} onError   - 실패 콜백 (에러 메시지)
 */
export const purchaseSnack = async (productId, onSuccess, onError) => {
  if (!isNativePlatform()) {
    onError?.('네이티브 앱에서만 사용 가능합니다.');
    return;
  }

  try {
    const { NativePurchases } = await import('@capgo/native-purchases');

    // 상품 상세 조회
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: [productId],
    });

    if (!products || products.length === 0) {
      throw new Error('상품 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.');
    }

    // 구매 요청
    const { transaction } = await NativePurchases.purchaseProduct({
      productIdentifier: productId,
    });

    if (!transaction) {
      onError?.('구매가 취소되었습니다.');
      return;
    }

    // ✅ 구매 성공 → Firebase 코인 지급
    const product = IAP_PRODUCTS.find(p => p.id === productId);
    if (!product) throw new Error('알 수 없는 상품입니다.');

    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('로그인이 필요합니다.');

    const userRef = doc(db, 'users', uid);

    await updateDoc(userRef, {
      coins: increment(product.count),
      updatedAt: new Date().toISOString(),
    });

    // 구매 기록 저장
    await addDoc(collection(db, 'purchases'), {
      userId: uid,
      productId,
      count: product.count,
      transactionId: transaction.transactionIdentifier,
      platform: 'android',
      createdAt: serverTimestamp(),
    });

    onSuccess?.(product.count);

  } catch (e) {
    console.error('[IAP] 구매 실패:', e);
    const msg = e?.message || '구매 중 오류가 발생했습니다.';
    // 사용자가 직접 취소한 경우
    if (msg.includes('cancel') || msg.includes('cancelled') || msg.includes('USER_CANCELED')) {
      onError?.('구매가 취소되었습니다.');
    } else {
      onError?.(msg);
    }
  }
};

/**
 * 미소비 구매 복원 (앱 재설치 대비)
 * @param {function} onDone - 완료 콜백 (메시지 문자열)
 */
export const restorePurchases = async (onDone) => {
  if (!isNativePlatform()) return;

  try {
    const { NativePurchases } = await import('@capgo/native-purchases');
    const result = await NativePurchases.restorePurchases();

    const count = result?.transactions?.length ?? 0;
    if (count > 0) {
      onDone?.(`${count}건의 구매 내역이 복원되었습니다.`);
    } else {
      onDone?.('복원할 구매 내역이 없습니다.');
    }
  } catch (e) {
    console.error('[IAP] 복원 실패:', e);
    onDone?.('복원 중 오류가 발생했습니다.');
  }
};
