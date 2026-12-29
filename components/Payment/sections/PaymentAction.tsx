import { formatRupiah, type PaymentProduct } from "../data/payment-types";

type PaymentActionProps = {
  product: PaymentProduct;
  isProcessing?: boolean;
  disabled?: boolean;
  disabledLabel?: string;
  onContinue: () => void;
};

export default function PaymentAction({
  product,
  isProcessing = false,
  disabled = false,
  disabledLabel,
  onContinue,
}: PaymentActionProps) {
  const methods = [
    "QRIS",
    "GoPay",
    "ShopeePay",
    "BCA VA",
    "Mandiri",
    "BRI / BNI",
  ];

  const isDisabled = disabled || isProcessing;

  return (
    <section className="mb-6 space-y-4">
      <button
        type="button"
        disabled={isDisabled}
        onClick={onContinue}
        className="flex w-full items-center justify-between rounded-xl bg-primary px-4 py-3.5 text-white shadow-button transition-all hover:bg-primary-deep active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex items-center gap-2">
          <span>{isProcessing ? "…" : disabled ? "✓" : "🔒"}</span>
          <span className="text-base font-bold">
            {isProcessing
              ? "Memproses Pembayaran..."
              : disabled && disabledLabel
                ? disabledLabel
                : "Lanjut Bayar"}
          </span>
        </span>

        {!disabled && (
          <span className="flex items-center gap-1.5">
            <span className="text-sm font-semibold opacity-90">
              {formatRupiah(product.price)}
            </span>
            <span>→</span>
          </span>
        )}
      </button>

      <div className="rounded-xl bg-surface-soft p-3.5 text-center shadow-button">
        <div className="mb-2 flex items-center justify-center gap-1.5">
          <span className="text-primary">🛡</span>
          <span className="text-xs font-semibold text-ink">
            Pembayaran Aman via Midtrans
          </span>
        </div>

        <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5 py-1">
          {methods.map((method) => (
            <span
              key={method}
              className="rounded bg-surface-card px-2 py-1 text-xs font-bold text-ink shadow-button"
            >
              {method}
            </span>
          ))}
        </div>

        <p className="mx-auto max-w-xs text-xs leading-5 text-ink-soft">
          Metode pembayaran dipilih langsung di halaman Midtrans yang
          terenkripsi. Tidak perlu memasukkan nomor rekening atau data sensitif
          di sini.
        </p>
      </div>
    </section>
  );
}
