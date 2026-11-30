import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { firestoreAdapter } from "./firestore-adapter";

function createAuthInstance() {
  const baseURL =
    process.env.BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000";

  return betterAuth({
    appName: "MenüPanel",
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: firestoreAdapter(),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuthInstance>;
export type AuthSession = Auth["$Infer"]["Session"];
export type AuthUser = AuthSession["user"];

interface GlobalAuthCache {
  __betterAuthInstance?: Auth;
}

const globalAuthCache = globalThis as unknown as GlobalAuthCache;

/**
 * Better Auth örneğini lazy singleton olarak döndürür.
 * Modül import anında ortam değişkeni aramaz; ilk istekte başlatır.
 */
export function getAuth(): Auth {
  if (!globalAuthCache.__betterAuthInstance) {
    globalAuthCache.__betterAuthInstance = createAuthInstance();
  }
  return globalAuthCache.__betterAuthInstance;
}
