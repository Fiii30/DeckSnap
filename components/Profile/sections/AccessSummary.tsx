type AccessSummaryProps = {
  onTopUp: () => void;
  onOpenPremium: () => void;
  templatesUnlocked: boolean;
  permanentTemplates: boolean;
  aiStyleActive: boolean;
  aiStyleExpiresAt: string | null;
  isPremiumLoading: boolean;
  premiumError: string | null;
};

function formatExpiryDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AccessSummary({
  onOpenPremium,
  templatesUnlocked,
  permanentTemplates,
  aiStyleActive,
  aiStyleExpiresAt,
  isPremiumLoading,
  premiumError,
}: AccessSummaryProps) {
  const aiExpiryLabel = formatExpiryDate(aiStyleExpiresAt);
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
          Saldo & Hak Akses
        </h3>

        <span className="text-xs font-bold text-ink-muted">
          Terpisah & Mandiri
        </span>
      </div>

      {/* <div className="flex items-center justify-between rounded-xl bg-surface-card p-4 shadow-card">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-muted text-lg text-primary">
            ◎
          </div>

          <div>
            <div className="text-base font-bold text-ink">12 Token Gratis</div>
            <div className="text-xs leading-5 text-ink-soft">
              Cukup untuk 2 cetakan kartu fisik
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onTopUp}
          className="rounded-lg bg-surface-muted px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-surface-hover"
        >
          Isi Ulang
        </button>
      </div> */}

      {premiumError && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
          {premiumError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col justify-between rounded-xl bg-surface-card p-2 shadow-card">
          <div role="button" onClick={onOpenPremium} className="cursor-default">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-lg text-primary">▦</span>
              {isPremiumLoading ? (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-ink-soft">
                  Memuat...
                </span>
              ) : templatesUnlocked ? (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-surface">
                  Aktif
                </span>
              ) : (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-ink-soft">
                  Tidak Aktif
                </span>
              )}
            </div>

            <div className="text-sm font-semibold text-ink">
              Template Premium
            </div>
            <p className="mt-1 text-xs leading-5 text-ink-soft">
              {templatesUnlocked
                ? "Semua template sudah terbuka untuk akunmu."
                : "Upgrade paket template untuk membuka semua desain."}
            </p>
          </div>

          <div className="mt-2 border-t border-surface-muted pt-1">
            <span className="text-xs font-bold text-ink-muted">
              {permanentTemplates
                ? "Permanen"
                : aiStyleActive
                  ? "Aktif via AI Style"
                  : "Free"}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl bg-surface-card p-2 shadow-card">
          <div role="button" onClick={onOpenPremium} className="cursor-default">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-lg text-secondary">✦</span>

              {isPremiumLoading ? (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-ink-soft">
                  Memuat...
                </span>
              ) : aiStyleActive ? (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-surface">
                  Aktif
                </span>
              ) : (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-bold text-ink-soft">
                  Tidak Aktif
                </span>
              )}
            </div>

            <div className="text-sm font-semibold text-ink">AI Style</div>
            <p className="mt-1 text-xs leading-5 text-ink-soft">
              {aiStyleActive && aiExpiryLabel
                ? `Aktif s.d. ${aiExpiryLabel}`
                : "Render artistik foto"}
            </p>
          </div>

          <div className="mt-2 border-t border-surface-muted pt-1">
            <span className="text-xs font-semibold text-secondary">
              {aiStyleActive ? "Bulanan" : "Buka Terpisah"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-1.5 px-1">
        <span className="mt-0.5 text-sm text-ink-muted">ⓘ</span>

        <p className="text-xs leading-5 text-ink-soft">
          Akses Template Premium & AI Style dibeli terpisah. Membuka salah satu
          fitur tidak otomatis mencakup yang lain.
        </p>
      </div>
    </section>
  );
}
