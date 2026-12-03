# GEMINI.md — Restoran Yönetim Sistemi ve QR Menü SaaS Geliştirme Kuralları

Bu dosya, bu depoda çalışan tüm AI coding agent'ları (Antigravity / Gemini modelleri) için bağlayıcı mimari anayasadır. Herhangi bir dosya oluşturmadan veya düzenlemeden önce bu kuralları eksiksiz uygula.

---

## 1. Proje Özeti ve Teknoloji Yığını

- **Ürün:** Çoklu kiracılı (Multi-Tenant) Restoran Yönetim Paneli ve Herkese Açık Dijital QR Menü SaaS.
- **Framework:** Next.js 16 (App Router, React 19, TypeScript `strict: true`).
- **Veritabanı (İlk Sağlayıcı):** Firebase Firestore — **YALNIZCA** sunucu tarafında `firebase-admin` SDK ile, Repository katmanı arkasında kullanılır.
- **Kimlik Doğrulama:** Better Auth (Google OAuth) + Özel Firestore Adaptörü.
- **Medya Depolama (İlk Sağlayıcı):** Cloudinary — **YALNIZCA** `IStorageService` arayüzü arkasında kullanılır.
- **UI & Stil:** Tailwind CSS, shadcn/ui, Lucide Icons.
- **Bildirim & Mobil Detay:** `sonner` (toast bildirimleri), `vaul` (mobilde alttan açılan ürün detay çekmecesi).
- **Sıralama:** `@dnd-kit` (sürükle-bırak) + `fractional-indexing` (sıralama anahtarı).
- **Harita:** Leaflet + OpenStreetMap (ücretsiz, API anahtarı gerektirmez).
- **QR Kod:** `qrcode.react` / `qrcode` (PNG ve SVG indirme destekli).
- **Doğrulama:** `zod` (tüm form ve Server Action girdileri için zorunlu).

---

## 2. Zorunlu Klasör Yapısı

Tüm yeni dosyalar aşağıdaki katmanlı yapıya yerleştirilmelidir:

```text
src/
├── app/
│   ├── (auth)/login/                 # Google OAuth giriş sayfası
│   ├── (onboarding)/onboarding/      # 0 restoranlı kullanıcılar için zorunlu ilk kurulum
│   ├── (dashboard)/dashboard/        # Korumalı yönetim paneli (/dashboard/[restaurantId]/...)
│   ├── qr/[slug]/                    # Herkese açık, salt okunur QR Menü rotaları
│   │   ├── page.tsx                  # Restoran karşılama ekranı (logo, marka, menüler, bilgiler)
│   │   └── [menuId]/page.tsx         # Seçilen menünün kategorileri ve ürünleri
│   └── api/auth/[...all]/route.ts    # Better Auth route handler
├── core/                             # SAF DOMAIN & KONTRATLAR (Framework ve DB'den tamamen bağımsız)
│   ├── domain/                       # Entity tipleri (restaurant.ts, menu.ts, category.ts, product.ts, subscription.ts, catalog.ts, common.ts)
│   ├── repositories/                 # IRestaurantRepository, IMenuRepository, ICategoryRepository, IProductRepository, ISubscriptionRepository
│   ├── services/                     # IStorageService ve diğer dış servis arayüzleri
│   └── errors/                       # Domain hataları (UnauthorizedError, ForbiddenError, QuotaExceededError, NotFoundError, ConflictError)
├── application/                      # İŞ MANTIĞI (Use-Cases / Services)
│   ├── services/                     # RestaurantService, MenuService, CategoryService, ProductService, SubscriptionService, PublicQrService
│   └── validators/                   # Zod doğrulama şemaları (restaurant.schema.ts, product.schema.ts vb.)
├── infrastructure/                   # SAĞLAYICI IMPLEMENTASYONLARI (Tek değişecek katman)
│   ├── auth/                         # Better Auth konfigürasyonu ve özel Firestore adaptörü
│   ├── firestore/                    # firebase-admin init, mapper'lar ve Firestore*Repository sınıfları
│   ├── storage/                      # CloudinaryStorageService
│   └── container.ts                  # Composition Root (tüm bağımlılıkların tek merkezden bağlanması)
├── actions/                          # Next.js Server Actions (Auth -> Zod -> Application Service -> revalidate)
├── components/
│   ├── ui/                           # shadcn/ui temel bileşenleri
│   ├── dashboard/                    # Yönetim paneli bileşenleri (sidebar, tenant-switcher, formlar, DnD listeleri, harita seçici, QR indirici)
│   └── qr/                           # Public QR menü bileşenleri (karşılama, kategori nav, ürün kartı, responsive modal/vaul drawer)
└── lib/
    ├── i18n/tr.ts                    # MVP Türkçe arayüz metin sözlüğü (gelecekteki çoklu dil için merkezi yapı)
    ├── formatters/currency.ts        # Restoran bazlı para birimi biçimlendirici
    └── utils.ts                      # cn() ve ortak yardımcı fonksiyonlar
```

