# MenüPanel — Canlıya Alma (Production) Rehberi

Bu rehber, **MenüPanel** çoklu kiracılı Restoran Yönetim ve QR Menü SaaS uygulamasını **Vercel + Firebase Firestore + Cloudinary + Google OAuth** üzerinde güvenli biçimde canlıya almak için gereken adımları içerir.

---

## 1. Vercel Ortam Değişkenleri

Vercel projenizde **Settings → Environment Variables** altından **Production** (ve kullanıyorsanız **Preview**) ortamı için `.env.example` dosyasındaki tüm 11 değişkeni tanımlayın:

| Değişken Adı | Açıklama / Kaynak | Production Örneği / Not |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Tarayıcı ve QR kod linklerinde kullanılan herkese açık temel URL | `https://menu.alanadiniz.com` (sonda `/` olmadan) |
| `BETTER_AUTH_SECRET` | Better Auth oturum ve token imzalama gizli anahtarı (min. 32 karakter) | `openssl rand -base64 32` ile üretin |
| `BETTER_AUTH_URL` | Better Auth sunucu taban URL'si | `https://menu.alanadiniz.com` |
| `GOOGLE_CLIENT_ID` | Google Cloud Console OAuth 2.0 Client ID | `1234567890-xxx.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google Cloud Console OAuth 2.0 Client Secret | Gizli anahtar (asla `NEXT_PUBLIC_` yapmayın) |
| `FIREBASE_PROJECT_ID` | Firebase Console → Project Settings → Service Accounts | `proje-kimliginiz` |
| `FIREBASE_CLIENT_EMAIL` | Firebase Service Account e-posta adresi | `firebase-adminsdk-xxx@proje.iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | Service Account JSON içindeki `private_key` değeri | Satır sonları `\n` olarak korunmalıdır (`-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Dashboard → Programmable Media | `bulut-adiniz` |
| `CLOUDINARY_API_KEY` | Cloudinary Dashboard → API Keys | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Cloudinary Dashboard → API Keys | Gizli anahtar |

> **Önemli:** Vercel üzerinde `NEXT_PUBLIC_APP_URL` ve `BETTER_AUTH_URL` değerlerinin ikisi de canlı HTTPS alan adınızla birebir aynı olmalıdır.

---

## 2. Google Cloud Console Production OAuth Ayarları

1. [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials** ekranını açın.
2. Production için kullandığınız **OAuth 2.0 Client ID** kaydını düzenleyin:
   - **Authorized JavaScript origins:**
     - `https://<domain>` (ör. `https://menu.alanadiniz.com`)
   - **Authorized redirect URIs:**
     - `https://<domain>/api/auth/callback/google` (ör. `https://menu.alanadiniz.com/api/auth/callback/google`)
3. **OAuth consent screen** üzerinde yayın durumunu **In production** konumuna alın (aksi halde yalnızca test kullanıcıları giriş yapabilir).

---

## 3. Firebase Console — `firestore.rules` ve `firestore.indexes.json` Yükleme

Uygulama tüm veritabanı işlemlerini yalnızca sunucu tarafında `firebase-admin` SDK ile gerçekleştirir; istemci tarafı Firestore erişimi tamamen kapalıdır.

### Seçenek A: Firebase CLI ile Tek Komutta Dağıtım (Önerilen)

```bash
npm install -g firebase-tools
firebase login
firebase use <FIREBASE_PROJECT_ID>
firebase deploy --only firestore:rules,firestore:indexes
```

### Seçenek B: Firebase Console Üzerinden Manuel Yükleme

1. **Güvenlik Kuralları (`firestore.rules`):**
   - **Firebase Console → Firestore Database → Rules** sekmesine gidin.
   - Kök dizindeki [`firestore.rules`](./firestore.rules) dosyasının içeriğini yapıştırıp **Publish** butonuna tıklayın:
     ```text
     rules_version = '2';

     service cloud.firestore {
       match /databases/{database}/documents {
         match /{document=**} {
           allow read, write: if false;
         }
       }
     }
     ```
2. **Composite İndeksler (`firestore.indexes.json`):**
   - **Firebase Console → Firestore Database → Indexes → Composite** sekmesine gidin.
   - [`firestore.indexes.json`](./firestore.indexes.json) içindeki şu 7 composite index'in tamamının **Enabled** durumda olduğunu doğrulayın (eksik varsa ekleyin):
     1. `restaurants`: `ownerId` (ASC) + `createdAt` (ASC)
     2. `menus`: `restaurantId` (ASC) + `sortOrder` (ASC)
     3. `menus`: `restaurantId` (ASC) + `isActive` (ASC) + `sortOrder` (ASC)
     4. `categories`: `menuId` (ASC) + `sortOrder` (ASC)
     5. `categories`: `menuId` (ASC) + `isActive` (ASC) + `sortOrder` (ASC)
     6. `products`: `categoryId` (ASC) + `sortOrder` (ASC)
     7. `products`: `menuId` (ASC) + `isActive` (ASC) + `sortOrder` (ASC)

---

## 4. Cloudinary Klasör Yapısı ve Kota Kontrolü

1. **Klasör İzolasyonu:** Tüm medya yüklemeleri sunucu tarafında [`uploadRestaurantImageAction`](./src/actions/upload.actions.ts) üzerinden doğrulanarak şu klasör yapısına kaydedilir:
   - `restaurants/<restaurantId>/logos`
   - `restaurants/<restaurantId>/categories`
   - `restaurants/<restaurantId>/products`
2. **Sunucu Tarafı Kontrolleri:**
   - Yalnızca `image/jpeg`, `image/png` ve `image/webp` MIME türleri, maksimum **5 MB** dosya boyutu ve sunucu tarafı **magic-byte dosya imzası** kabul edilir.
   - Domain/servis katmanı her görsel atamasında `publicId` değerinin `restaurants/<restaurantId>/...` önekiyle eşleştiğini ve `https://res.cloudinary.com` adresini doğrular.
   - Logo, kategori görseli, ürün görseli, menü veya restoran silindiğinde/güncellendiğinde eski `publicId` değerleri `CloudinaryStorageService.deleteImage` ile otomatik temizlenir.
3. **Kota ve Saklama Kontrolü:**
   - **Cloudinary Console → Reports / Usage** altından aylık kredi, depolama ve bant genişliği limitlerinizi kontrol edin.
   - **Settings → Security** altında imzasız (unsigned) tarayıcı yükleme preset'lerinin kapalı olduğundan emin olun; uygulama tüm yüklemeleri sunucu imzalı (`api_secret` ile) gerçekleştirir.

---

## 5. Canlı Ortam Multi-Tenant İzolasyon Doğrulama Listesi (2 Ayrı Google Hesabı)

Canlıya aldıktan sonra **Hesap A** (örn. `kullanici-a@gmail.com`) ve **Hesap B** (örn. `kullanici-b@gmail.com`, farklı tarayıcı profili veya gizli pencere) ile aşağıdaki 5 testi sırayla uygulayın:

- [ ] **1. Zorunlu Onboarding & Koşullu Tenant Switcher:**
  - Hesap A ile ilk kez giriş yapın → `/dashboard` adresine gitmeye çalışsanız bile otomatik `/onboarding` sayfasına yönlendirildiğinizi doğrulayın.
  - İlk restoranı oluşturduktan sonra `/onboarding` adresine tekrar gittiğinizde `/dashboard/<restaurantA_id>` adresine yönlendirildiğinizi ve tek restoran varken sol menüde **Tenant Switcher'ın render edilmediğini** doğrulayın.
- [ ] **2. Çapraz Kiracı URL & IDOR Koruması:**
  - Hesap B ile giriş yapıp kendi restoranını (`restaurantB_id`) oluşturun.
  - Hesap B oturumundayken tarayıcı adres çubuğundan `/dashboard/<restaurantA_id>`, `/dashboard/<restaurantA_id>/settings` ve `/dashboard/<restaurantA_id>/menus` yollarına doğrudan gidin → 404 ("Sayfa Bulunamadı") döndüğünü ve Hesap A'nın hiçbir verisinin sızmadığını doğrulayın.
- [ ] **3. Server Action & Cloudinary Medya İzolasyonu:**
  - Hesap B tarayıcı DevTools Network sekmesinden bir menü/ürün/ayar güncelleme veya görsel yükleme isteğinin `restaurantId` / `image.publicId` değerini Hesap A'ya ait kimliklerle değiştirerek tekrar göndermeyi deneyin → Sunucunun işlemi reddettiğini ve Hesap A'nın kayıt/görsellerinin değişmediğini doğrulayın.
- [ ] **4. Abonelik Kotası & Benzersiz Slug Kilidi:**
  - Hesap A `free` plandayken (limit: 1 restoran) ikinci restoran oluşturmayı deneyin → sunucu tarafında kota hatası (`QuotaExceededError`) alındığını doğrulayın.
  - Hesap B onboarding veya ayarlar üzerinden Hesap A'nın kullandığı `slug` değerini almaya çalıştığında müsaitlik kontrolünün ve kaydetme işleminin çakışma (`ConflictError`) ile engellendiğini doğrulayın.
- [ ] **5. Public QR Menü İzolasyonu, Revalidation, Güvenlik Başlıkları & `robots.txt`:**
  - Oturumsuz gizli pencereden `/qr/<slugA>` ve `/qr/<slugA>/<menuId>` sayfalarını açın; sayfa kaynağında veya ağ yanıtlarında `ownerId`, abonelik verisi veya `isActive: false` durumundaki menü/kategori/ürünlerin bulunmadığını doğrulayın.
  - Hesap A panelden bir ürün fiyatını güncelleyin veya ürünü pasif yapın → Public QR sayfasını yenilediğinizde değişikliğin anında yansıdığını doğrulayın.
  - `https://<domain>/robots.txt` yanıtında `/qr/` için `Allow`, `/dashboard`, `/onboarding`, `/login`, `/api` için `Disallow` bulunduğunu ve HTTP yanıt başlıklarında `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` yer aldığını doğrulayın.
