const STEPS = [
  {
    number: "01",
    title: "Google ile Giriş & Restoranını Kur",
    description:
      "1 dakikada logonuzu, marka renklerinizi, çalışma saatlerinizi ve para biriminizi ayarlayın.",
  },
  {
    number: "02",
    title: "Menünü Oluştur veya Fotoğraftan Aktar",
    description:
      "Ürünlerinizi varyasyon ve alerjenleriyle girin ya da kağıt menü fotoğrafınızdan AI ile otomatik taslak çıkarın.",
  },
  {
    number: "03",
    title: "Masa Kartını Yazdır & Yayınla",
    description:
      "A6 veya masa çadırı PDF'inizi indirip masalara yerleştirin; değişiklikleriniz her zaman aynı QR kodda güncel kalsın.",
  },
] as const;

export function MarketingHowItWorks() {
  return (
    <section
      id="nasil-calisir"
      className="scroll-mt-20 border-t border-border py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            3 adımda yayına hazır
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Teknik kurulum veya uzun eğitim süreçleri olmadan dakikalar içinde
            masalarınıza QR menü yerleştirin.
          </p>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-lg border border-border bg-card p-6"
            >
              <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
