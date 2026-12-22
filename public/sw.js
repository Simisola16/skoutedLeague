// Skouted Youth League Championship - Service Worker
// Version: 1.0.5

const CACHE_NAME = 'syl-pwa-cache-v5';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.png',
  '/badge-96.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png'
];

// Install Event: cache core app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Pre-cache warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: clean up outdated caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Stale-while-revalidate for same-origin static assets, network-first for pages
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Bypass non-GET requests (POST/PATCH/DELETE/WebSocket/SSE)
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Bypass non-HTTP(S) schemes (chrome-extension://, data:, blob:, etc.) and cross-origin requests
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.origin !== self.location.origin) {
    return;
  }

  // Bypass API requests to allow live scores and real-time updates
  if (url.pathname.startsWith('/api') || url.hostname.includes('api.')) {
    return;
  }

  // Navigation requests: Network-first (bypassing HTTP disk cache) with safe cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return networkRes;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const shell = (await caches.match('/')) || (await caches.match('/index.html'));
          return shell || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        })
    );
    return;
  }

  // Same-origin static assets: Cache-first with background revalidation and safe network fallback
  event.respondWith(
    caches.match(req).then((cachedRes) => {
      if (cachedRes) {
        fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            caches.open(CACHE_NAME).then((cache) => cache.put(req, networkRes)).catch(() => {});
          }
        }).catch(() => {});
        return cachedRes;
      }

      return fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return networkRes;
        })
        .catch(async () => {
          if (req.headers.get('accept')?.includes('text/html')) {
            const shell = (await caches.match('/')) || (await caches.match('/index.html'));
            if (shell) return shell;
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
    })
  );
});

const LEGACY_HASH_ROUTES = {
  '#fixtures': '/fixtures',
  '#standings': '/table',
  '#table': '/table',
  '#stats': '/stats',
  '#top-scorers': '/stats',
  '#leaders': '/stats'
};

function resolveAssetUrl(rawUrl, fallbackPath) {
  const origin = self.location.origin || 'https://skoutedyouthleague.com';
  const candidate = typeof rawUrl === 'string' && rawUrl.trim() ? rawUrl.trim() : fallbackPath;
  if (!candidate) return '';
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `${origin}${candidate.startsWith('/') ? candidate : `/${candidate}`}`;
}

function normalizeRouteUrl(rawUrl) {
  const origin = self.location.origin || 'https://skoutedyouthleague.com';
  const fallback = `${origin}/fixtures`;
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim(), origin);
    if (parsed.origin === origin && parsed.pathname === '/' && parsed.hash) {
      const mapped = LEGACY_HASH_ROUTES[parsed.hash.toLowerCase()];
      if (mapped) return `${origin}${mapped}`;
    }
    return parsed.href;
  } catch {
    return fallback;
  }
}

// Push Event: Display Native-Style System Notification on Mobile / Desktop
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Skouted Youth League',
    body: 'Live matchday update!',
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    vibrate: [280, 90, 280],
    renotify: true,
    requireInteraction: false,
    timestamp: Date.now(),
    data: { url: '/fixtures', secondaryUrl: '/table' }
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        data: {
          ...payload.data,
          ...(parsed && typeof parsed.data === 'object' ? parsed.data : {})
        }
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const primaryUrl = normalizeRouteUrl(payload.data?.url || payload.url || '/fixtures');
  const secondaryUrl = normalizeRouteUrl(payload.data?.secondaryUrl || payload.secondaryUrl || '/table');
  const rawActions = Array.isArray(payload.actions) && payload.actions.length > 0
    ? payload.actions
    : [
        { action: 'open', title: 'Live Scores' },
        { action: 'standings', title: 'Standings' }
      ];

  const sanitizedActions = rawActions
    .filter((a) => a && typeof a.action === 'string' && typeof a.title === 'string')
    .slice(0, 2)
    .map((a) => ({ action: a.action, title: a.title }));

  const options = {
    body: payload.body || 'Live matchday update!',
    icon: resolveAssetUrl(payload.icon, '/icon-192.png'),
    badge: resolveAssetUrl(payload.badge, '/badge-96.png'),
    requireInteraction: Boolean(payload.requireInteraction),
    timestamp: typeof payload.timestamp === 'number' ? payload.timestamp : Date.now(),
    dir: payload.dir || 'ltr',
    lang: payload.lang || 'en',
    data: {
      ...payload.data,
      url: primaryUrl,
      secondaryUrl
    }
  };

  if (payload.tag && typeof payload.tag === 'string' && payload.tag.trim()) {
    options.tag = payload.tag.trim();
    options.renotify = payload.renotify !== false;
  }

  // Only pass silent when explicitly muted; omitting lets Android play full channel sound + vibration
  if (payload.silent === true) {
    options.silent = true;
  } else {
    options.vibrate = Array.isArray(payload.vibrate) ? payload.vibrate : [280, 90, 280];
  }

  if (payload.image && typeof payload.image === 'string' && payload.image.trim()) {
    options.image = resolveAssetUrl(payload.image, '');
  }

  if (sanitizedActions.length > 0) {
    options.actions = sanitizedActions;
  }

  const title = payload.title || 'Skouted Youth League';

  event.waitUntil(
    Promise.resolve()
      .then(() => self.registration.showNotification(title, options))
      .catch((err) => {
        console.warn('[SW] Primary showNotification failed, using fallback:', err);
        const minimalOptions = {
          body: options.body,
          icon: options.icon,
          badge: options.badge,
          vibrate: [280, 90, 280],
          data: options.data
        };
        if (options.tag) {
          minimalOptions.tag = options.tag;
          minimalOptions.renotify = true;
        }
        return self.registration.showNotification(title, minimalOptions);
      })
  );
});

// Notification Click Event: Route Action Buttons & Focus or Open App
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = event.action || 'open';
  if (action === 'dismiss') return;

  const data = event.notification.data || {};
  let rawTarget = data.url || '/fixtures';

  if (data.actionUrls && typeof data.actionUrls[action] === 'string') {
    rawTarget = data.actionUrls[action];
  } else if (action === 'standings' || action === 'table') {
    rawTarget = data.secondaryUrl || '/table';
  } else if (action === 'stats' || action === 'scorers') {
    rawTarget = data.secondaryUrl || '/stats';
  } else if (action === 'fixtures') {
    rawTarget = data.secondaryUrl || '/fixtures';
  }

  const targetUrl = normalizeRouteUrl(rawTarget);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if ('navigate' in client && client.url !== targetUrl) {
            try {
              await client.navigate(targetUrl);
            } catch {
              // Ignore navigation errors on suspended tabs and still focus
            }
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
