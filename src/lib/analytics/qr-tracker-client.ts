"use client";

const BATCH_FLUSH_DELAY_MS = 1_500;
const MAX_MENU_VIEWS_PER_BATCH = 3;
const MAX_PRODUCT_IDS_PER_BATCH = 20;
const STORAGE_KEY_PREFIX = "qr_v2_";

interface PendingSlugQueue {
  welcomeViews: number;
  menuViews: number;
  productIds: Set<string>;
  sessionKeys: Set<string>;
  timerId: number | null;
}

const pendingQueues = new Map<string, PendingSlugQueue>();
const committedSessionKeys = new Set<string>();
const inFlightOrQueuedKeys = new Set<string>();
let lifecycleListenersRegistered = false;

function isAlreadyCommittedOrPending(key: string): boolean {
  if (committedSessionKeys.has(key) || inFlightOrQueuedKeys.has(key)) {
    return true;
  }

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      if (window.sessionStorage.getItem(key) === "1") {
        committedSessionKeys.add(key);
        return true;
      }
    }
  } catch {
    // Safari gizli modu veya kısıtlı WebView'larda bellek içi fallback kullanılır.
  }

  return false;
}

function commitSessionKeys(keys: string[]): void {
  for (const key of keys) {
    inFlightOrQueuedKeys.delete(key);
    committedSessionKeys.add(key);
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        window.sessionStorage.setItem(key, "1");
      }
    } catch {
      // Sessizce yutulur.
    }
  }
}

function releasePendingKeys(keys: string[]): void {
  for (const key of keys) {
    inFlightOrQueuedKeys.delete(key);
  }
}

function getOrCreateQueue(slug: string): PendingSlugQueue {
  let queue = pendingQueues.get(slug);
  if (!queue) {
    queue = {
      welcomeViews: 0,
      menuViews: 0,
      productIds: new Set<string>(),
      sessionKeys: new Set<string>(),
      timerId: null,
    };
    pendingQueues.set(slug, queue);
  }
  return queue;
}

function registerLifecycleListeners(): void {
  if (lifecycleListenersRegistered || typeof window === "undefined") {
    return;
  }
  lifecycleListenersRegistered = true;

  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      flushAllQrBatches({ unloading: true });
    }
  };

  const handlePageHide = () => {
    flushAllQrBatches({ unloading: true });
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  window.addEventListener("pagehide", handlePageHide);
}

function scheduleFlush(slug: string, queue: PendingSlugQueue): void {
  if (typeof window === "undefined") {
    return;
  }

  registerLifecycleListeners();

  if (
    queue.menuViews >= MAX_MENU_VIEWS_PER_BATCH ||
    queue.productIds.size >= MAX_PRODUCT_IDS_PER_BATCH
  ) {
    flushQrBatch(slug);
    return;
  }

  if (queue.timerId !== null) {
    return;
  }

  queue.timerId = window.setTimeout(() => {
    flushQrBatch(slug);
  }, BATCH_FLUSH_DELAY_MS);
}

