import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export const COLLECTIONS = {
  RESTAURANTS: "restaurants",
  RESTAURANT_SLUGS: "restaurant_slugs",
  MENUS: "menus",
  CATEGORIES: "categories",
  PRODUCTS: "products",
  SUBSCRIPTIONS: "subscriptions",
  AI_USAGE: "ai_usage",
  QR_DAILY_STATS: "qr_daily_stats",
} as const;

interface GlobalFirestoreCache {
  __firebaseAdminApp?: App;
  __firestoreDb?: Firestore;
}

const globalCache = globalThis as unknown as GlobalFirestoreCache;

function normalizePrivateKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  const unwrapped =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ? trimmed.slice(1, -1)
      : trimmed;

  return unwrapped.replace(/\\n/g, "\n");
}

function getOrInitializeApp(): App {
  if (globalCache.__firebaseAdminApp) {
    return globalCache.__firebaseAdminApp;
  }

  if (getApps().length > 0) {
    const existingApp = getApp();
    globalCache.__firebaseAdminApp = existingApp;
    return existingApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    throw new Error(
      "Firebase Admin SDK yapılandırması eksik: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL ve FIREBASE_PRIVATE_KEY ortam değişkenleri tanımlanmalıdır.",
    );
  }

  const app = initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey: normalizePrivateKey(rawPrivateKey),
    }),
  });

  globalCache.__firebaseAdminApp = app;
  return app;
}

/**
 * Firestore Admin örneğini lazy singleton olarak döndürür.
 * Modül import anında ortam değişkeni aramaz; ilk çağrıda başlatır.
 */
export function getFirestoreDb(): Firestore {
  if (globalCache.__firestoreDb) {
    return globalCache.__firestoreDb;
  }

  const app = getOrInitializeApp();
  const db = getFirestore(app);
  globalCache.__firestoreDb = db;
  return db;
}