---

## 3. Katı Mimari Sınırlar (Zero Vendor Lock-in)

1. **Bağımlılık Yönü Yasakları:**
   - `src/core/**` hiçbir zaman `next/*`, `firebase-admin`, `cloudinary`, `better-auth` veya `react` import **EDEMEZ**.
   - `src/application/**` yalnızca `src/core/**` arayüzlerini ve `zod` şemalarını kullanır; doğrudan `firebase-admin` veya `cloudinary` import **EDEMEZ**.
   - `src/app/**`, `src/actions/**` ve `src/components/**` doğrudan veritabanına veya Cloudinary SDK'ya erişemez; tüm çağrılar `src/infrastructure/container.ts` üzerinden sağlanan `Application Service` sınıflarına yapılır.
2. **İstemci Tarafında Firebase Yasağı:**
   - İstemci (Client Component) tarafında `firebase` istemci SDK'sı ile Firestore okuma/yazma **YASAKTIR**. Tüm veri erişimi sunucu tarafında (`Server Components` ve `Server Actions`) gerçekleşir.
3. **Veri Serileştirme ve Mapper Zorunluluğu:**
   - Firestore `Timestamp`, `DocumentReference` veya `DocumentSnapshot` nesneleri Repository dışına asla sızdırılamaz.
   - Her repository, veriyi `src/core/domain/*` tiplerine (standart `Date` ve düz objeler) dönüştüren bir mapper kullanmak zorundadır.
4. **Düz Koleksiyon (Flat Collection) Kuralı:**
   - Firestore'da alt koleksiyon (subcollection) kullanılmaz. Tüm varlıklar üst seviye koleksiyonlarda (`restaurants`, `restaurant_slugs`, `menus`, `categories`, `products`, `subscriptions`) tutulur; ileride SQL geçişine tam uyum sağlanır.

---

## 4. Çoklu Kiracı (Multi-Tenant) Güvenlik ve İzolasyon Kuralları

Bu bölümdeki kurallar **mutlaktır** ve hiçbir koşulda esnetilemez:

1. **Çift Katmanlı Sahiplik Doğrulaması (IDOR Önleme):**
   - Her korumalı Server Component ve Server Action başında Better Auth oturumu (`getServerSession`) doğrulanır; oturum yoksa `/login` sayfasına yönlendirilir veya `UnauthorizedError` fırlatılır.
   - `Application Service` katmanı, erişilen her restoran/menü/kategori/ürün için `entity.ownerId === session.user.id` kontrolü yapar; eşleşmezse `ForbiddenError` (veya dışarıya bilgi sızdırmamak için `NotFoundError`) fırlatır.
   - Repository katmanındaki `update` ve `delete` metotları `ownerId` parametresini zorunlu alır ve yazma öncesi dokümanın `ownerId` alanını doğrular.
   - İstemciden gelen `ownerId` değerine asla güvenilmez; `ownerId` her zaman sunucu tarafındaki doğrulanmış oturumdan alınır.
2. **Zorunlu İlk Kurulum (Mandatory Onboarding):**
   - Oturum açmış kullanıcının restoran sayısı `0` ise `/dashboard/**` altındaki hiçbir sayfaya giremez; sunucu tarafında doğrudan `/onboarding` rotasına yönlendirilir.
   - Kullanıcının en az `1` restoranı varsa `/onboarding` rotasına girdiğinde `/dashboard` sayfasına yönlendirilir.
