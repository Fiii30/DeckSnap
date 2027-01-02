"use client";

import {
  CARD_LIMITS,
  CARD_ROLES,
  type Card,
  type CardRole,
  type RarityType,
} from "../data/editor-types";
import type { Template } from "../../Template/data/template-types";
import {
  checkRarity,
  getRarityCounts,
  normalizeRarityValue,
  RARITY_LIMITS,
  RARITY_ORDER,
} from "@/lib/utils/checkRarity";

type EditState = {
  filter: string;
  brightness: number;
  contrast: number;
  saturation: number;
};

type CardEditSheetProps = {
  card: Card;
  deck: Card[];
  templateKey: Template["key"];
  editState: EditState;
  onClose: () => void;
  onUpdateStyle: (patch: Partial<EditState>) => void;
  onUpdateCardStat: (field: "atk" | "hp" | "cost", value: number) => void;
  onUpdateRarity: (rarity: RarityType) => void;
  onUpdateRole: (role: CardRole) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
};

const FILTERS = [
  { id: "none", label: "Normal", value: "none" },
  { id: "grayscale", label: "Hitam Putih", value: "grayscale(1)" },
  { id: "sepia", label: "Sepia", value: "sepia(0.7)" },
  { id: "warm", label: "Hangat", value: "saturate(1.3) hue-rotate(-10deg)" },
  { id: "cool", label: "Dingin", value: "saturate(1.1) hue-rotate(15deg)" },
];

function clampStat(raw: string, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(max, Math.round(num));
}

