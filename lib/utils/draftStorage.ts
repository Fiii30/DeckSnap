export type DraftCard = {
  id: string;
  name: string;
  archetype: string;
  index: string;
  rarity: string;
  atk: number;
  hp: number;
  cost: number;
  skillTitle: string;
  skillDescription: string;
  image: string;
  // thumbTitle: string;
};

export type DraftEditState = {
  filter: string;
  brightness: number;
  contrast: number;
  saturation: number;
};

export type DeckDraft = {
  id: string;
  title: string;
  templateKey: string;
  status: "draft" | "selesai";
  cards: DraftCard[];
  editStates: Record<string, DraftEditState>;
  updatedAt: string;
};

const DRAFTS_KEY = "decksnap-drafts";

export function getDrafts(): DeckDraft[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const saved = localStorage.getItem(DRAFTS_KEY);

    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? (parsed as DeckDraft[]) : [];
  } catch (error) {
    console.error("Gagal membaca draft dari localStorage:", error);
    return [];
  }
}

export function saveDraft(draft: DeckDraft): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const drafts = getDrafts();
  const existingIndex = drafts.findIndex((item) => item.id === draft.id);

  // Pertahankan status lama bila draft baru tidak menyertakan status.
  const status = draft.status ?? drafts[existingIndex]?.status ?? "draft";

  const draftWithStatus = { ...draft, status };

  if (existingIndex >= 0) {
    drafts[existingIndex] = draftWithStatus;
  } else {
    drafts.push(draftWithStatus);
  }

  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan draft ke localStorage:", error);
    return false;
  }
}

export function getDraftById(draftId: string): DeckDraft | null {
  return getDrafts().find((draft) => draft.id === draftId) ?? null;
}

export function deleteDraft(draftId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const drafts = getDrafts().filter((draft) => draft.id !== draftId);

  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    return true;
  } catch (error) {
    console.error("Gagal menghapus draft dari localStorage:", error);
    return false;
  }
}

export function draftToDeck(draft: DeckDraft) {
  const firstCard = draft.cards[0];

  return {
    id: draft.id,
    title: draft.title,
    image: firstCard?.image ?? "",
    cardCount: draft.cards.length,
    templateKey: draft.templateKey,
    status: draft.status === "selesai" ? "Completed" : "Draft",
  };
}