3. **Koşullu Tenant Switcher:**
   - Kullanıcının sahip olduğu restoran sayısı `1` ise arayüzde **Restoran Seçici (Tenant Switcher) kesinlikle render edilmez**.
   - Switcher yalnızca restoran sayısı `1`'den büyükse görünür.
4. **Sunucu Taraflı Abonelik Kota Kontrolü:**
   - Yeni restoran oluşturma işleminde `RestaurantService`, kullanıcının `Subscription.maxRestaurants` (yoksa varsayılan `free` plan limiti: `1`) değerini `IRestaurantRepository.countByOwner(userId)` ile karşılaştırır. Limit dolmuşsa `QuotaExceededError` fırlatır.
   - MVP'de canlı ödeme entegrasyonu kurulmaz; ancak abonelik veri modeli (`paymentProvider`, `providerCustomerId`, `providerSubscriptionId`) korunur.
5. **Public QR Menü İzolasyonu (`/qr/[slug]/**`):**
   - Kimlik doğrulaması gerektirmez, tamamen salt okunurdur (read-only).
   - Yalnızca `PublicQrService` üzerinden çağrılır ve `ownerId`, dahili abonelik verileri veya `isActive: false` durumundaki restoran/menü/kategori/ürünleri **ASLA** döndürmez.

---

## 5. Next.js 16, Server Actions ve Veri Akışı Kuralları

1. **Server Components Varsayılanı:** Sayfalar ve layout'lar varsayılan olarak Server Component yazılır. `"use client"` yalnızca etkileşimli formlar, DnD listeleri, harita, modal/drawer ve toast tetikleyicileri gibi yaprak bileşenlere eklenir.
2. **Standart Server Action İmzası:** Tüm mutasyonlar tutarlı bir sonuç nesnesi döndürür:
   ```ts
   type ActionResult<T void> =
     | { success: true; data: T }
     | { success: false; error: string; fieldErrors?: Record<string, string[]> };
   ```
3. **Önbellek Tazeleme (Revalidation):** Restoran, menü, kategori veya ürün mutasyonu sonrası ilgili dashboard yolu ve public QR menü yolu (`revalidatePath("/qr/[slug]", "layout")`) anında geçersiz kılınır.
4. **Tek Sorgulu Public Menü Yüklemesi:** `/qr/[slug]/[menuId]` ekranı kategori başına ayrı ürün sorgusu (N+1) atamaz; `IProductRepository.findActiveByMenu(menuId)` ile tüm aktif ürünleri tek sorguda çekip bellekte kategorilere gruplar.

---

## 6. Veri Modeli, Sıralama, Medya ve Katalog Kuralları

1. **Benzersiz Slug Garantisi:** Restoran oluşturma ve slug güncelleme işlemleri Firestore `runTransaction` içinde `restaurant_slugs/{slug}` kilit dokümanıyla atomik olarak yürütülür. Sluglar URL-safe kebab-case (`a-z`, `0-9`, `-`) formatında doğrulanır.
2. **Fractional Indexing:** Kategori ve ürün sıralamalarında asla tam sayı (`1, 2, 3`) toplu güncellemesi yapılmaz. `fractional-indexing` kütüphanesi ile yalnızca taşınan öğenin `sortOrder` alanı tek bir yazma işlemiyle güncellenir.
3. **Cloudinary Sahipsiz Görsel Temizliği:** Logo, kategori görseli veya ürün görseli değiştirildiğinde ya da ilgili kayıt silindiğinde, eski `ImageAsset.publicId` değeri `IStorageService.deleteImage(publicId)` ile temizlenir.
4. **Değiştirilemez Sistem Katalogları:**
   - TGK 14 zorunlu alerjen (`TGK_ALLERGENS`), beslenme bildirimleri (`DIETARY_NOTICES`) ve ürün etiketleri (`PRODUCT_TAGS`) yalnızca `src/core/domain/catalog.ts` içindeki sabit anahtarlardan seçilir.
   - Kullanıcıların özel alerjen veya etiket eklemesine izin veren UI ya da API geliştirilmez.
