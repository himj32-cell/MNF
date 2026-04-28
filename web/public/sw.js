// Service Worker for Udada (PWA)
// 버전을 올릴 때마다 모든 이전 캐시가 즉시 삭제되어 최신 파일로 교체됩니다.
const CACHE_NAME = 'udada-v4-no-stale';

// 설치 시: 이전 캐시를 모두 지우고 skipWaiting으로 즉시 활성화
self.addEventListener('install', (event) => {
  console.log('[SW] Installing fresh v4...');
  self.skipWaiting();
});

// 활성화 시: 이전 버전 캐시 전부 삭제
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          console.log('[SW] Deleting old cache:', cacheName);
          return caches.delete(cacheName); // 모든 캐시 삭제 (현재 버전 포함)
        })
      );
    }).then(() => {
      console.log('[SW] Cache cleared. Taking control...');
      return self.clients.claim();
    })
  );
});

// 네트워크 우선 (Network First): 항상 서버에서 최신 파일을 가져옵니다.
// JS/CSS 파일은 절대 캐시하지 않아 번들 업데이트가 즉시 반영됩니다.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // JS, CSS 파일은 항상 네트워크에서 최신 버전을 가져옴 (캐시 금지)
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // HTML 파일(SPA 라우팅)도 항상 네트워크 우선
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // API 호출 및 외부 서비스 우회 (중요: Firestore 및 Gemini API 등)
  if (
    url.hostname.includes('googleapis') ||
    url.hostname.includes('firebase') ||
    url.pathname.startsWith('/api/') ||
    event.request.url.startsWith('chrome-extension')
  ) {
    return; // 브라우저가 직접 처리하도록 위임
  }

  // 그 외 정적 자산만 캐싱 (GET 요청인 경우에만!)
  if (event.request.method !== 'GET') {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).then((networkResponse) => {
        // 성공적인 응답(200 OK)만 캐시에 저장
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
