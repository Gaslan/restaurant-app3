import { Quote, Star } from "lucide-react";

const TESTIMONIALS = [
  {
    name: "Emre Karahan",
    role: "Kurucu",
    venue: "Galata Roastery · İstanbul",
    initials: "EK",
    impact: "Kurulum: 4 dk",
    quote:
      "Kağıt menümüzün iki fotoğrafını yükledik, 65 ürün fiyatlarıyla birlikte saniyeler içinde çıktı. Hafta sonu yoğunluğunda biten tatlıları tek tıkla 'Tükendi' yapmak servis ekibini inanılmaz rahatlattı.",
  },
  {
    name: "Selin Demirtaş",
    role: "İşletme Müdürü",
    venue: "Alaçatı Mezze · İzmir",
    initials: "SD",
    impact: "TGK 14 Uyumlu",
    quote:
      "Yaz sezonunda misafirler sürekli alerjen ve Wi-Fi şifresi soruyordu. Şimdi QR menüdeki gluten filtresinden kendileri bakıyor, Wi-Fi şifresini tek dokunuşla kopyalıyorlar.",
  },
  {
    name: "Murat Aydın",
    role: "Operasyon Direktörü",
    venue: "Mavi Fırın (4 Şube) · Ankara",
    initials: "MA",
    impact: "4 Şube Tek Panel",
    quote:
      "Maliyet artışlarında tüm şubelerin menülerini yeniden bastırmak büyük yüktü. Toplu fiyat güncellemesiyle dakikada fiyat yenileyip A4'te 4'lü kesim çizgili PDF'i kendimiz basıyoruz.",
  },
] as const;

export function MarketingTestimonials() {
  return (
    <section
      id="yorumlar"
      className="scroll-mt-20 border-t border-border bg-background py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              İşletme Deneyimleri
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              İşletme sahiplerinin tercih etme sebebi
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tek şubeli kafelerden çok şubeli restoran gruplarına kadar günlük
              operasyonda sağlanan somut hız ve tasarruf.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <div>
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="size-3.5 fill-amber-500 text-amber-500"
                  />
                ))}
              </div>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                240+ doğrulanmış değerlendirme
              </p>
            </div>
            <span className="border-l border-border pl-3 text-xl font-semibold tabular-nums text-foreground">
              4,9 / 5
            </span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <article
              key={item.name}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Quote className="size-5 text-primary" />
                  <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium tabular-nums text-emerald-600">
                    {item.impact}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-foreground">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted/40 text-xs font-semibold text-foreground">
                  {item.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.role} · {item.venue}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
