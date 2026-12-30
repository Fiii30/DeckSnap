"use client";

import { useCallback, useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";

export const FREE_DECK_LIMIT = 2;
export const QUOTA_UPDATED_EVENT = "decksnap-quota-updated";

export function dispatchQuotaUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(QUOTA_UPDATED_EVENT));
  }
}

type QuotaQueryResult = {
  count: number;
  error: string | null;
};

async function queryFreeDecksUsed(
  supabase: ReturnType<typeof createClient>,
): Promise<QuotaQueryResult> {
  // Bersihkan key kuota lama dari localStorage agar tidak membingungkan.
  localStorage.removeItem("decksnap-decks-used");
  localStorage.removeItem("decksUsed");

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  // User belum login bukan error (mis. membuka Dashboard sebelum masuk).
  if (!user || authError?.name === "AuthSessionMissingError") {
    return { count: 0, error: null };
  }

  if (authError) {
    console.error("Gagal memeriksa sesi pengguna:", authError.message);
    return { count: 0, error: "Sesi pengguna belum bisa diperiksa." };
  }

  const { data, error: queryError } = await supabase
    .from("user_entitlements")
    .select("free_decks_used")
    .eq("user_id", user.id)
    .maybeSingle();

  if (queryError) {
    const code = queryError.code;
    const message = queryError.message ?? "";

    console.error("Gagal memuat kuota deck:", {
      code,
      message,
      details: queryError.details,
      hint: queryError.hint,
    });

    if (
      code === "42703" ||
      code === "42P01" ||
      code === "PGRST204" ||
      code === "PGRST205" ||
      message.includes("free_decks_used")
    ) {
      return {
        count: 0,
        error:
          "Kolom free_decks_used belum tersedia di Supabase. Jalankan supabase/schema.sql di SQL Editor.",
      };
    }

    return { count: 0, error: "Kuota deck belum bisa dimuat." };
  }

  const count = Number(data?.free_decks_used ?? 0);
  return {
    count: Number.isFinite(count) && count > 0 ? count : 0,
    error: null,
  };
}

export const useDecksUsed = () => {
  const [decksUsed, setDecksUsed] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDecksUsed = useCallback(async () => {
    const supabase = createClient();

    try {
      const result = await queryFreeDecksUsed(supabase);
      setDecksUsed(result.count);
      setError(result.error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function fetchDecksUsed() {
      try {
        const result = await queryFreeDecksUsed(supabase);
        if (!cancelled) {
          setDecksUsed(result.count);
          setError(result.error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchDecksUsed();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void fetchDecksUsed();
    });

    function handleRefresh() {
      void fetchDecksUsed();
    }

    window.addEventListener("focus", handleRefresh);
    window.addEventListener(QUOTA_UPDATED_EVENT, handleRefresh);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener(QUOTA_UPDATED_EVENT, handleRefresh);
    };
  }, []);

  return {
    decksUsed,
    setDecksUsed,
    isLoading,
    error,
    refreshDecksUsed: loadDecksUsed,
  };
};
  