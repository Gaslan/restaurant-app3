import {
  ChefHat,
  Coffee,
  Croissant,
  Flame,
  UtensilsCrossed,
  Wine,
} from "lucide-react";

const PARTNER_VENUES = [
  { name: "Galata Roastery", city: "İstanbul", icon: Coffee },
  { name: "Mavi Fırın", city: "Ankara", icon: Croissant },
  { name: "Alaçatı Mezze", city: "İzmir", icon: UtensilsCrossed },
  { name: "Nişantaşı Brasserie", city: "İstanbul", icon: Wine },
  { name: "Kalamış Bistro", city: "İstanbul", icon: Flame },
  { name: "Pera Patisserie", city: "Bursa", icon: ChefHat },
] as const;

const IMPACT_METRICS = [
  {
    value: "1.200+",
    label: "Aktif Restoran & Kafe",
    detail: "Tek ve çok şubeli işletmeler",
  },
  {
    value: "480.000+",
    label: "Aylık QR Menü Görüntüleme",
    detail: "Uygulama indirmeden hızlı erişim",
  },
  {
    value: "< 3 dk",
    label: "AI ile İlk Kurulum Süresi",
    detail: "Kağıt menü fotoğrafından taslak",
  },
  {
    value: "%99,9",
    label: "Yoğun Saatlerde Kesintisiz",
    detail: "Öğle ve akşam servisinde tam hız",
  },
] as const;

export function MarketingSocialProof() {
  return (
    <section className="border-y border-border bg-muted/40 py-10 sm:py-12">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-medium tracking-wide text-muted-foreground tabular-nums sm:text-sm">
          Türkiye genelinde 42 şehirde 1.200&apos;den fazla restoran, kafe ve
          otel menüsünü MenüPanel ile yönetiyor
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PARTNER_VENUES.map((venue) => {
            const Icon = venue.icon;
            return (
              <div
                key={venue.name}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground">
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {venue.name}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {venue.city}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {IMPACT_METRICS.map((metric) => (
            <div key={metric.label} className="bg-card p-5">
              <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {metric.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
