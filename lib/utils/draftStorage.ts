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

  const saved = localStorage.getItem(DRAFTS_KEY);

  if (!saved) {
    return [];
  }

  return JSON.parse(saved) as DeckDraft[];
}

export function saveDraft(draft: DeckDraft) {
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

  localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
}

export function getDraftById(draftId: string): DeckDraft | null {
  return getDrafts().find((draft) => draft.id === draftId) ?? null;
}

export function deleteDraft(draftId: string) {
  const drafts = getDrafts().filter((draft) => draft.id !== draftId);

  localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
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
