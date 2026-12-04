import {
  ArrowRight,
  Building2,
  GripVertical,
  Printer,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const SECONDARY_FEATURES = [
  {
    icon: ShieldAlert,
    title: "TGK 14 Alerjen & Anlık Filtre",
    description:
      "Türk Gıda Kodeksi'ne uygun 14 zorunlu alerjen, beslenme etiketleri ve Türkçe uyumlu anlık arama sunun.",
  },
  {
    icon: Printer,
    title: "Baskıya Hazır A6 & Masa Çadırı PDF",
    description:
      "Logonuz, marka renginiz ve Wi-Fi bilginizle tekli A6, A4'te 4'lü kesim çizgili veya çift yüzlü katlanabilir masa çadırı PDF indirin.",
  },
  {
    icon: GripVertical,
    title: "Sürükle-Bırak & Anlık Stok",
    description:
      "Kategori ve ürünleri sürükleyip sıralayın; biten ürünleri tek tıkla \"Tükendi\" yapın, saniyeler içinde QR menüye yansısın.",
  },
  {
    icon: Building2,
    title: "Çoklu Şube & Para Birimi",
    description:
      "Restoran bazlı para birimi (TRY, USD, EUR, GBP), OpenStreetMap harita konumu, Google Yorum ve tek panelden şube yönetimi.",
  },
] as const;

const SECTORS = [
  "Restoranlar",
  "Kafeler & Kahveciler",
  "Pastaneler & Fırınlar",
  "Butik Oteller",
  "Beach & Lounge",
  "Zincir İşletmeler",
] as const;

export function MarketingFeatures() {
  return (
    <section
      id="ozellikler"
      className="scroll-mt-20 border-t border-border bg-muted/30 py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Kapsamlı Yetenek Seti
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Menü yönetimini hızlandıran her araç tek panelde
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            İlk kurulumdan günlük fiyat güncellemelerine ve masa baskısına kadar
            tüm operasyonlar için yalın ve pratik bir iş akışı.
          </p>
        </div>

        {/* Üstte 2 Geniş Öne Çıkan Bento Kartı */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 sm:p-7">
            <div>
              <div className="flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                <Sparkles className="size-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                Fotoğraftan AI Menü İçe Aktarma
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Kağıt menü fotoğrafını veya PDF&apos;ini yükleyin; kategori,
                ürün, fiyat ve TGK alerjen taslağı saniyeler içinde oluşsun.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs font-medium text-foreground">
              <span className="rounded border border-border bg-card px-2.5 py-1">
                Fotoğraf Yükle
              </span>
              <ArrowRight className="size-3.5 text-muted-foreground" />
              <span className="rounded border border-border bg-card px-2.5 py-1">
                AI Ayrıştır
              </span>
              <ArrowRight className="size-3.5 text-muted-foreground" />
              <span className="rounded border border-emerald-600/30 bg-emerald-500/15 px-2.5 py-1 text-emerald-600">
                Tek Tıkla Yayınla
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 sm:p-7">
            <div>
              <div className="flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                <TrendingUp className="size-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                Toplu Fiyat Güncelleme &amp; Önizleme
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Tüm menüye veya tek kategoriye yüzdelik ya da sabit artış ve
                5/10 TL yuvarlama uygulayın; onaylamadan önce tüm farkları
                önizleyin.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-3 text-xs font-medium">
              <span className="tabular-nums text-foreground">
                +%15 Artış · Yukarı 5 ₺ Yuvarla
              </span>
              <span className="rounded bg-emerald-500/15 px-2.5 py-1 tabular-nums text-emerald-600">
                42 Ürün Önizlendi
              </span>
            </div>
          </div>
        </div>

        {/* Alt 4'lü Kart Izgarası */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SECONDARY_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-border bg-card p-6"
              >
                <div className="flex size-9 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground">
                  <Icon className="size-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Sektör Uyumluluk Şeridi */}
        <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center">
          <p className="text-sm font-semibold text-foreground">
            Her ölçekte yeme-içme işletmesine uygun
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {SECTORS.map((sector) => (
              <span
                key={sector}
                className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground"
              >
                {sector}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