5. **Restoran Bazlı Para Birimi:** Para birimi yalnızca `Restaurant.currency` seviyesinde seçilir. Ürün formları ve QR menü kartları restoranın para birimini `src/lib/formatters/currency.ts` üzerinden biçimlendirir.
6. **Fiyat Varyasyonu Senkronizasyonu:** Üründe `variations` tanımlıysa, kayıt sırasında `Product.price` alanı varsayılan (veya en düşük) varyasyon fiyatıyla senkronize tutulur.
7. **Çoklu Dil (i18n) Hazırlığı:** MVP arayüzü yalnızca Türkçe olacaktır; ancak kullanıcıya görünen sabit arayüz metinleri `src/lib/i18n/tr.ts` sözlüğünden okunur ve domain nesnelerindeki opsiyonel `translations` alanları korunur.

---

## 7. UI / UX ve Responsive Tasarım Standartları

1. **Responsive Ürün Detayı (QR Menü):**
   - Masaüstü ekranlarda (`>= 768px`) ürün detayı shadcn `Dialog` (modal) içinde açılır.
   - Mobil ekranlarda (`< 768px`) ürün detayı `vaul` tabanlı `Drawer` (alttan açılan çekmece) içinde açılır.
2. **Harita Entegrasyonu:** Leaflet bileşenleri SSR hatalarını önlemek için her zaman `next/dynamic(..., { ssr: false })` ile yüklenir; OpenStreetMap tile katmanı kullanılır.
3. **Durum Kontrolleri:**
   - Menü, kategori ve ürünlerde **Aktif/Pasif** toggle bulunur (`isActive: false` ise QR menüde görünmez).
   - Ürünlerde ayrıca **Tükendi** toggle bulunur (`isSoldOut: true` ise QR menüde "Tükendi" rozetiyle soluk/bilgilendirici biçimde gösterilir).
4. **QR Menü Estetiği:** Temiz, sade, yüksek kontrastlı ve mobil-öncelikli tasarım uygulanır. Restoranın `branding` renkleri CSS değişkenleri (`--brand-primary`, `--brand-accent`, `--brand-bg`) üzerinden güvenli biçimde enjekte edilir.
5. **Geri Bildirim:** Tüm kaydetme, silme, sıralama ve yükleme işlemlerinde loading durumu gösterilir ve sonuçlar `sonner` toast bildirimleriyle (Türkçe) iletilir.

---

## 8. AI Agent (Antigravity & Gemini) Çalışma Protokolü

Her fazda ve her görevde aşağıdaki kurallara kesinlikle uy:

1. **Kapsam Disiplini:** Yalnızca verilen fazın kapsamındaki dosyaları oluştur veya düzenle. İlgisiz dosyaları kendi inisiyatifinle refactor etme.
2. **Önce Tip, Sonra Kod:** Her yeni özellikte önce `src/core/domain` ve `src/application/validators` kontratlarını kontrol et; `any` tipi ve `@ts-ignore` kullanma.
3. **Çevre Değişkeni Güvenliği:** Gizli anahtarları (Firebase Admin Private Key, Google OAuth Secret, Cloudinary Secret, Better Auth Secret) asla koda yazma; yalnızca `.env.local` ve `.env.example` kullan.
4. **Tamamlama Doğrulaması:** Bir fazı tamamlandı olarak bildirmeden önce sırasıyla şu kontrolleri çalıştır ve sıfır hata ile geçtiğini doğrula:
   - `npx tsc --noEmit` (TypeScript tip kontrolü)
   - `npm run lint` (ESLint kontrolü)
   - `npm run build` (Next.js 16 üretim derleme doğrulaması)
5. **Kısa Özet Raporu:** Faz bitiminde yalnızca oluşturulan/değiştirilen dosyaları, doğrulama komutlarının çıktısını ve varsa sonraki faz için gereken `.env` veya manuel Firebase indeks adımlarını raporla.

---

## 9. Tasarım Sistemi Referansı (`DESIGN.md`)
- Tüm arayüz, sayfa düzeni, renk token'ı, tipografi ve bileşen kararlarında proje kökündeki **`DESIGN.md`** dosyası zorunlu bağlayıcı referanstır.
- Yeni bir sayfa veya bileşen yazmadan önce `DESIGN.md` dosyasını oku; sıfır gölge, sıfır gradyan, `1px` kenarlık, yalnızca semantik shadcn token'ları, `sidebar-08` inset panel düzeni, `<PageHeader />` / `<EmptyState />` kullanımı ve QR menü editöryal tasarım kurallarından sapma.