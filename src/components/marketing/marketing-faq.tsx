"use client";

import { useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    question:
      "QR kodumu bastırdıktan sonra fiyat veya ürün değiştirirsem QR kod değişir mi?",
    answer:
      "Hayır. QR kodunuz restoranınızın sabit adresine (/qr/[slug]) yönlenir. Fiyat, stok veya ürün güncellemeleriniz aynı QR kod üzerinden anında güncel görünür.",
  },
  {
    question: "Ücretsiz planda süre sınırı veya ürün limiti var mı?",
    answer:
      "Hayır. 1 restoran için dijital QR menü, sınırsız menü/kategori/ürün, TGK 14 alerjen yönetimi, toplu fiyat güncelleme ve PDF masa kartı çıktısı süre sınırı olmadan ücretsizdir.",
  },
  {
    question: "Müşterilerimin uygulama indirmesi gerekiyor mu?",
    answer:
      "Hayır. Misafirleriniz telefon kamerasıyla masadaki QR kodu okuttuğunda menü doğrudan mobil tarayıcıda açılır.",
  },
  {
    question: "Kağıt menümü tek tek elle girmek zorunda mıyım?",
    answer:
      "Hayır. AI Menü İçe Aktarma aracıyla mevcut kağıt menünüzün fotoğrafını veya PDF dosyasını yükleyebilir, çıkarılan kategorileri, fiyatları ve alerjen tahminlerini kontrol edip tek tıkla kaydedebilirsiniz.",
  },
  {
    question: "Fiyat güncellemelerini tek tek yapmak zorunda mıyım?",
    answer:
      "Hayır. Toplu Fiyat Güncelleme aracıyla tüm menüye veya seçtiğiniz tek bir kategoriye yüzdelik ya da sabit tutarlı artış uygulayabilir, 5/10 ₺ yuvarlama kuralıyla önizleyip tek tıkla yayınlayabilirsiniz.",
  },
  {
    question: "Mevcut Google hesabımla nasıl başlarım?",
    answer:
      "\"Ücretsiz Başla\" butonuna tıklayıp Google hesabınızla tek adımda giriş yapabilirsiniz. Ardından ilk restoranınızı oluşturup hemen menünüzü hazırlamaya başlarsınız.",
  },
] as const;

export function MarketingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="sss"
      className="scroll-mt-20 border-t border-border bg-background py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <div>
              <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                Merak Edilenler
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Sıkça sorulan sorular
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Kurulum, QR kod baskısı, toplu fiyat güncelleme ve plan
                limitleri hakkında en çok merak edilen yanıtlar.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-primary" />
                <span>Hızlı Geçiş Desteği</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Mevcut kağıt veya PDF menünüzün fotoğrafını yükleyerek birkaç
                dakika içinde dijital menünüze geçiş yapabilirsiniz.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {FAQ_ITEMS.map((item, index) => {
                const isOpen = openIndex === index;
                const panelId = `faq-panel-${index}`;
                const buttonId = `faq-button-${index}`;

                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      id={buttonId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenIndex((prev) => (prev === index ? null : index))
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted/40 sm:px-6 sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                    {isOpen ? (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6"
                      >
                        {item.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
