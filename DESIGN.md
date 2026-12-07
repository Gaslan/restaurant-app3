# DESIGN.md — Görsel Tasarım Anayasası

Bu dosya, yönetim paneli (`/dashboard`, `/onboarding`, `/login`) ve herkese açık QR menü (`/qr/[slug]`) ekranlarında tüm AI ajanlarının uymak zorunda olduğu görsel standartları tanımlar.

---

## 1. Temel Estetik İlkeler (Sıfır Gölge, Sıfır Gradyan)

- **Düz ve Keskin Yüzeyler:** Kartlarda, panellerde, başlıklarda ve butonlarda dekoratif gölge (`shadow-sm`, `shadow-md`, `shadow-lg`, `drop-shadow-*`) ve gradyan (`bg-gradient-*`, `bg-linear-*`, `from-*`, `to-*`) **YASAKTIR**.
- **Ayrım Yöntemi:** Katman hiyerarşisi gölgeyle değil, yalnızca **yüzey kontrastı** (`bg-sidebar` / `bg-muted/40` ile `bg-background` / `bg-card`) ve keskin **`1px` kenarlıklar** (`border border-border`, `divide-y divide-border`) ile kurulur.
- **Tek İstisna:** Yüzen katmanlar (`DropdownMenu`, `Popover`, `Dialog`, `Drawer`) shadcn/ui varsayılan katman ayrımını koruyabilir; sayfa içi tüm bileşenler `shadow-none` kalır.
- **Yalnızca Semantik Token'lar:** `bg-white`, `bg-black`, `bg-gray-*`, `bg-slate-*`, `bg-zinc-*`, `text-gray-*`, `border-gray-*` gibi sabit renk sınıfları **YASAKTIR**. Her zaman aktif shadcn preset'inin semantik sınıflarını kullan:
  - Yüzeyler: `bg-background`, `bg-card`, `bg-sidebar`, `bg-muted`, `bg-muted/40`, `bg-accent`
  - Metinler: `text-foreground`, `text-muted-foreground`, `text-primary-foreground`
  - Kenarlıklar: `border-border`, `border-input`, `divide-border`
- **Anlamsal Durum Renkleri (90/10 Kuralı):** Arayüzün %90'ı nötr tonlardadır. Renk yalnızca durum belirtir:
  - Hata / Silme: `text-destructive`, `bg-destructive/10`, `border-destructive/30`
  - Aktif / Yayında: Yumuşak yeşil nokta veya ince rozet (`emerald-600` / `emerald-500/15`)
  - Tükendi / Uyarı: Yumuşak kehribar rozet (`amber-600` / `amber-500/15`)

---

## 2. Tipografi ve Sayısal Hizalama

- **Başlıklar:** `font-semibold tracking-tight text-foreground` (`h1`: `text-xl sm:text-2xl`, bölüm başlıkları: `text-base` veya `text-lg`).
- **Yardımcı Metin ve Etiketler:** `text-sm text-muted-foreground` (etiket ve meta bilgilerde `text-xs font-medium text-muted-foreground`).
- **Zorunlu `tabular-nums`:** Tüm ürün fiyatları, varyasyon/opsiyon ücretleri, çalışma saatleri, kota sayaçları ve istatistik rakamlarında `tabular-nums` sınıfı zorunludur.

---

## 3. Yönetim Paneli Standartları (`/dashboard/**`)

- **Workspace Kabuğu (`sidebar-08` Inset):**
  - `SidebarProvider` + `<Sidebar variant="inset" collapsible="icon">` + `<SidebarInset>`.
  - `SidebarInset` gölgesiz ve `1px` kenarlıklıdır (`md:peer-data-[variant=inset]:shadow-none md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border`).
  - Üst başlık çubuğu `h-14 border-b border-border` içinde `SidebarTrigger` + `Separator` + `DashboardBreadcrumb` taşır.
  - İçerik alanı `mx-auto w-full max-w-6xl space-y-6` ritmini korur.
- **Koşullu Tenant Switcher:** Restoran sayısı `1` ise `SidebarHeader` içinde dropdown veya ok ikonu render edilmez; yalnızca düz statik restoran logosu/monogramı ve adı görünür.
- **Zorunlu Sayfa İskeleti:**
  - Her sayfa üstte ortak `<PageHeader title="..." description="..." actions={...} />` bileşeniyle başlar.
  - Boş listeler her zaman ortak `<EmptyState />` (`border-dashed border-border bg-muted/20`) bileşenini kullanır.
