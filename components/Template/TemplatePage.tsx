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
    router.push(`/editor?template=${template.key}`);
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
