"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

type PremiumState = {
  permanentTemplates: boolean;
  aiStyleExpiresAt: string | null;
};

export function usePremium() {
  const [premium, setPremium] = useState<PremiumState>({
    permanentTemplates: false,
    aiStyleExpiresAt: null,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const supabase = createClient();

    let cancelled = false;
    let running = false;

    async function loadPremium() {
      if (running) return;
      running = true;

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!user || authError?.name === "AuthSessionMissingError") {
          if (!cancelled) {
            setPremium({
              permanentTemplates: false,
              aiStyleExpiresAt: null,
            });
            setError(null);
          }

          return;
        }

        if (authError) throw authError;

        const { data, error: queryError } = await supabase
          .from("user_entitlements")
          .select("templates_unlocked, ai_style_expires_at")
          .eq("user_id", user.id)
          .maybeSingle();

        if (queryError) throw queryError;

        if (!cancelled) {
          setPremium({
            permanentTemplates: data?.templates_unlocked === true,
            aiStyleExpiresAt: data?.ai_style_expires_at ?? null,
          });
          setError(null);
        }
      } catch {
        if (!cancelled) {
          // Gagal membaca status: jangan memberikan akses baru.
          setPremium({
            permanentTemplates: false,
            aiStyleExpiresAt: null,
          });
          setError("Status Premium belum bisa dimuat.");
        }
      } finally {
        running = false;

        if (!cancelled) {
          setCurrentTime(Date.now());
          setIsLoading(false);
        }
      }
    }

    void loadPremium();

    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());

      if (document.visibilityState === "visible") {
        void loadPremium();
      }
    }, 10_000);

    function handleFocus() {
      void loadPremium();
    }

    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const aiStyleActive =
    currentTime > 0 &&
    premium.aiStyleExpiresAt !== null &&
    Date.parse(premium.aiStyleExpiresAt) > currentTime;

  const templatesUnlocked = premium.permanentTemplates || aiStyleActive;

  const isPremium = premium.permanentTemplates || aiStyleActive;

  return {
    isPremium,
    templatesUnlocked,
    permanentTemplates: premium.permanentTemplates,
    aiStyleActive,
    aiStyleExpiresAt: premium.aiStyleExpiresAt,
    isLoading,
    error,
  };
}
