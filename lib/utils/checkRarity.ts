import type { RarityType } from "@/components/Editor/data/editor-types";

export const RARITY_ORDER: RarityType[] = [
  "COMMON",
  "RARE",
  "SUPER RARE",
  "ULTRA RARE",
];

// Batas maksimal tiap rarity per deck (COMMON untuk sisa kapasitas deck).
export const RARITY_LIMITS: Record<RarityType, number> = {
  COMMON: Infinity,
  RARE: 2,
  "SUPER RARE": 1,
  "ULTRA RARE": 1,
};

const RARITY_FALLBACK_ORDER: RarityType[] = [
  "ULTRA RARE",
  "SUPER RARE",
  "RARE",
  "COMMON",
];

export type RarityStyle = {
  bg: string;
  text: string;
  border: string;
};

export function normalizeRarityValue(rarity: string): RarityType {
  const normalized = rarity?.toUpperCase().replace(/[_-]+/g, " ").trim();

  if (normalized === "ULTRA RARE" || normalized === "ULTRARARE") {
    return "ULTRA RARE";
  }
  if (normalized === "SUPER RARE" || normalized === "SUPERRARE") {
    return "SUPER RARE";
  }
  if (normalized === "RARE") {
    return "RARE";
  }
  return "COMMON";
}

export function getRarityCounts(
  cards: ReadonlyArray<{ id: string; rarity: string }>,
  excludeCardId?: string,
): Record<RarityType, number> {
  const counts: Record<RarityType, number> = {
    COMMON: 0,
    RARE: 0,
    "SUPER RARE": 0,
    "ULTRA RARE": 0,
  };

  for (const card of cards) {
    if (excludeCardId && card.id === excludeCardId) continue;
    counts[normalizeRarityValue(card.rarity)] += 1;
  }

  return counts;
}

export function isRarityAvailable(
  targetRarity: RarityType,
  cards: ReadonlyArray<{ id: string; rarity: string }>,
  excludeCardId?: string,
): boolean {
  const limit = RARITY_LIMITS[targetRarity];
  if (!Number.isFinite(limit)) return true;

  const counts = getRarityCounts(cards, excludeCardId);
  return counts[targetRarity] < limit;
}

export function resolveAvailableRarity(
  desiredRarity: string,
  cards: ReadonlyArray<{ id: string; rarity: string }>,
  excludeCardId?: string,
): RarityType {
  const normalized = normalizeRarityValue(desiredRarity);
  if (isRarityAvailable(normalized, cards, excludeCardId)) {
    return normalized;
  }

  const startIndex = RARITY_FALLBACK_ORDER.indexOf(normalized);
  for (let i = startIndex + 1; i < RARITY_FALLBACK_ORDER.length; i++) {
    const candidate = RARITY_FALLBACK_ORDER[i];
    if (isRarityAvailable(candidate, cards, excludeCardId)) {
      return candidate;
    }
  }

  return "COMMON";
}

export const checkRarity = (rarity: string): RarityStyle => {
  const normalizedRarity = normalizeRarityValue(rarity);

  switch (normalizedRarity) {
    case "COMMON":
      return {
        bg: "bg-rarity-common",
        text: "text-white",
        border: "border-rarity-common",
      };

    case "RARE":
      return {
        bg: "bg-rarity-rare",
        text: "text-white",
        border: "border-rarity-rare",
      };

    case "SUPER RARE":
      return {
        bg: "bg-rarity-super-rare",
        text: "text-white",
        border: "border-rarity-super-rare",
      };

    case "ULTRA RARE":
      return {
        bg: "bg-rarity-ultra-rare",
        text: "text-ink",
        border: "border-rarity-ultra-rare",
      };

    default:
      return {
        bg: "bg-rarity-common",
        text: "text-white",
        border: "border-rarity-common",
      };
  }
};