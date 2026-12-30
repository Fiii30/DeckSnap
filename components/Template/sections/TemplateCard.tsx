import type { Template } from "../data/template-types";

import { TEMPLATE_STYLES } from "../data/template-styles";

type TemplateCardProps = {
  template: Template;
  isActive: boolean;
  onSelect: (template: Template) => void;
  isPremiumUnlocked: boolean;
  isLoadingPremium: boolean;
};

export default function TemplateCard({
  template,
  isActive,
  onSelect,
  isPremiumUnlocked,
  isLoadingPremium,
}: TemplateCardProps) {
  if (!template) {
    return null;
  }

  const styles = TEMPLATE_STYLES[template.key] ?? [];

  const previewStyle = styles[0];

  if (!previewStyle) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(template)}
      className={`relative flex flex-col rounded-xl bg-surface-card p-2.5 text-left shadow-card transition-all duration-200 ${
        isActive ? "ring-2 ring-primary" : ""
      }`}
    >
      <span
        className={`absolute right-4 top-4 z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-button ${
          isActive
            ? "bg-primary text-white"
            : "bg-surface-muted text-ink-soft opacity-0"
        }`}
      >
        ✓
      </span>

      <div className="relative flex h-72 w-full flex-col justify-between overflow-hidden rounded-lg bg-surface-muted p-1.5">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded bg-surface-card p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewStyle.image}
            alt={previewStyle.title}
            className="h-full w-full object-cover"
          />
        </div>

        {template.isPremium && isLoadingPremium ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-ink/25 p-2 text-center backdrop-blur-xs">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-surface-card/40 border-t-surface-card" />
          </div>
        ) : template.isPremium && !isPremiumUnlocked ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-ink/35 p-2 text-center backdrop-blur-sm">
            <span className="mb-1 flex h-8 w-8 items-center justify-center rounded-full bg-surface-card text-sm text-primary shadow-button">
              🔒
            </span>

            <span className="text-[10px] font-bold text-surface-card drop-shadow">
              Akses Terkunci
            </span>
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex min-w-0 flex-col">
        <div className="mb-0.5 flex items-center gap-1.5">
          <span className="truncate text-sm font-bold text-ink">
            {template.title}
          </span>

          {template.isPremium ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary-deep">
              Premium
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-surface-muted px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">
              Gratis
            </span>
          )}
        </div>

        <p className="line-clamp-1 text-xs leading-snug text-ink-soft">
          {template.description}
        </p>
      </div>
    </button>
  );
}
