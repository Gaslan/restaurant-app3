import {
  Building2,
  GripVertical,
  Printer,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Fotoğraftan AI Menü İçe Aktarma",
    description:
      "Kağıt menü fotoğrafını veya PDF'ini yükleyin; kategori, ürün, fiyat ve alerjen taslağı saniyeler içinde oluşsun.",
  },
  {
    icon: TrendingUp,
    title: "Toplu Fiyat Güncelleme",
    description:
      "Tüm menüye veya tek kategoriye yüzdelik ya da sabit artış ve 5/10 TL yuvarlama uygulayın; onaylamadan önce önizleyin.",
  },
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

export function MarketingFeatures() {
  return (
    <section
      id="ozellikler"
      className="scroll-mt-20 border-t border-border py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Menü yönetimini hızlandıran her araç tek panelde
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            İlk kurulumdan günlük fiyat güncellemelerine ve masa baskısına kadar
            tüm operasyonlar için yalın ve pratik bir iş akışı.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="bg-card p-6">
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
      </div>
    </section>
  );
}
