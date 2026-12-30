"use client";

import { useRouter } from "next/navigation";

import {
  deleteDraft,
  getDrafts,
  type DeckDraft,
} from "@/lib/utils/draftStorage";

import { useCallback, useEffect, useRef, useState } from "react";
import { FREE_DECK_LIMIT, useDecksUsed } from "@/lib/hooks/useDecksUsed";
import { usePremium } from "@/lib/hooks/usePremium";
import { createClient } from "@/lib/supabase/client";

import DashboardHeader from "./sections/DashboardHeader";
import CreateDeckButton from "./sections/CreateDeckButton";
import DeckCard from "./sections/DeckCard";
import DeckEmptyState from "./sections/DeckEmptyState";

import type { Deck } from "./data/dashboard-types";
import { INITIAL_DECKS } from "./data/dashboard-types";

export default function DashboardPage() {
  const router = useRouter();

  const [decks, setDecks] = useState<Deck[]>(INITIAL_DECKS);

  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [selectedDraft, setSelectedDraft] = useState<DeckDraft | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    decksUsed,
    isLoading: isQuotaLoading,
    error: quotaError,
  } = useDecksUsed();
  const { isPremium, isLoading: isPremiumLoading } = usePremium();

  const [drafts, setDrafts] = useState<DeckDraft[]>([]);
  const [isDraftsLoading, setIsDraftsLoading] = useState(true);

  const loadDrafts = useCallback(async () => {
    try {
      const data = await getDrafts();
      setDrafts(data);
    } catch {
      setDrafts([]);
    } finally {
      setIsDraftsLoading(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function fetchDrafts() {
      try {
        const data = await getDrafts();
        if (!cancelled) {
          setDrafts(data);
        }
      } catch {
        if (!cancelled) {
          setDrafts([]);
        }
      } finally {
        if (!cancelled) {
          setIsDraftsLoading(false);
        }
      }
    }

    void fetchDrafts();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void fetchDrafts();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  function handleOpenProfile() {
    router.push("/profile");
  }

  function handleStartCreate() {
    if (isQuotaLoading || isPremiumLoading) {
      return;
    }

    // Paket gratis hanya untuk 2 deck yang sudah selesai diunduh.
    if (!isPremium && decksUsed >= FREE_DECK_LIMIT) {
      router.push("/payment");
      return;
    }

    router.push("/template");
  }

  function showToast(message: string) {
    setToast(message);

    if (toastTimer.current) clearTimeout(toastTimer.current);

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }

  function handleOpenDraft(draft: DeckDraft) {
    const mode = draft.status === "selesai" ? "&mode=selesai" : "";

    router.push(
      `/editor?deckId=${draft.id}&template=${draft.templateKey}${mode}`,
    );
  }

  async function handleDeleteDraft(draftId: string) {
    const ok = await deleteDraft(draftId);

    if (!ok) {
      showToast("Gagal menghapus draft deck");
      return;
    }

    await loadDrafts();
    showToast("Draft deck berhasil dihapus");
  }

  function handleDeleteDeck() {
    if (!selectedDeck) return;

    setDecks((currentDecks) =>
      currentDecks.filter((deck) => deck.id !== selectedDeck.id),
    );

    showToast(`Deck "${selectedDeck.title}" berhasil dihapus`);
    setSelectedDeck(null);
  }

  return (
    <main className="relative min-h-dvh bg-surface pb-10 pt-24 text-ink">
      <DashboardHeader
        deckCount={drafts.length + decks.length}
        onOpenProfile={handleOpenProfile}
      />

      <div className="mx-auto w-full max-w-md px-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight">Studio Kartu</h1>

            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-primary">
              Koleksi Pribadi
            </span>
          </div>

          <p className="text-card-title font-semibold text-ink-soft">
            {isQuotaLoading || isPremiumLoading
              ? "Memuat kuota..."
              : isPremium
                ? "Akses Tanpa Batas"
                : decksUsed >= FREE_DECK_LIMIT
                  ? "Kuota Gratis Habis"
                  : `Buat ${FREE_DECK_LIMIT - decksUsed} deck gratis`}
          </p>
        </div>

        {quotaError && (
          <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
            {quotaError}
          </p>
        )}

        <div className="mb-4">
          <CreateDeckButton onClick={handleStartCreate} />
        </div>

        {!isDraftsLoading && drafts.length > 0 && (
          <section className="mb-4">
            <h2 className="mb-2 text-sm font-bold text-ink">Draft Tersimpan</h2>

            <div className="grid grid-cols-2 gap-3.5">
              {drafts.map((draft) => {
                const firstCard = draft.cards[0];

                return (
                  <DeckCard
                    key={draft.id}
                    deck={{
                      id: draft.id,
                      title: draft.title,
                      image: firstCard?.image ?? "",
                      cardCount: draft.cards.length,
                      status:
                        draft.status === "selesai" ? "Siap Cetak" : "Draft",
                      timeLabel: new Date(draft.updatedAt).toLocaleDateString(
                        "id-ID",
                        {
                          day: "numeric",
                          month: "short",
                        },
                      ),
                    }}
                    onOpenDeck={() => handleOpenDraft(draft)}
                    onOpenMenu={() => {
                      setSelectedDeck(null);
                      setSelectedDraft(draft);
                    }}
                  />
                );
              })}
            </div>
          </section>
        )}

        {decks.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5">
            {decks.map((deck) => (
              <DeckCard
                key={deck.id}
                deck={deck}
                onOpenDeck={() => router.push("/editor")}
                onOpenMenu={setSelectedDeck}
              />
            ))}
          </div>
        ) : !isDraftsLoading && drafts.length === 0 ? (
          <DeckEmptyState onCreateDeck={handleStartCreate} />
        ) : isDraftsLoading ? (
          <p className="py-10 text-center text-xs font-semibold text-ink-soft">
            Memuat daftar deck...
          </p>
        ) : null}
      </div>

      {selectedDraft && (
        <>
          <button
            type="button"
            aria-label="Tutup menu draft"
            onClick={() => setSelectedDraft(null)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="fixed inset-x-4 bottom-6 z-50 mx-auto w-full max-w-44 rounded-xl bg-surface-card py-1.5 text-left shadow-card-strong">
            <button
              type="button"
              onClick={() => {
                const draftToOpen = selectedDraft;
                setSelectedDraft(null);
                handleOpenDraft(draftToOpen);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              ↗ Buka Draft
            </button>

            <div className="my-1 h-px bg-surface-muted" />

            <button
              type="button"
              onClick={() => {
                const draftToDelete = selectedDraft;
                setSelectedDraft(null);
                if (window.confirm(`Hapus draft "${draftToDelete.title}"?`)) {
                  handleDeleteDraft(draftToDelete.id);
                }
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
            >
              🗑 Hapus Draft
            </button>
          </div>
        </>
      )}

      {selectedDeck && (
        <>
          <button
            type="button"
            aria-label="Tutup menu deck"
            onClick={() => setSelectedDeck(null)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="fixed inset-x-4 bottom-6 z-50 mx-auto w-full max-w-44 rounded-xl bg-surface-card py-1.5 text-left shadow-card-strong">
            <button
              type="button"
              onClick={() => {
                setSelectedDeck(null);
                showToast("Prototype: Ubah Nama Deck belum tersedia.");
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              ✎ Ubah Nama
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedDeck(null);
                showToast("Prototype: Duplikasi Deck belum tersedia.");
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted"
            >
              ⧉ Duplikasi
            </button>

            <div className="my-1 h-px bg-surface-muted" />

            <button
              type="button"
              onClick={handleDeleteDeck}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
            >
              🗑 Hapus Deck
            </button>
          </div>
        </>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-dark px-4 py-2.5 text-xs font-semibold text-dark-text shadow-card-strong"
        >
          <span className="text-primary-soft">✓</span>
          {toast}
        </div>
      )}
    </main>
  );
}
