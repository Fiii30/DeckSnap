import { createClient } from "@/lib/supabase/client";

export type DraftCard = {
  id: string;
  name: string;
  archetype: string;
  index: string;
  rarity: string;
  role?: string;
  atk: number;
  hp: number;
  cost: number;
  skillTitle: string;
  skillDescription: string;
  image: string;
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

type DeckRow = {
  id: string;
  title: string;
  template_key: string;
  status: "draft" | "selesai";
  cards: DraftCard[] | null;
  edit_states: Record<string, DraftEditState> | null;
  updated_at: string;
};

const CARD_IMAGES_BUCKET = "card-images";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function rowToDraft(row: DeckRow): DeckDraft {
  return {
    id: row.id,
    title: row.title,
    templateKey: row.template_key,
    status: row.status === "selesai" ? "selesai" : "draft",
    cards: Array.isArray(row.cards) ? row.cards : [],
    editStates:
      row.edit_states && typeof row.edit_states === "object"
        ? row.edit_states
        : {},
    updatedAt: row.updated_at,
  };
}

function extractStoragePath(imageUrl: string, userId: string): string | null {
  const marker = `/storage/v1/object/public/${CARD_IMAGES_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;

  const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length));
  if (!objectPath.startsWith(`${userId}/`)) return null;

  return objectPath;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca file gambar"));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxSize = 1024;
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function uploadCardImage(
  file: File,
): Promise<{ publicUrl: string; dataUrl: string }> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  const dataUrl = await compressImageToDataUrl(file);
  const blob = await dataUrlToBlob(dataUrl);
  const ext = blob.type === "image/png" ? "png" : "jpg";
  const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(CARD_IMAGES_BUCKET)
    .upload(filePath, blob, {
      contentType: blob.type || "image/jpeg",
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(CARD_IMAGES_BUCKET).getPublicUrl(filePath);

  return { publicUrl, dataUrl };
}

async function ensureUserProfile(
  supabase: ReturnType<typeof createClient>,
  user: {
    id: string;
    user_metadata?: Record<string, unknown>;
  },
) {
  await supabase.from("profiles").upsert(
    {
      id: user.id,
      full_name:
        (user.user_metadata?.full_name as string | undefined) ??
        (user.user_metadata?.name as string | undefined) ??
        null,
      avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    },
    {
      onConflict: "id",
      ignoreDuplicates: true,
    },
  );
}

async function uploadPendingCardImages(
  cards: DraftCard[],
  userId: string,
): Promise<DraftCard[]> {
  const supabase = createClient();

  return Promise.all(
    cards.map(async (card) => {
      if (!card.image.startsWith("data:")) {
        return card;
      }

      const blob = await dataUrlToBlob(card.image);
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const filePath = `${userId}/${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(CARD_IMAGES_BUCKET)
        .upload(filePath, blob, {
          contentType: blob.type || "image/jpeg",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(CARD_IMAGES_BUCKET).getPublicUrl(filePath);

      return { ...card, image: publicUrl };
    }),
  );
}

export async function getDrafts(): Promise<DeckDraft[]> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return [];
  }

  const { data, error } = await supabase
    .from("decks")
    .select("id, title, template_key, status, cards, edit_states, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Gagal memuat daftar deck:", error);
    throw error;
  }

  return ((data ?? []) as DeckRow[]).map(rowToDraft);
}

export async function getDraftById(draftId: string): Promise<DeckDraft | null> {
  if (!isUuid(draftId)) {
    return null;
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data, error } = await supabase
    .from("decks")
    .select("id, title, template_key, status, cards, edit_states, updated_at")
    .eq("id", draftId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Gagal memuat deck:", error);
    throw error;
  }

  return data ? rowToDraft(data as DeckRow) : null;
}

export async function saveDraft(draft: DeckDraft): Promise<DeckDraft | null> {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("User belum login saat menyimpan deck.");
    return null;
  }

  try {
    await ensureUserProfile(supabase, user);

    const normalizedCards = await uploadPendingCardImages(draft.cards, user.id);
    const now = new Date().toISOString();

    if (isUuid(draft.id)) {
      const { data, error } = await supabase
        .from("decks")
        .update({
          title: draft.title,
          template_key: draft.templateKey,
          status: draft.status,
          cards: normalizedCards,
          edit_states: draft.editStates,
          updated_at: now,
        })
        .eq("id", draft.id)
        .eq("user_id", user.id)
        .select(
          "id, title, template_key, status, cards, edit_states, updated_at",
        )
        .single();

      if (error) throw error;
      return rowToDraft(data as DeckRow);
    }

    const { data, error } = await supabase
      .from("decks")
      .insert({
        user_id: user.id,
        title: draft.title,
        template_key: draft.templateKey,
        status: draft.status,
        cards: normalizedCards,
        edit_states: draft.editStates,
        updated_at: now,
      })
      .select(
        "id, title, template_key, status, cards, edit_states, updated_at",
      )
      .single();

    if (error) throw error;
    return rowToDraft(data as DeckRow);
  } catch (error) {
    console.error("Gagal menyimpan deck ke Supabase:", error);
    return null;
  }
}

export async function deleteDraft(draftId: string): Promise<boolean> {
  if (!isUuid(draftId)) {
    return false;
  }

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return false;
  }

  try {
    const { data: existing } = await supabase
      .from("decks")
      .select("cards")
      .eq("id", draftId)
      .eq("user_id", user.id)
      .maybeSingle();

    const { error } = await supabase
      .from("decks")
      .delete()
      .eq("id", draftId)
      .eq("user_id", user.id);

    if (error) throw error;

    // Bersihkan foto kartu di Storage yang tidak dipakai lagi.
    const cards = Array.isArray(existing?.cards)
      ? (existing.cards as DraftCard[])
      : [];
    const paths = cards
      .map((card) => extractStoragePath(card.image, user.id))
      .filter((path): path is string => path !== null);

    if (paths.length > 0) {
      await supabase.storage.from(CARD_IMAGES_BUCKET).remove(paths);
    }

    return true;
  } catch (error) {
    console.error("Gagal menghapus deck di Supabase:", error);
    return false;
  }
}

export async function completeDeckDownload(deckId: string): Promise<{
  ok: boolean;
  quotaExceeded?: boolean;
  freeDecksUsed?: number;
  error?: string;
}> {
  if (!isUuid(deckId)) {
    return { ok: false, error: "ID deck tidak valid." };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("complete_deck_download", {
    p_deck_id: deckId,
  });

  if (error) {
    if (error.message.includes("FREE_QUOTA_EXCEEDED")) {
      return { ok: false, quotaExceeded: true };
    }

    console.error("Gagal menyelesaikan deck:", error);
    return { ok: false, error: "Gagal memproses kuota deck." };
  }

  const used = Number(
    (data as { free_decks_used?: number } | null)?.free_decks_used ?? 0,
  );

  return {
    ok: true,
    freeDecksUsed: Number.isFinite(used) ? used : 0,
  };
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