- **Form ve Ayar Düzeni (Kart İçinde Kart Yasağı):**
  - Uzun ayar formlarını kalın ayrı kartlara boğma. Masaüstünde **2 sütunlu ayar satırları** kullan (`grid-cols-1 lg:grid-cols-3 gap-6`: sol `1` sütun başlık + kısa açıklama, sağ `2` sütun form alanları) ve bölümleri `Separator` ile ayır.
- **Liste Yoğunluğu (Menü, Kategori, Ürün):**
  - Büyük boşluklu kart ızgaraları yerine tek bir `rounded-lg border border-border bg-card divide-y divide-border` çerçevesi içinde kompakt, hizalı satırlar kullan:
    `[Drag Handle] [40x40 Kare Görsel] [Başlık + Tek Satır Meta] ... [tabular-nums Fiyat] [Kompakt Switch] [Aksiyonlar]`
- **Standart Kontrol Yüksekliği (`--control-height: 2.5rem` / `40px`):**
  - Yönetim panellerindeki (`/dashboard`, `/onboarding`, `/login`) tüm butonlar, ikon butonları, metin girişleri (`Input`), seçiciler (`SelectTrigger`), sekme çubukları (`TabsList` / `TabsTrigger`), kenar menü satırları (`SidebarMenuButton`) ve buton benzeri etkileşimli kontroller hem masaüstünde hem mobilde merkezî `--control-height` (`40px`) token'ını kullanır.

---

## 4. Herkese Açık QR Menü Standartları (`/qr/[slug]/**`)

QR menü bir "admin paneli" gibi değil, **editöryal ve matbaa kalitesinde sade bir restoran menüsü** gibi görünmelidir:

- **Marka Renk Enjeksiyonu:** Restoranın `branding` renkleri yalnızca sarmalayıcıdaki CSS değişkenleri (`--brand-primary`, `--brand-accent`, `--brand-bg`) üzerinden uygulanır; arka plan okunabilirliğini ve WCAG kontrastını bozacak aşırı doygun bloklardan kaçınılır.
- **Bileşen Dili:** Kalın kutu-kutu gölgeli kartlar yerine temiz boşluklar, ince `1px` ayırıcı çizgiler (`divide-y` veya hafif `border-border/70`), net tipografi ve sağa/alta düzgün hizalanmış `tabular-nums` fiyatlar kullanılır.
- **Mobil-Öncelikli Akış:**
  - Maksimum okuma genişliği `max-w-3xl mx-auto` (masaüstünde ferah, mobilde kenardan kenara temiz boşluklu).
  - Yapışkan üst bar ve yatay kaydırılabilir kategori çubuğu (`sticky top-0 backdrop-blur-sm bg-background/95 border-b border-border`) — sıfır ağır gölge.
  - Ürün görselleri sabit en-boy oranlı (`aspect-square` veya `aspect-[4/3]`, `object-cover`, `rounded-md border border-border/60`), görseli olmayan ürünlerde gereksiz boş gri kutu bırakılmaz.
- **Responsive Ürün Detayı:**
  - Masaüstü (`>= 768px`): shadcn `Dialog` (modal, temiz `border`, `max-w-lg`).
  - Mobil (`< 768px`): `vaul` `Drawer` (alttan açılan, üstte tutma çubuğu, `max-h-[85vh] overflow-y-auto`, tek elle kolay kapatılabilir).
- **Durum ve Alerjen Sunumu:**
  - `isSoldOut: true` ürünler görselde hafif soluklaştırılır ve net **"Tükendi"** rozeti taşır.
  - TGK 14 alerjen uyarıları detay görünümünde düşük gürültülü, yüksek okunabilirlikli ince kenarlıklı bir bilgi bandında listelenir.

---

## 5. Faz Sonu Görsel Kontrol (Ajan Öz-Denetimi)

Yeni bir UI bileşeni veya sayfa yazdıktan sonra teslim etmeden önce şunları doğrula:
1. Yeni eklenen dosyalarda sabit nötr renk (`bg-white`, `text-gray-*`, `border-slate-*`), dekoratif `shadow-*` veya `bg-gradient-*` yok.
2. Tüm fiyat, saat ve sayaçlarda `tabular-nums` var.
3. `375px` mobil ve `1280px` masaüstü genişliklerinde yatay taşma (`overflow-x`) oluşmuyor.