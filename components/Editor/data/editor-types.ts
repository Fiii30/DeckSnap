export type RarityType = "COMMON" | "RARE" | "SUPER RARE" | "ULTRA RARE";

export type CardRole =
  | "Gana"
  | "Bentala"
  | "Aruna"
  | "Kala"
  | "Maya"
  | "Akasa";

export const CARD_ROLES: { key: CardRole; label: string }[] = [
  { key: "Gana", label: "Attacker" },
  { key: "Bentala", label: "Defender" },
  { key: "Aruna", label: "Support" },
  { key: "Kala", label: "Control" },
  { key: "Maya", label: "Disruptor" },
  { key: "Akasa", label: "Speedster" },
];

export const CARD_LIMITS = {
  nameMaxLength: 16,
  skillTitleMaxLength: 18,
  skillDescriptionMaxLength: 65,
  maxAtk: 9999,
  maxHp: 9999,
  maxCost: 99,
} as const;

export type TcgTheme = {
  outerFrame: string;
  innerFrame: string;
  headerBg: string;
  nameText: string;
  roleText: string;
  hpLabel: string;
  hpValue: string;
  costBadge: string;
  imageFrame?: string;
  imageOverlay: string;
  badge: string;
  badgeText: string;
  stars: number;
  skillWrapper?: string;
  skillBox: string;
  skillTitle: string;
  atkValue: string;
  skillDesc: string;
  isFullArt: boolean;
};

export const TCG_THEMES: Record<RarityType, TcgTheme> = {
  COMMON: {
    outerFrame: "border-2 border-[#94a3b8] bg-[#e5e9f0] shadow-card-strong",
    innerFrame: "border border-[#cbd5e1] bg-[#f8fafc]",
    headerBg: "bg-transparent",
    nameText: "text-ink",
    roleText: "text-ink-muted",
    hpLabel: "text-ink-muted",
    hpValue: "text-ink",
    costBadge: "bg-ink text-white",
    imageFrame: "border border-[#94a3b8]/70 bg-surface-soft shadow-inner",
    imageOverlay:
      "bg-linear-to-tr from-ink/10 via-transparent to-primary-soft/20",
    badge: "border border-[#cbd5e1] bg-[#64748b]",
    badgeText: "text-white",
    stars: 1,
    skillWrapper: "pt-2",
    skillBox:
      "border-t border-[#cbd5e1] bg-white px-3 pb-20 pt-2.5 shadow-button",
    skillTitle: "text-ink",
    atkValue: "text-primary",
    skillDesc: "text-ink-soft",
    isFullArt: false,
  },
  RARE: {
    outerFrame:
      "border-2 border-[#ea580c] bg-linear-to-br from-[#fed7aa] via-[#f97316] to-[#9a3412] shadow-[0_14px_28px_-8px_rgba(234,88,12,0.42)]",
    innerFrame:
      "border border-[#fdba74]/80 bg-linear-to-b from-[#fff7ed] via-[#ffedd5] to-[#fed7aa]",
    headerBg: "bg-transparent",
    nameText: "text-[#431407]",
    roleText: "text-[#c2410c]",
    hpLabel: "text-[#c2410c]",
    hpValue: "text-[#431407]",
    costBadge: "bg-[#ea580c] text-white",
    imageFrame: "border border-[#f97316]/70 bg-[#ffedd5] shadow-inner",
    imageOverlay:
      "bg-linear-to-tr from-[#ea580c]/8 via-[#f59e0b]/5 to-[#fdba74]/10",
    badge: "border border-[#fed7aa] bg-linear-to-r from-[#c2410c] to-[#f97316]",
    badgeText: "text-white",
    stars: 2,
    skillWrapper: "pt-2",
    skillBox:
      "border-t border-[#fdba74] bg-[#fed7aa]/50 px-3 py-2.5 shadow-button",
    skillTitle: "text-[#431407]",
    atkValue: "text-[#ea580c]",
    skillDesc: "text-[#7c2d12]",
    isFullArt: false,
  },
  "SUPER RARE": {
    outerFrame:
      "border-2 border-[#a78bfa]/75 shadow-[0_16px_32px_-8px_rgba(124,58,237,0.48)]",
    innerFrame: "border border-[#ddd6fe]/50 bg-transparent",
    headerBg:
      "bg-linear-to-b from-[#130b28]/80 via-[#130b28]/50 to-transparent",
    nameText: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]",
    roleText: "text-[#ddd6fe]",
    hpLabel: "text-[#ddd6fe]",
    hpValue: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]",
    costBadge: "bg-linear-to-r from-[#5b21b6] to-[#2563eb] text-white",
    imageOverlay:
      "bg-linear-to-br from-[#e9d5ff]/65 via-[#7c3aed]/65 to-[#2563eb]/55",
    badge:
      "border border-[#e9d5ff] bg-linear-to-r from-[#5b21b6] via-[#7c3aed] to-[#2563eb]",
    badgeText: "text-white",
    stars: 3,
    skillBox:
      "rounded-b-xl bg-linear-to-b from-transparent via-[#130c29]/5 to-[#130c29]/20 px-3 py-2.5",
    skillTitle: "text-white",
    atkValue: "text-[#e9d5ff]",
    skillDesc: "text-[#ede9fe]",
    isFullArt: true,
  },
  "ULTRA RARE": {
    outerFrame:
      "border-2 border-[#fde68a]/80 bg-linear-to-br from-[#fff3c4] via-[#d4af37] to-[#8c6214] shadow-[0_18px_38px_-8px_rgba(184,134,11,0.58)]",
    innerFrame: "border border-[#fff3c4]/55 bg-transparent",
    headerBg:
      "bg-linear-to-b from-[#171107]/82 via-[#171107]/52 to-transparent",
    nameText: "text-[#fff8df] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
    roleText: "text-[#fde68a]",
    hpLabel: "text-[#fde68a]",
    hpValue: "text-[#fff8df] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]",
    costBadge: "bg-linear-to-r from-[#d4af37] to-[#fde68a] text-[#1a1407]",
    imageOverlay:
      "bg-linear-to-br from-[#fff3c4]/65 via-[#d4af37]/65 to-[#8c6214]/55",
    badge:
      "border border-[#fff3c4] bg-linear-to-r from-[#b8860b] via-[#f5d67b] to-[#d4af37]",
    badgeText: "text-[#1a1407]",
    stars: 4,
    skillBox:
      "rounded-b-xl bg-linear-to-b from-transparent via-[#181208]/5 to-[#181208]/20 px-3 py-2.5",
    skillTitle: "text-[#fde68a]",
    atkValue: "text-[#fde68a]",
    skillDesc: "text-[#f3e7c4]",
    isFullArt: true,
  },
};

export type Card = {
  id: string;
  name: string;
  archetype: string;
  index: string;
  rarity: RarityType;
  role?: CardRole;
  atk: number;
  hp: number;
  cost: number;
  skillTitle: string;
  skillDescription: string;
  image: string;
};

export const EDITOR_IMAGES = {
  card1: "/images/gecko.jpg",
};

export const MAX_CARDS = 9;

export const INITIAL_DECK: Card[] = [
  {
    id: "card-1",
    name: "Crested gecko",
    archetype: "Trickster",
    index: "#01",
    rarity: "ULTRA RARE",
    role: "Gana",
    atk: 870,
    hp: 1520,
    cost: 5,
    skillTitle: "Caplok",
    skillDescription: "HAAAP langsung kena cokot",
    image: EDITOR_IMAGES.card1,
  },
];
