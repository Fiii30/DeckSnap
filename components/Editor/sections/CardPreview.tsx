import {
  CARD_LIMITS,
  CARD_ROLES,
  TCG_THEMES,
  type Card,
} from "../data/editor-types";
import { normalizeRarityValue } from "@/lib/utils/checkRarity";

type EditableField = "name" | "skillTitle" | "skillDescription";

type CardPreviewProps = {
  card: Card;
  templateKey: "tcg" | "fotocard" | "jqka" | "trivia";
  editState: {
    filter: string;
    brightness: number;
    contrast: number;
    saturation: number;
  };
  onEditText: (field: EditableField, value: string) => void;
};

function clampEditableText(
  element: HTMLElement,
  maxLength: number,
  singleLine: boolean,
) {
  let text = element.innerText;
  if (singleLine) {
    text = text.replace(/[\r\n]+/g, " ");
  }

  if (text.length > maxLength) {
    text = text.slice(0, maxLength);
  }

  if (text !== element.innerText) {
    element.innerText = text;
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(element);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
}

export default function CardPreview({
  card,
  templateKey,
  editState,
  onEditText,
}: CardPreviewProps) {
  const normalizedRarity = normalizeRarityValue(card.rarity);
  const theme = TCG_THEMES[normalizedRarity];
  const roleInfo =
    CARD_ROLES.find((item) => item.key === card.role) ?? CARD_ROLES[0];
  const imageFilter = `${editState.filter} brightness(${editState.brightness}%) contrast(${editState.contrast}%) saturate(${editState.saturation}%)`;

  function handleCommitText(
    field: EditableField,
    raw: string,
    maxLength: number,
    singleLine: boolean,
  ) {
    const cleaned = singleLine ? raw.replace(/[\r\n]+/g, " ") : raw;
    onEditText(field, cleaned.trim().slice(0, maxLength));
  }

  if (templateKey === "fotocard") {
    return (
      <div className="flex w-full justify-center py-2">
        <article className="relative h-96 w-72 overflow-hidden rounded-2xl border-8 border-white/40 bg-surface shadow-card-strong">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.image}
            alt={card.name}
            crossOrigin="anonymous"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ filter: imageFilter }}
          />

          <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/70 via-black/20 to-transparent p-4">
            <span
              contentEditable
              suppressContentEditableWarning
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              onInput={(event) =>
                clampEditableText(
                  event.currentTarget,
                  CARD_LIMITS.nameMaxLength,
                  true,
                )
              }
              onBlur={(event) =>
                handleCommitText(
                  "name",
                  event.currentTarget.innerText,
                  CARD_LIMITS.nameMaxLength,
                  true,
                )
              }
              className="w-full truncate text-lg font-bold italic leading-tight text-white outline-none"
            >
              {card.name.slice(0, CARD_LIMITS.nameMaxLength)}
            </span>

            <span className="mt-1 text-card-tiny font-medium tracking-wide text-white/80">
              Created by DeckSnap
            </span>
          </div>
        </article>
      </div>
    );
  }

  if (templateKey === "tcg") {
    return (
      <div className="flex w-full justify-center py-2">
        <article
          className={`relative flex h-96 w-72 flex-col justify-between overflow-hidden rounded-2xl p-2 ${theme.outerFrame}`}
        >
          {theme.isFullArt && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.image}
                alt=""
                aria-hidden="true"
                crossOrigin="anonymous"
                className="absolute inset-0 z-0 h-full w-full scale-105 object-cover"
                style={{ filter: imageFilter }}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-0 ${theme.imageOverlay}`}
              />
            </>
          )}

          <div
            className={`relative z-10 flex h-full w-full flex-col overflow-hidden rounded-xl ${theme.innerFrame}`}
          >
            {theme.isFullArt && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={card.image}
                alt={card.name}
                crossOrigin="anonymous"
                className="absolute inset-0 z-0 h-full w-full object-cover"
                style={{ filter: imageFilter }}
              />
            )}

            <header
              className={`relative z-10 flex items-start justify-between gap-2 px-2.5 pb-1.5 pt-2 ${theme.headerBg}`}
            >
              <div className="min-w-0 flex-1">
                <h2
                  contentEditable
                  suppressContentEditableWarning
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault();
                  }}
                  onInput={(event) =>
                    clampEditableText(
                      event.currentTarget,
                      CARD_LIMITS.nameMaxLength,
                      true,
                    )
                  }
                  onBlur={(event) =>
                    handleCommitText(
                      "name",
                      event.currentTarget.innerText,
                      CARD_LIMITS.nameMaxLength,
                      true,
                    )
                  }
                  className={`font-bebas-neue font-bold truncate text-sm uppercase leading-none tracking-tight outline-none ${theme.nameText}`}
                >
                  {card.name.slice(0, CARD_LIMITS.nameMaxLength)}
                </h2>

                <p
                  className={`font-inter mt-0.5 truncate text-card-micro font-bold uppercase tracking-widest ${theme.roleText}`}
                >
                  {roleInfo.key} - {roleInfo.label}
                </p>
              </div>

              <span
                className={`mt-1 flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 shadow-sm ${theme.badge}`}
              >
                <span
                  className={`font-bebas-neue font-bold text-card-title tracking-wider ${theme.badgeText}`}
                >
                  {"★".repeat(theme.stars)} {normalizedRarity}
                </span>
              </span>
            </header>

            {!theme.isFullArt ? (
              <div className="relative z-10 min-h-0 flex-1 px-2.5">
                <div
                  className={`relative h-full w-full overflow-hidden rounded-t-xl ${theme.imageFrame ?? ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt={card.name}
                    crossOrigin="anonymous"
                    className="h-full w-full object-cover"
                    style={{ filter: imageFilter }}
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${theme.imageOverlay}`}
                  />
                </div>
              </div>
            ) : (
              <div className="min-h-0 flex-1" />
            )}

            <div className={`relative z-10 ${theme.skillWrapper ?? ""}`}>
              <div
                className={`flex h-full flex-col justify-center gap-1 ${theme.skillBox}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-baseline gap-1">
                    <span
                      className={`font-inter text-card-tiny font-extrabold uppercase ${theme.hpLabel}`}
                    >
                      HP
                    </span>
                    <span
                      className={`font-bebas-neue font-bold text-sm leading-none tracking-tight tabular-nums ${theme.hpValue}`}
                    >
                      {Math.min(card.hp, CARD_LIMITS.maxHp)}
                    </span>
                  </span>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="flex items-baseline gap-1">
                      <span
                        className={`font-inter text-card-tiny font-extrabold uppercase ${theme.hpLabel}`}
                      >
                        ATK
                      </span>
                      <span
                        className={`font-bebas-neue font-bold text-sm leading-none tracking-tight tabular-nums ${theme.atkValue}`}
                      >
                        {Math.min(card.atk, CARD_LIMITS.maxAtk)}
                      </span>
                    </span>

                    <span
                      className={`font-bebas-neue font-extrabold mb-0.5 rounded px-1.5 py-0.5 text-xs leading-none tracking-wide tabular-nums ${theme.costBadge}`}
                    >
                      {Math.min(card.cost, CARD_LIMITS.maxCost)}
                    </span>
                  </div>
                </div>

                <span
                  contentEditable
                  suppressContentEditableWarning
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.preventDefault();
                  }}
                  onInput={(event) =>
                    clampEditableText(
                      event.currentTarget,
                      CARD_LIMITS.skillTitleMaxLength,
                      true,
                    )
                  }
                  onBlur={(event) =>
                    handleCommitText(
                      "skillTitle",
                      event.currentTarget.innerText,
                      CARD_LIMITS.skillTitleMaxLength,
                      true,
                    )
                  }
                  className={`font-bebas-neue font-bold truncate text-sm uppercase leading-tight tracking-tight outline-none ${theme.skillTitle}`}
                >
                  {card.skillTitle.slice(0, CARD_LIMITS.skillTitleMaxLength)}
                </span>

                <p
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(event) =>
                    clampEditableText(
                      event.currentTarget,
                      CARD_LIMITS.skillDescriptionMaxLength,
                      false,
                    )
                  }
                  onBlur={(event) =>
                    handleCommitText(
                      "skillDescription",
                      event.currentTarget.innerText,
                      CARD_LIMITS.skillDescriptionMaxLength,
                      false,
                    )
                  }
                  className={`font-inter line-clamp-2 h-8 overflow-hidden break-words text-card-tiny font-semibold leading-4 outline-none ${theme.skillDesc}`}
                >
                  {card.skillDescription.slice(
                    0,
                    CARD_LIMITS.skillDescriptionMaxLength,
                  )}
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    );
  }

  return null;
}
