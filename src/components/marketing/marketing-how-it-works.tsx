import { Check, LogIn, Printer, Sparkles } from "lucide-react";

const STEPS = [
  {
    number: "01",
    icon: LogIn,
    title: "Google ile Giriş & Restoranını Kur",
    description:
      "1 dakikada logonuzu, marka renklerinizi, çalışma saatlerinizi ve para biriminizi ayarlayın.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Menünü Oluştur veya Fotoğraftan Aktar",
    description:
      "Ürünlerinizi varyasyon ve alerjenleriyle girin ya da kağıt menü fotoğrafınızdan AI ile otomatik taslak çıkarın.",
  },
  {
    number: "03",
    icon: Printer,
    title: "Masa Kartını Yazdır & Yayınla",
    description:
      "A6 veya masa çadırı PDF'inizi indirip masalara yerleştirin; değişiklikleriniz her zaman aynı QR kodda güncel kalsın.",
  },
] as const;

const GUARANTEES = [
  "Baskı masrafı yok",
  "Ek donanım gerektirmez",
  "Aynı QR kod ömür boyu geçerli",
] as const;

export function MarketingHowItWorks() {
  return (
    <section
      id="nasil-calisir"
      className="scroll-mt-20 bg-foreground py-16 text-background sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-md border border-background/20 bg-background/10 px-2.5 py-1 text-xs font-medium text-background">
            Hızlı Başlangıç
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            3 adımda tüm masalarınız dijitalde
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-background/75 sm:text-base">
            Teknik kurulum veya uzun eğitim süreçleri olmadan dakikalar içinde
            masalarınıza QR menü yerleştirin.
          </p>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.number}
                className="flex flex-col justify-between rounded-xl border border-background/15 bg-background/5 p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-2xl font-semibold tracking-tight tabular-nums text-background">
                      {step.number}
                    </span>
                    <span className="flex size-9 items-center justify-center rounded-lg border border-background/15 bg-background/10 text-background">
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-tight text-background">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-background/75">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-background/15 pt-6 text-xs font-medium text-background/80 sm:text-sm">
          {GUARANTEES.map((item) => (
            <li key={item} className="inline-flex items-center gap-2">
              <Check className="size-4 shrink-0 text-emerald-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
