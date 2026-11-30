import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth, type AuthSession } from "./auth";

/**
 * İstek bazlı React.cache ile sarılmış sunucu tarafı oturum okuma yardımcısı.
 * Oturum yoksa `null` döndürür.
 */
export const getServerSession = cache(async (): Promise<AuthSession | null> => {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  return session ?? null;
});

/**
 * Oturum doğrulaması gerektiren Server Component ve Server Action'lar için yardımcı.
 * Oturum yoksa doğrudan `/login` sayfasına yönlendirir.
 */
export async function requireSession(): Promise<AuthSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