async function postBatchWithFetch(
  endpoint: string,
  payload: string,
): Promise<boolean> {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: payload,
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function flushQrBatch(
  slug: string,
  options?: { unloading?: boolean },
): void {
  if (typeof window === "undefined") {
    return;
  }

  const normalizedSlug = slug.trim().toLowerCase();
  const queue = pendingQueues.get(normalizedSlug);
  if (!queue) {
    return;
  }

  if (queue.timerId !== null) {
    window.clearTimeout(queue.timerId);
    queue.timerId = null;
  }

  const welcomeViews = Math.min(1, queue.welcomeViews);
  const menuViews = Math.min(MAX_MENU_VIEWS_PER_BATCH, queue.menuViews);
  const productIds = Array.from(queue.productIds).slice(
    0,
    MAX_PRODUCT_IDS_PER_BATCH,
  );
  const keysToCommit = Array.from(queue.sessionKeys);

  queue.welcomeViews = 0;
  queue.menuViews = 0;
  queue.productIds.clear();
  queue.sessionKeys.clear();

  if (welcomeViews === 0 && menuViews === 0 && productIds.length === 0) {
    releasePendingKeys(keysToCommit);
    return;
  }

  const encodedSlug = encodeURIComponent(normalizedSlug);
  const interactionEndpoint = `/api/qr/${encodedSlug}/interaction`;
  const trackEndpoint = `/api/qr/${encodedSlug}/track`;
  const payload = JSON.stringify({
    welcomeViews,
    menuViews,
    productIds,
  });

  if (options?.unloading) {
    commitSessionKeys(keysToCommit);

    try {
      if (typeof fetch === "function") {
        void fetch(interactionEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: payload,
          keepalive: true,
        }).catch(() => {
          // Müşteri QR menü deneyimini etkilememek için ağ hataları sessizce yutulur.
        });
        return;
      }
    } catch {
      // sendBeacon fallback'ine düşülür.
    }

    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        navigator.sendBeacon(
          interactionEndpoint,
          new Blob([payload], { type: "text/plain;charset=UTF-8" }),
        );
      }
    } catch {
      // Sessizce yutulur.
    }
    return;
  }

  void (async () => {
    const deliveredPrimary = await postBatchWithFetch(
      interactionEndpoint,
      payload,
    );
    if (deliveredPrimary) {
      commitSessionKeys(keysToCommit);
      return;
    }

    const deliveredFallback = await postBatchWithFetch(trackEndpoint, payload);
    if (deliveredFallback) {
      commitSessionKeys(keysToCommit);
      return;
    }

    releasePendingKeys(keysToCommit);
  })();
}

export function flushAllQrBatches(options?: { unloading?: boolean }): void {
  for (const slug of pendingQueues.keys()) {
    flushQrBatch(slug, options);
  }
}

export function trackWelcomeView(slug: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) {
    return;
  }

  const sessionKey = `${STORAGE_KEY_PREFIX}welcome:${normalizedSlug}`;
  if (isAlreadyCommittedOrPending(sessionKey)) {
    return;
  }

  inFlightOrQueuedKeys.add(sessionKey);
  const queue = getOrCreateQueue(normalizedSlug);
  queue.sessionKeys.add(sessionKey);
  queue.welcomeViews = Math.min(1, queue.welcomeViews + 1);
  scheduleFlush(normalizedSlug, queue);
}

export function trackMenuView(slug: string, menuId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalizedSlug = slug.trim().toLowerCase();
  const normalizedMenuId = menuId.trim();
  if (!normalizedSlug || !normalizedMenuId) {
    return;
  }

  const sessionKey = `${STORAGE_KEY_PREFIX}menu:${normalizedSlug}:${normalizedMenuId}`;
  if (isAlreadyCommittedOrPending(sessionKey)) {
    return;
  }

  inFlightOrQueuedKeys.add(sessionKey);
  const queue = getOrCreateQueue(normalizedSlug);
  queue.sessionKeys.add(sessionKey);
  queue.menuViews += 1;
  scheduleFlush(normalizedSlug, queue);
}

export function trackProductOpen(slug: string, productId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  const normalizedSlug = slug.trim().toLowerCase();
  const normalizedProductId = productId.trim();
  if (!normalizedSlug || !normalizedProductId) {
    return;
  }

  const sessionKey = `${STORAGE_KEY_PREFIX}prod:${normalizedSlug}:${normalizedProductId}`;
  if (isAlreadyCommittedOrPending(sessionKey)) {
    return;
  }

  inFlightOrQueuedKeys.add(sessionKey);
  const queue = getOrCreateQueue(normalizedSlug);
  queue.sessionKeys.add(sessionKey);
  queue.productIds.add(normalizedProductId);
  scheduleFlush(normalizedSlug, queue);
}
