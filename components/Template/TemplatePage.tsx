"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

import TemplateHeader from "./sections/TemplateHeader";
import TemplateGrid from "./sections/TemplateGrid";
import QualityBanner from "./sections/QualityBanner";
import PremiumSheet from "./modals/PremiumSheet";

import type { Template } from "./data/template-types";
import { TEMPLATES } from "./data/template-types";
import { usePremium } from "@/lib/hooks/usePremium";

export default function TemplatePage() {
  const router = useRouter();

  const [selectedTemplate, setSelectedTemplate] =
    useState<Template["key"]>("tcg");

  const [isAiEnabled, setIsAiEnabled] = useState(true);

  const [isPremiumSheetOpen, setIsPremiumSheetOpen] = useState(false);

  const { templatesUnlocked, isLoading: isPremiumLoading } = usePremium();

  function handleSelectTemplate(template: Template) {
    setSelectedTemplate(template.key);

    // Tunggu status premium selesai dimuat sebelum membuka sheet pembelian.
    if (template.isPremium && isPremiumLoading) {
      return;
    }

    // Template premium hanya membuka sheet pembelian bila belum terbuka.
    if (template.isPremium && !templatesUnlocked) {
      setIsPremiumSheetOpen(true);
    }
  }

  function handleUseTemplate() {
    const template = TEMPLATES.find((item) => item.key === selectedTemplate);

    if (!template) return;

    // Tunggu status premium selesai dimuat sebelum memutuskan akses.
    if (template.isPremium && isPremiumLoading) {
      return;
    }

    // Template premium membuka sheet bila belum dimiliki.
    if (template.isPremium && !templatesUnlocked) {
      setIsPremiumSheetOpen(true);
      return;
    }

    // Template gratis atau premium yang sudah terbuka masuk ke Editor.
    const aiQuery =
      template.key === "tcg" ? `&ai=${isAiEnabled ? "1" : "0"}` : "";
    router.push(`/editor?template=${template.key}${aiQuery}`);
  }

  return (
    <main className="relative min-h-dvh bg-surface pb-36 pt-20 text-ink">
      <TemplateHeader onBack={() => router.push("/")} />

      <div className="mx-auto w-full max-w-md px-4 pb-4 pt-4">
        <TemplateGrid
          templates={TEMPLATES}
          selectedTemplate={selectedTemplate}
          onSelectTemplate={handleSelectTemplate}
          isPremiumUnlocked={templatesUnlocked}
          isLoadingPremium={isPremiumLoading}
        />

        <QualityBanner />
      </div>

      {isPremiumSheetOpen && (
        <PremiumSheet
          onClose={() => setIsPremiumSheetOpen(false)}
          onContinuePayment={() => {
            setIsPremiumSheetOpen(false);

            router.push("/payment?product=template");
          }}
        />
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 bg-surface/90 px-4 pb-[env(safe-area-inset-bottom)] pt-3 shadow-card-strong backdrop-blur-xl">
        {selectedTemplate === "tcg" && (
          <section className="my-2 flex items-center justify-between gap-3 rounded-xl bg-surface-card p-3.5 shadow-card">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-primary" aria-hidden="true">
                  ✦
                </span>
                <span className="text-xs font-bold text-ink">
                  Generate Teks AI
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isAiEnabled
                      ? "bg-primary-soft text-primary-deep"
                      : "bg-surface-muted text-ink-soft"
                  }`}
                >
                  {isAiEnabled ? "ON" : "OFF"}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-ink-soft">
                {isAiEnabled
                  ? "Nama, skill, dan rarity dibuat otomatis dari foto."
                  : "Nonaktif — kamu bisa isi teks kartu secara manual."}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isAiEnabled}
              aria-label="Aktifkan atau nonaktifkan Generate Teks AI"
              onClick={() => setIsAiEnabled((current) => !current)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                isAiEnabled ? "bg-primary" : "bg-surface-muted"
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface-card shadow-sm transition-transform ${
                  isAiEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </section>
        )}

        <div className="mx-auto max-w-md pb-3">
          <button
            type="button"
            onClick={handleUseTemplate}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-bold text-white shadow-button transition-transform active:scale-[0.98]"
          >
            Gunakan Template
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </main>
  );
}
