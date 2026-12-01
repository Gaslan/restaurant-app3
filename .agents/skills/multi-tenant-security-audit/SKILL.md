---
name: multi-tenant-security-audit
description: Next.js 16, Better Auth, soyutlanmış Firestore Repository ve Cloudinary tabanlı bu çoklu kiracılı Restoran Yönetim ve QR Menü SaaS projesinde IDOR, multi-tenant izolasyon, public QR veri sızıntısı, kota kontrolü, medya güvenliği ve mimari katman sınırlarını denetler. Faz sonlarında, PR/commit öncesinde veya güvenlik incelemesi istendiğinde uygula.
---

# Multi-Tenant Güvenlik ve Mimari Denetim Protokolü

Bu skill, projedeki yeni veya değiştirilmiş kodları **sıfır güven (zero-trust)** prensibiyle tarar. `GEMINI.md` bu projenin birincil anayasasıdır; tüm kontroller `GEMINI.md` kurallarıyla birebir uyumlu yürütülür.

Denetim boyunca varsayım yapma: **okumadığın veya taramadığın hiçbir dosya için "güvenli" onayı verme.**

---

## 1. Denetim Kapsamı (8 Zorunlu Güvenlik Kapısı)

İlgili fazda dokunulan dosyaları ve bu dosyaların çağırdığı servis/repository katmanlarını aşağıdaki 8 kapıdan sırayla geçir:

### Kapı 1: Oturum Doğrulama ve `ownerId` Güven Sınırı
- `src/actions/**` altındaki her Server Action ve `src/app/(dashboard)/**` ile `src/app/(onboarding)/**` altındaki her korumalı Server Component başında `getServerSession()` veya `requireSession()` çağrılıyor mu?
- İstemciden (form, payload, URL param veya hidden input) gelen herhangi bir `ownerId` veya `userId` değerine güveniliyor mu? *(KESİNLİKLE yasak — `ownerId` her zaman sunucu oturumundan alınmalıdır.)*
- Tüm Server Action girdileri iş mantığına girmeden önce `zod` şeması ile doğrulanıyor mu?

### Kapı 2: Çift Katmanlı IDOR ve Sahiplik Zinciri
- **Service Katmanı (`src/application/services/**`):** Erişilen kaynağın tüm üst zinciri doğrulanıyor mu?
  - Restoran: `restaurant.ownerId === session.user.id`
  - Menü: `menu.ownerId === userId && menu.restaurantId === restaurantId`
  - Kategori: `category.ownerId === userId && category.restaurantId === restaurantId && category.menuId === menuId`
  - Ürün: `product.ownerId === userId && product.restaurantId === restaurantId && product.menuId === menuId && product.categoryId === categoryId`
- **Repository Katmanı (`src/infrastructure/firestore/repositories/**`):** Tüm `update`, `updateSortOrder` ve `delete` metotları `ownerId` parametresini zorunlu alıyor ve yazma öncesi mevcut Firestore dokümanının `ownerId` alanı ile eşleşmeyi kontrol ediyor mu?
- **Dashboard Layout / Route Koruması:** `src/app/(dashboard)/dashboard/[restaurantId]/**` altındaki sayfalar, URL'deki `restaurantId` başka bir kullanıcıya aitse veriyi sızdırmadan `notFound()` veya `ForbiddenError` döndürüyor mu?

### Kapı 3: Zorunlu Onboarding, Kota ve Koşullu Tenant Switcher
- Restoran sayısı `0` olan oturumlu kullanıcı `/dashboard/**` altındaki herhangi bir URL'ye doğrudan gittiğinde sunucu tarafında `/onboarding` sayfasına yönlendiriliyor mu?
- En az `1` restoranı olan kullanıcı `/onboarding` rotasına gittiğinde `/dashboard` altına yönlendiriliyor mu?
- Yeni restoran oluşturma işleminde sunucu tarafında `SubscriptionService.assertCanCreateRestaurant(userId)` çalışıp `countByOwner` ile `maxRestaurants` (varsayılan `free`: `1`) kıyaslanıyor mu?
- Kullanıcının yalnızca `1` restoranı varsa Tenant Switcher bileşeni DOM'a hiç render edilmiyor mu?

### Kapı 4: Herkese Açık QR Menü İzolasyonu (`/qr/[slug]/**`)
- `/qr/[slug]` ve `/qr/[slug]/[menuId]` rotaları kimlik doğrulaması istemeden yalnızca `PublicQrService` üzerinden salt okunur (read-only) veri çekiyor mu?
- Public QR yanıtları ve istemci bileşenlerine (Client Components) aktarılan prop'lar içinde `ownerId`, `Subscription` bilgisi, kullanıcı e-postası veya dahili kimlik bilgileri sızıyor mu? *(Public DTO ile temizlenmiş olmalıdır.)*
- `isActive: false` olan restoran, menü, kategori veya ürünler public QR menüde kesinlikle gizleniyor mu?
- Menü ürün sorgusu kategori başına N+1 sorgu yerine tek sorgu (`findActiveByMenu`) ile mi çalışıyor?

### Kapı 5: Görsel Yükleme (Cloudinary) ve Sahipsiz Dosya Güvenliği
- Görsel yükleme Server Action'ı oturum + restoran sahipliğini doğruluyor mu?
- Dosya tipi (`image/jpeg`, `image/png`, `image/webp`) ve boyut limiti (maks. 5 MB) sunucu tarafında doğrulanıyor mu?
- Logo, kategori veya ürün görseli değiştirildiğinde ya da ilgili varlık (veya üst menü/kategori) silindiğinde eski `ImageAsset.publicId` için `IStorageService.deleteImage` çağrılıyor mu?

