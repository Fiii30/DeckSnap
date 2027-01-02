"use client";

import { useEffect, useRef, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { exportDeckToPdf, exportDeckToZip } from "@/lib/utils/exportDeck";
import {
  dispatchQuotaUpdated,
  FREE_DECK_LIMIT,
  useDecksUsed,
} from "@/lib/hooks/useDecksUsed";
import { usePremium } from "@/lib/hooks/usePremium";

import {
  completeDeckDownload,
  deleteDraft,
  getDraftById,
  saveDraft,
  uploadCardImage,
  type DeckDraft,
  type DraftEditState,
} from "@/lib/utils/draftStorage";

import EditorHeader from "./sections/EditorHeader";
import CardPreview from "./sections/CardPreview";
import CardThumbnails from "./sections/CardThumbnails";
import PhotoStyleSheet from "./sections/PhotoStyleSheet";
import CardEditSheet from "./sections/CardEditSheet";
import DeckMenu from "./modals/DeckMenu";
import RenameDeckModal from "./modals/RenameDeckModal";
import DownloadModal from "./modals/DownloadModal";

import type { Card, CardRole, RarityType } from "./data/editor-types";
import { CARD_LIMITS, INITIAL_DECK, MAX_CARDS } from "./data/editor-types";
import type { Template } from "../Template/data/template-types";
import {
  isRarityAvailable,
  RARITY_LIMITS,
  resolveAvailableRarity,
} from "@/lib/utils/checkRarity";

type EditState = {
  filter: string;
  brightness: number;
  contrast: number;
  saturation: number;
};

const initialEditState: EditState = {
  filter: "none",
  brightness: 100,
  contrast: 100,
  saturation: 100,
};

export default function EditorPage() {
  const router = useRouter();

  const [deck, setDeck] = useState<Card[]>(INITIAL_DECK);
  const [activeIndex, setActiveIndex] = useState(0);

  const [deckTitle, setDeckTitle] = useState("Beginner Deck");
  const [deckTitleInput, setDeckTitleInput] = useState(deckTitle);

  const [openSheet, setOpenSheet] = useState<"photo" | "details" | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [downloadPhase, setDownloadPhase] = useState<"confirm" | "ready">(
    "confirm",
  );

  const [photoTab, setPhotoTab] = useState<"foto" | "gaya">("foto");
  const [selectedStyle, setSelectedStyle] = useState("Original");
  const [applyToAll, setApplyToAll] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isAiPreviewVisible, setIsAiPreviewVisible] = useState(false);

  const searchParams = useSearchParams();

  const templateKey =
    (searchParams.get("template") as Template["key"]) ?? "tcg";

  const isAiTextEnabled =
    templateKey === "tcg" && searchParams.get("ai") !== "0";

  // Menandai apakah editor dibuka dalam mode selesai (read-only).
  const isCompletedMode = searchParams.get("mode") === "selesai";

  const addCardInputRef = useRef<HTMLInputElement | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const card = deck[activeIndex];

  const [toast, setToast] = useState<string | null>(null);

  const [editStates, setEditStates] = useState<Record<string, DraftEditState>>(
    {},
  );

  const editState: EditState = editStates[card.id] ?? initialEditState;

  const [past, setPast] = useState<EditState[]>([]);

  const [future, setFuture] = useState<EditState[]>([]);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const draftId = searchParams.get("deckId") ?? "";

  const [currentDraftId, setCurrentDraftId] = useState(draftId);
  const [isPreviouslyCompleted, setIsPreviouslyCompleted] =
    useState(isCompletedMode);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isConfirmingDownload, setIsConfirmingDownload] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const {
    decksUsed,
    isLoading: isQuotaLoading,
  } = useDecksUsed();
  const { isPremium, isLoading: isPremiumLoading } = usePremium();

  // Memuat draft tersimpan saat dibuka lewat ?deckId=...
  useEffect(() => {
    if (!draftId) return;

    let cancelled = false;

    async function loadDraft() {
      try {
        const draft = await getDraftById(draftId);

        if (cancelled) return;

        if (!draft) {
          setCurrentDraftId("");
          setToast("Draft tidak ditemukan");
          if (toastTimer.current) clearTimeout(toastTimer.current);
          toastTimer.current = setTimeout(() => setToast(null), 2800);
          return;
        }

        const loadedCards =
          draft.cards.length > 0 ? (draft.cards as Card[]) : INITIAL_DECK;

        const loadedEditStates: Record<string, DraftEditState> = {};
        for (const loadedCard of loadedCards) {
          loadedEditStates[loadedCard.id] =
            draft.editStates?.[loadedCard.id] ?? initialEditState;
        }

        setDeck(loadedCards);
        setActiveIndex(0);
        setDeckTitle(draft.title);
        setDeckTitleInput(draft.title);
        setEditStates(loadedEditStates);
        setCurrentDraftId(draft.id);
        setIsPreviouslyCompleted(draft.status === "selesai");
        setPast([]);
        setFuture([]);
      } catch (error) {
        console.error("Gagal memuat draft dari Supabase:", error);
        if (!cancelled) {
          setToast("Gagal memuat draft dari database.");
          if (toastTimer.current) clearTimeout(toastTimer.current);
          toastTimer.current = setTimeout(() => setToast(null), 2800);
        }
      }
    }

    void loadDraft();

    return () => {
      cancelled = true;
    };
  }, [draftId]);

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  function showToast(message: string) {
    setToast(message);

    if (toastTimer.current) clearTimeout(toastTimer.current);

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }

  function updateActiveCard<K extends keyof Card>(key: K, value: Card[K]) {
    setDeck((currentDeck) =>
      currentDeck.map((currentCard, index) =>
        index === activeIndex ? { ...currentCard, [key]: value } : currentCard,
      ),
    );
  }

  async function handleSaveDraft(): Promise<DeckDraft | null> {
    if (isSavingDraft) return null;

    setIsSavingDraft(true);

    try {
      // Simpan hasil edit untuk seluruh kartu di dalam deck.
      const allEditStates: Record<string, DraftEditState> = {};
      for (const deckCard of deck) {
        allEditStates[deckCard.id] =
          editStates[deckCard.id] ?? initialEditState;
      }

      const draft: DeckDraft = {
        id: currentDraftId,
        title: deckTitle,
        templateKey,
        status: isPreviouslyCompleted ? "selesai" : "draft",
        cards: deck,
        editStates: allEditStates,
        updatedAt: new Date().toISOString(),
      };

      const saved = await saveDraft(draft);

      if (!saved) {
        showToast("Gagal menyimpan deck ke database.");
        return null;
      }

      setCurrentDraftId(saved.id);
      setDeck(saved.cards as Card[]);
      const aiQuery =
        saved.templateKey === "tcg" ? `&ai=${isAiTextEnabled ? "1" : "0"}` : "";
      window.history.replaceState(
        null,
        "",
        `/editor?deckId=${saved.id}&template=${saved.templateKey}${aiQuery}${
          saved.status === "selesai" ? "&mode=selesai" : ""
        }`,
      );
      showToast("Draft deck berhasil disimpan");
      return saved;
    } finally {
      setIsSavingDraft(false);
    }
  }

  function selectCard(index: number) {
    setActiveIndex(index);

    setPast([]);
    setFuture([]);

    setIsAiPreviewVisible(false);
  }

  async function handleAddCard(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (deck.length >= MAX_CARDS) {
      alert(`Maksimal ${MAX_CARDS} kartu dalam satu deck.`);
      return;
    }

    setIsUploadingImage(true);
    try {
      const { publicUrl, dataUrl } = await uploadCardImage(file);

      const newCard: Card = {
        ...card,
        id: `card-${crypto.randomUUID()}`,
        image: publicUrl,
        rarity: "COMMON",
        role: "Gana",
        index: `#${String(deck.length + 1).padStart(2, "0")}`,
      };

      setDeck((currentDeck) => [...currentDeck, newCard]);
      setActiveIndex(deck.length);
      if (isAiTextEnabled) {
        void generateCardText(newCard, dataUrl);
      }
    } catch (error) {
      console.error("Gagal upload foto:", error);
      showToast("Gagal mengunggah foto ke penyimpanan.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleReplaceCardImage(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setIsUploadingImage(true);
    try {
      const { publicUrl } = await uploadCardImage(file);
      updateActiveCard("image", publicUrl);
      setIsAiPreviewVisible(false);
      showToast("Foto kartu berhasil diganti");
    } catch (error) {
      console.error("Gagal mengganti foto:", error);
      showToast("Gagal mengunggah foto ke penyimpanan.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleDeleteDeck() {
    if (!window.confirm(`Hapus deck "${deckTitle}"?`)) {
      return;
    }

    if (currentDraftId) {
      const ok = await deleteDraft(currentDraftId);
      if (!ok) {
        showToast("Gagal menghapus deck.");
        return;
      }
    }

    router.push("/");
  }

  function startAi() {
    setIsAiProcessing(true);

    setTimeout(() => {
      setIsAiProcessing(false);
      setIsAiPreviewVisible(true);
    }, 900);
  }

  function applyAi() {
    updateActiveCard("image", card.image);
    setIsAiPreviewVisible(false);
    setOpenSheet(null);
  }

  async function generateCardText(
    targetCard: Card,
    sourceDataUrl?: string,
  ) {
    try {
      setIsAiProcessing(true);

      let base64 = sourceDataUrl ?? targetCard.image;

      if (!base64.startsWith("data:")) {
        const imageResponse = await fetch(targetCard.image);
        const imageBlob = await imageResponse.blob();

        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(imageBlob);
        });
      }

      const [meta, base64Data] = base64.split(",");
      const mimeType = meta.replace("data:", "").replace(";base64", "");

      const response = await fetch("/api/generate-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64Data, mimeType }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Gagal generate");
      }

      setDeck((currentDeck) =>
        currentDeck.map((currentCard) => {
          if (currentCard.id !== targetCard.id) return currentCard;

          const nextRarity = resolveAvailableRarity(
            result.rarity || currentCard.rarity,
            currentDeck,
            currentCard.id,
          );

          return {
            ...currentCard,
            name: (result.name || currentCard.name)
              .trim()
              .slice(0, CARD_LIMITS.nameMaxLength),
            skillTitle: (result.skillTitle || currentCard.skillTitle)
              .trim()
              .slice(0, CARD_LIMITS.skillTitleMaxLength),
            skillDescription: (
              result.skillDescription || currentCard.skillDescription
            )
              .trim()
              .slice(0, CARD_LIMITS.skillDescriptionMaxLength),
            rarity: nextRarity,
          };
        }),
      );
    } catch (error) {
      console.error("AI generate gagal:", error);
      showToast("Gagal generate teks kartu");
    } finally {
      setIsAiProcessing(false);
    }
  }

  function saveDeckTitle() {
    const newName = deckTitleInput.trim();

    if (newName) {
      setDeckTitle(newName);
    }

    setIsRenameOpen(false);
  }

  async function handleConfirmDownload() {
    if (isConfirmingDownload) return;

    if (isQuotaLoading || isPremiumLoading) {
      showToast("Memeriksa status akses...");
      return;
    }

    if (!isPremium && !isPreviouslyCompleted && decksUsed >= FREE_DECK_LIMIT) {
      router.push("/payment");
      return;
    }

    setIsConfirmingDownload(true);

    try {
      const saved = await handleSaveDraft();
      if (!saved) {
        return;
      }

      const result = await completeDeckDownload(saved.id);

      if (result.quotaExceeded) {
        showToast("Kuota gratis habis. Silakan upgrade terlebih dahulu.");
        router.push("/payment");
        return;
      }

      if (!result.ok) {
        showToast(result.error ?? "Gagal memproses kuota deck.");
        return;
      }

      setIsPreviouslyCompleted(true);
      dispatchQuotaUpdated();
      setDownloadPhase("ready");
    } finally {
      setIsConfirmingDownload(false);
    }
  }

  function handleDeleteCard() {
    // Cegah menghapus kartu terakhir.
    if (deck.length <= 1) {
      showToast("Minimal harus ada 1 kartu");
      return;
    }

    const updatedDeck = deck.filter((_, index) => index !== activeIndex);

    const nextActiveIndex = Math.max(0, activeIndex - 1);

    const removedCardId = deck[activeIndex].id;
    setDeck(updatedDeck);
    setActiveIndex(nextActiveIndex);

    setEditStates((current) => {
      const next = { ...current };
      delete next[removedCardId];
      return next;
    });

    setPast([]);
    setFuture([]);

    showToast("Kartu berhasil dihapus");
  }

  async function handleFinishAndDownload() {
    const saved = await handleSaveDraft();
    if (!saved) {
      return;
    }

    setDownloadPhase("confirm");
    setIsDownloadOpen(true);
  }

  function getMountedCardNodes(): HTMLElement[] {
    return cardRefs.current.filter(
      (node): node is HTMLDivElement => node !== null && node.isConnected,
    );
  }

  async function handleExportPdf() {
    try {
      const nodes = getMountedCardNodes();

      await exportDeckToPdf(deckTitle, nodes);

      showToast("PDF berhasil diunduh");
    } catch (error) {
      console.error("Export PDF gagal:", error);
      showToast("Gagal membuat PDF");
    }
  }

  async function handleExportZip() {
    try {
      const nodes = getMountedCardNodes();

      await exportDeckToZip(deckTitle, nodes);

      showToast("ZIP berhasil diunduh");
    } catch {
      showToast("Gagal membuat ZIP");
    }
  }

  function updateEditState(nextState: EditState) {
    setPast((currentPast) => [...currentPast, editState]);

    setFuture([]);

    setEditStates((current) => ({
      ...current,
      [card.id]: nextState,
    }));
  }

  function handleUndo() {
    if (past.length === 0) return;

    const previousState = past[past.length - 1];

    setFuture((currentFuture) => [editState, ...currentFuture]);
    setPast((currentPast) => currentPast.slice(0, -1));
    setEditStates((current) => ({
      ...current,
      [card.id]: previousState,
    }));
  }

  function handleRedo() {
    if (future.length === 0) return;

    const nextState = future[0];

    setPast((currentPast) => [...currentPast, editState]);
    setFuture((currentFuture) => currentFuture.slice(1));
    setEditStates((current) => ({
      ...current,
      [card.id]: nextState,
    }));
  }

  function handleUpdateText(
    field: "name" | "skillTitle" | "skillDescription",
    value: string,
  ) {
    const maxLength =
      field === "name"
        ? CARD_LIMITS.nameMaxLength
        : field === "skillTitle"
          ? CARD_LIMITS.skillTitleMaxLength
          : CARD_LIMITS.skillDescriptionMaxLength;

    const normalized =
      field === "skillDescription" ? value : value.replace(/[\r\n]+/g, " ");

    updateActiveCard(field, normalized.trim().slice(0, maxLength));
  }

  function handleUpdateCardStat(field: "atk" | "hp" | "cost", value: number) {
    const max =
      field === "atk"
        ? CARD_LIMITS.maxAtk
        : field === "hp"
          ? CARD_LIMITS.maxHp
          : CARD_LIMITS.maxCost;

    const safeValue = Number.isFinite(value)
      ? Math.max(0, Math.min(max, Math.round(value)))
      : 0;

    updateActiveCard(field, safeValue);
  }

  function handleUpdateRarity(nextRarity: RarityType) {
    if (card.rarity === nextRarity) return;

    if (!isRarityAvailable(nextRarity, deck, card.id)) {
      showToast(
        `Maksimal ${RARITY_LIMITS[nextRarity]} kartu ${nextRarity} per deck`,
      );
      return;
    }

    updateActiveCard("rarity", nextRarity);
  }

  function handleUpdateRole(nextRole: CardRole) {
    updateActiveCard("role", nextRole);
  }

  return (
    <main className="relative flex min-h-dvh flex-col bg-surface pb-44 pt-24 text-ink">
      <EditorHeader
        deckTitle={deckTitle}
        onBack={() => router.back()}
        onOpenMenu={() => setIsMenuOpen(true)}
      />

      {!isCompletedMode && (
        <div className="flex justify-end items-center gap-2 px-4">
          <button
            type="button"
            onClick={handleDeleteCard}
            disabled={deck.length <= 1}
            className="border border-accent rounded-xl p-2 font-semibold transition-colors hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Hapus kartu
          </button>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-md flex-col items-center px-4">
        <CardPreview
          key={card.id}
          card={card}
          templateKey={templateKey}
          editState={editState}
          onEditText={handleUpdateText}
        />

        <CardThumbnails
          deck={deck}
          activeIndex={activeIndex}
          completeMode={isCompletedMode}
          deckTitle={deckTitle}
          cameraInputRef={addCardInputRef}
          onSelectCard={selectCard}
          onAddCard={handleAddCard}
        />

        {!isCompletedMode && (
          <div className="mt-4 grid w-full max-w-sm grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setOpenSheet("photo")}
              className="flex items-center justify-center gap-2 rounded-xl border border-surface-muted bg-surface-card px-3 py-3 text-xs font-bold shadow-button transition-all hover:bg-surface-soft active:scale-[0.98]"
            >
              ✦ Foto & Gaya
            </button>

            <button
              type="button"
              onClick={() => setOpenSheet("details")}
              className="flex items-center justify-center gap-2 rounded-xl border border-surface-muted bg-surface-card px-3 py-3 text-xs font-bold shadow-button transition-all hover:bg-surface-soft active:scale-[0.98]"
            >
              ✎ Edit
            </button>
          </div>
        )}
      </div>

      <div
        aria-hidden="true"
        style={{
          position: "relative",
          width: 360,
          height: 0,
          overflow: "visible",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -10000,
            top: 0,
            width: 360,
          }}
        >
          {deck.map((exportCard, index) => (
            <div
              key={exportCard.id}
              ref={(node) => {
                cardRefs.current[index] = node;

                return () => {
                  cardRefs.current[index] = null;
                };
              }}
            >
              <CardPreview
                card={exportCard}
                templateKey={templateKey}
                editState={editStates[exportCard.id] ?? initialEditState}
                onEditText={() => {}}
              />
            </div>
          ))}
        </div>
      </div>

      {!isCompletedMode && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-surface-muted bg-surface/95 px-4 pb-4 pt-2.5 backdrop-blur-md">
          <div className="mx-auto flex max-w-md flex-col gap-2">
            <button
              type="button"
              disabled={isSavingDraft || isUploadingImage}
              onClick={async () => {
                const saved = await handleSaveDraft();
                if (saved) {
                  router.push("/");
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-surface-muted bg-surface-card py-3 text-sm font-bold text-ink shadow-button transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {isUploadingImage
                ? "Mengunggah foto..."
                : isSavingDraft
                  ? "Menyimpan..."
                  : "Simpan Draf dan Kembali"}
            </button>

            <button
              type="button"
              disabled={isSavingDraft || isUploadingImage}
              onClick={() => void handleFinishAndDownload()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold tracking-wide text-white shadow-button transition-all active:scale-[0.99] disabled:opacity-60"
            >
              Selesaikan & Unduh →
            </button>
          </div>
        </div>
      )}

      {openSheet === "photo" && (
        <PhotoStyleSheet
          card={card}
          photoTab={photoTab}
          selectedStyle={selectedStyle}
          applyToAll={applyToAll}
          isAiProcessing={isAiProcessing}
          isAiPreviewVisible={isAiPreviewVisible}
          cameraInputRef={cameraInputRef}
          galleryInputRef={galleryInputRef}
          onClose={() => setOpenSheet(null)}
          onChangeTab={setPhotoTab}
          onSelectGalleryPhoto={(image) => updateActiveCard("image", image)}
          onUploadFile={handleReplaceCardImage}
          onSelectStyle={setSelectedStyle}
          onToggleApplyToAll={() => setApplyToAll((current) => !current)}
          onStartAi={startAi}
          onApplyAi={applyAi}
          onCancelAi={() => setIsAiPreviewVisible(false)}
        />
      )}

      {openSheet === "details" && (
        <CardEditSheet
          card={card}
          deck={deck}
          templateKey={templateKey}
          editState={editState}
          onClose={() => setOpenSheet(null)}
          onUpdateStyle={(patch) =>
            updateEditState({
              ...editState,
              ...patch,
            })
          }
          onUpdateCardStat={handleUpdateCardStat}
          onUpdateRarity={handleUpdateRarity}
          onUpdateRole={handleUpdateRole}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
        />
      )}

      {isMenuOpen && (
        <DeckMenu
          onClose={() => setIsMenuOpen(false)}
          onRename={() => {
            setDeckTitleInput(deckTitle);
            setIsRenameOpen(true);
            setIsMenuOpen(false);
          }}
          onDuplicate={() => {
            setIsMenuOpen(false);
            alert("Prototype: Duplikasi Deck belum tersedia.");
          }}
          onDelete={() => {
            setIsMenuOpen(false);
            handleDeleteDeck();
          }}
        />
      )}

      {isRenameOpen && (
        <RenameDeckModal
          value={deckTitleInput}
          onChange={setDeckTitleInput}
          onCancel={() => setIsRenameOpen(false)}
          onSave={saveDeckTitle}
        />
      )}

      {isDownloadOpen && (
        <DownloadModal
          phase={downloadPhase}
          deckCount={deck.length}
          isConfirming={isConfirmingDownload}
          onBackRoute={() => {
            router.push("/");
            setIsDownloadOpen(false);
          }}
          onClose={() => setIsDownloadOpen(false)}
          onConfirm={handleConfirmDownload}
          onExportPdf={handleExportPdf}
          onExportZip={handleExportZip}
        />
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