export default function CardEditSheet({
  card,
  deck,
  templateKey,
  editState,
  onClose,
  onUpdateStyle,
  onUpdateCardStat,
  onUpdateRarity,
  onUpdateRole,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: CardEditSheetProps) {
  const currentRarity = normalizeRarityValue(card.rarity);
  const currentRole = card.role ?? "Gana";
  const otherRarityCounts = getRarityCounts(deck, card.id);
  const totalRarityCounts = getRarityCounts(deck);

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-ink/40 backdrop-blur-sm">
      <div className="flex max-h-screen flex-col overflow-hidden rounded-t-3xl border-t border-surface-muted bg-surface shadow-card-strong">
        <div className="mx-auto my-2 h-1 w-10 shrink-0 rounded-full bg-surface-muted" />

        <div className="flex shrink-0 items-center justify-between border-b border-surface-muted px-5 pb-3">
          <div>
            <h3 className="text-base font-bold text-ink">Edit Kartu</h3>
            <p className="text-xs text-ink-muted">
              {templateKey === "tcg"
                ? "Ubah statistik, rarity, filter, dan adjustment"
                : "Berlaku untuk semua template"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Undo"
              onClick={onUndo}
              disabled={!canUndo}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-ink disabled:opacity-40"
            >
              ↶
            </button>

            <button
              type="button"
              aria-label="Redo"
              onClick={onRedo}
              disabled={!canRedo}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-ink disabled:opacity-40"
            >
              ↷
            </button>

            <button
              type="button"
              aria-label="Tutup Edit"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-ink-soft"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {templateKey === "tcg" && (
            <>
              <section className="space-y-3 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Statistik Kartu TCG
                </h4>

                <div className="grid grid-cols-3 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-primary">
                      ATK{" "}
                      <span className="font-normal text-ink-muted">
                        (0-{CARD_LIMITS.maxAtk})
                      </span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={CARD_LIMITS.maxAtk}
                      value={card.atk}
                      onChange={(event) =>
                        onUpdateCardStat(
                          "atk",
                          clampStat(event.target.value, CARD_LIMITS.maxAtk),
                        )
                      }
                      className="w-full rounded-lg border border-surface-muted bg-surface-soft px-2.5 py-2 text-sm font-bold text-ink focus:border-primary focus:bg-surface-card focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-primary-deep">
                      HP{" "}
                      <span className="font-normal text-ink-muted">
                        (0-{CARD_LIMITS.maxHp})
                      </span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={CARD_LIMITS.maxHp}
                      value={card.hp}
                      onChange={(event) =>
                        onUpdateCardStat(
                          "hp",
                          clampStat(event.target.value, CARD_LIMITS.maxHp),
                        )
                      }
                      className="w-full rounded-lg border border-surface-muted bg-surface-soft px-2.5 py-2 text-sm font-bold text-ink focus:border-primary focus:bg-surface-card focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-ink">
                      COST{" "}
                      <span className="font-normal text-ink-muted">
                        (0-{CARD_LIMITS.maxCost})
                      </span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={CARD_LIMITS.maxCost}
                      value={card.cost}
                      onChange={(event) =>
                        onUpdateCardStat(
                          "cost",
                          clampStat(event.target.value, CARD_LIMITS.maxCost),
                        )
                      }
                      className="w-full rounded-lg border border-surface-muted bg-surface-soft px-2.5 py-2 text-sm font-bold text-ink focus:border-primary focus:bg-surface-card focus:outline-none"
                    />
                  </label>
                </div>

                <p className="text-[11px] leading-4 text-ink-soft">
                  Batas teks inline: Judul maks {CARD_LIMITS.nameMaxLength}{" "}
                  karakter, nama skill maks {CARD_LIMITS.skillTitleMaxLength}{" "}
                  karakter, deskripsi maks{" "}
                  {CARD_LIMITS.skillDescriptionMaxLength} karakter.
                </p>
              </section>

              <section className="space-y-2.5 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Role Kartu
                </h4>

                <div className="grid grid-cols-2 gap-2">
                  {CARD_ROLES.map((role) => {
                    const isSelected = currentRole === role.key;

                    return (
                      <button
                        key={role.key}
                        type="button"
                        onClick={() => onUpdateRole(role.key)}
                        className={`flex flex-col items-start rounded-lg border-2 px-2.5 py-2 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary-soft/50"
                            : "border-surface-muted bg-surface-card hover:bg-surface-soft"
                        }`}
                      >
                        <span className="text-xs font-bold text-ink">
                          {role.key}
                        </span>
                        <span className="text-[11px] font-medium text-ink-soft">
                          {role.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-2.5 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                    Rarity Kartu
                  </h4>
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Maks: 1 UR · 1 SR · 2 R
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {RARITY_ORDER.map((rarity) => {
                    const isSelected = currentRarity === rarity;
                    const limit = RARITY_LIMITS[rarity];
                    const isFull =
                      !isSelected &&
                      Number.isFinite(limit) &&
                      otherRarityCounts[rarity] >= limit;
                    const badgeStyle = checkRarity(rarity);
                    const slotLabel = Number.isFinite(limit)
                      ? `${totalRarityCounts[rarity]}/${limit}`
                      : "Bebas";

                    return (
                      <button
                        key={rarity}
                        type="button"
                        disabled={isFull}
                        onClick={() => onUpdateRarity(rarity)}
                        className={`flex items-center justify-between rounded-lg border-2 px-2.5 py-2 text-left transition-all ${
                          isSelected
                            ? `${badgeStyle.border} bg-surface-soft`
                            : isFull
                              ? "cursor-not-allowed border-surface-muted bg-surface-soft opacity-50"
                              : "border-surface-muted bg-surface-card hover:bg-surface-soft"
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${badgeStyle.bg}`}
                          />
                          <span className="text-xs font-bold text-ink">
                            {rarity}
                          </span>
                        </span>

                        <span className="text-[10px] font-bold text-ink-muted">
                          {isFull ? "Penuh" : slotLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          <section className="space-y-3 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
              Foto yang Diedit
            </h4>

            <div className="relative aspect-square overflow-hidden rounded-xl bg-surface-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.image}
                alt={card.name}
                className="h-full w-full object-cover"
                style={{
                  filter: `${editState.filter} brightness(${editState.brightness}%) contrast(${editState.contrast}%) saturate(${editState.saturation}%)`,
                }}
              />
            </div>

            <p className="text-xs leading-5 text-ink-soft">
              Klik teks pada preview kartu untuk langsung mengubah tulisannya.
            </p>
          </section>

          <section className="space-y-2.5 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
              Filter Standar
            </h4>

            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => onUpdateStyle({ filter: filter.value })}
                  className={`rounded-lg border-2 py-2 text-xs font-bold transition-all ${
                    editState.filter === filter.value
                      ? "border-primary text-primary"
                      : "border-surface-muted text-ink"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-surface-muted bg-surface-card p-3.5 shadow-button">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft">
              Adjustment
            </h4>

            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-ink-soft">
                Brightness
                <span>{editState.brightness}%</span>
              </label>

              <input
                type="range"
                min={50}
                max={150}
                value={editState.brightness}
                onChange={(event) =>
                  onUpdateStyle({
                    brightness: Number(event.target.value),
                  })
                }
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-ink-soft">
                Contrast
                <span>{editState.contrast}%</span>
              </label>

              <input
                type="range"
                min={50}
                max={150}
                value={editState.contrast}
                onChange={(event) =>
                  onUpdateStyle({
                    contrast: Number(event.target.value),
                  })
                }
                className="w-full"
              />
            </div>

            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-ink-soft">
                Saturation
                <span>{editState.saturation}%</span>
              </label>

              <input
                type="range"
                min={0}
                max={200}
                value={editState.saturation}
                onChange={(event) =>
                  onUpdateStyle({
                    saturation: Number(event.target.value),
                  })
                }
                className="w-full"
              />
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-surface-muted bg-surface-card p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white shadow-button"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