### Kapı 6: Veri Bütünlüğü, Slug Kilidi ve Sabit Kataloglar
- Restoran oluşturma ve slug güncelleme işlemleri Firestore `runTransaction` içinde `restaurant_slugs/{slug}` kilit dokümanıyla atomik mi? Slug değiştiğinde eski kilit siliniyor mu?
- TGK 14 alerjen (`TGK_ALLERGENS`), beslenme bildirimleri (`DIETARY_NOTICES`) ve ürün etiketleri (`PRODUCT_TAGS`) Zod şemasında yalnızca `src/core/domain/catalog.ts` anahtarlarıyla sınırlandırılmış mı? Kullanıcının serbest metin eklemesine açık bir uç var mı?
- Sıralama işlemleri `fractional-indexing` ile tek doküman güncellemesi olarak mı çalışıyor?

### Kapı 7: Katman Sınırları (Zero Vendor Lock-in)
- `src/core/**` içinde `next/*`, `firebase-admin`, `firebase`, `cloudinary`, `better-auth` veya `react` import'u var mı? *(Sıfır olmalı.)*
- `src/application/**` içinde doğrudan `firebase-admin` veya `cloudinary` import'u var mı? *(Sıfır olmalı.)*
- `"use client"` dosyalarında veya `src/components/**` içinde herhangi bir `firebase` veya `firebase-admin` import'u var mı? *(Sıfır olmalı.)*
- Firestore `Timestamp` veya `DocumentSnapshot` nesneleri mapper katmanı dışına sızıyor mu?
- Firestore'da alt koleksiyon (`.collection(...).doc(...).collection(...)`) kullanılmış mı? *(Yasak — yalnızca düz koleksiyonlar.)*

### Kapı 8: Next.js 16, Önbellek Tazeleme ve Sır Güvenliği
- `NEXT_PUBLIC_*` değişkenleri arasında gizli anahtar (Firebase Private Key, Google Secret, Cloudinary Secret, Better Auth Secret) veya kod içinde hard-coded secret var mı?
- Next.js 16 dinamik rotalarında `params` ve `searchParams` properly `await` ediliyor mu?
- Yönetim panelindeki her restoran, menü, kategori ve ürün mutasyonu sonrasında hem ilgili dashboard yolu hem de `/qr/[slug]` yolu revalidate ediliyor mu?

---

## 2. Adım Adım Denetim İş Akışı

Denetim istendiğinde sırayla şu 4 adımı uygula:

1. **Kapsam Tespiti:** Önce `git status` ve `git diff --name-only` (veya kullanıcının belirttiği faz dosyaları) ile incelenecek dosyaları listele.
2. **Otomatik Statik Taramalar:** Proje genelinde şu hızlı ihlal taramalarını gerçekleştir:
   - `src/core` içinde harici SDK/framework import'u ara (`firebase`, `next/`, `cloudinary`, `better-auth`, `react`).
   - `src/application` içinde `firebase-admin` veya `cloudinary` import'u ara.
   - `src/components` ve `"use client"` dosyalarında `firebase` veya `process.env.` (NEXT_PUBLIC hariç) kullanımı ara.
   - `src/actions` içindeki tüm dışa aktarılan fonksiyonlarda oturum kontrolü (`requireSession` / `getServerSession`) ve `safeParse` / `parse` varlığını kontrol et.
   - `src/infrastructure/firestore` içinde zincirleme `.collection(` (subcollection) kullanımı ara.
3. **Derin Kod Okuması:** Her Server Action, Application Service, Repository yazma metodu ve `/qr/**` dosyasını satır satır okuyarak Kapı 1–8 kriterlerini doğrula.
4. **Raporlama ve Kontrollü Düzeltme:**
   - Önce bulguları aşağıdaki standart rapor formatında sun.
   - **Kritik** veya **Yüksek** bulgu varsa, kullanıcı yalnızca denetim istediyse doğrudan büyük değişiklik yapma — bulguları raporla ve düzeltme izni iste. Kullanıcı "denetle ve bulduklarını düzelt" dediyse yalnızca tespit edilen güvenlik/mimari açıklarını en küçük kapsamlı değişiklikle kapatıp `npx tsc --noEmit`, `npm run lint` ve `npm run build` doğrulamasını yeniden çalıştır.

---

## 3. Standart Denetim Raporu Formatı

Çıktını her zaman aşağıdaki net yapıda ver:

### Özet Durum Tablosu
| Kapı | Konu | Durum | Not |
| :--- | :--- | :--- | :--- |
| Kapı 1 | Oturum & `ownerId` Güven Sınırı | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 2 | Çift Katmanlı IDOR & Sahiplik Zinciri | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 3 | Onboarding, Kota & Switcher | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 4 | Public QR İzolasyonu (`/qr/[slug]`) | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 5 | Medya Yükleme & Cloudinary Temizliği | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 6 | Slug Transaction & TGK Kataloğu | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 7 | Katman Sınırları (Zero Lock-in) | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |
| Kapı 8 | Next.js 16, Revalidation & Sırlar | GEÇTİ / KALDI / KAPSAM DIŞI | Kısa kanıt |

### Tespit Edilen Bulgular (Varsa)
Her bulgu için yalnızca şu formatı kullan:
- **[KRİTİK | YÜKSEK | ORTA]** `dosya/yolu.ts:satır` — Kısa başlık
  - **Risk / İstismar Senaryosu:** Somut olarak nasıl istismar edilebileceği veya hangi mimari kuralı bozduğu.
  - **Önerilen Düzeltme:** En küçük ve net kod değişikliği.

### Nihai Karar
- **ONAYLANDI** (Kritik/Yüksek bulgu yok) veya **DÜZELTME GEREKLİ** (Commit öncesi kapatılması gereken bulgu sayısı).