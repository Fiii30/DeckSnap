export type ProductKey = "template" | "ai";

export type PaymentStatus = "pending" | "success" | "failed";

export type PaymentProduct = {
  key: ProductKey;
  title: string;
  description: string;
  price: number;
  receiptTitle: string;
  clarification: string;
  successMessage: string;
  icon: string;
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const PAYMENT_PRODUCTS: Record<ProductKey, PaymentProduct> = {
  template: {
    key: "template",
    title: "Template Premium",
    description: "Buat lebih banyak deck dan buka varian kartu eksklusif.",
    price: 49000,
    receiptTitle: "Template Premium (Permanen)",
    clarification:
      "Fitur AI Style dijual terpisah, tidak termasuk dalam paket ini.",
    successMessage:
      "Kuota deck tanpa batas dan akses Template Premium kini aktif permanen.",
    icon: "▦",
  },
  ai: {
    key: "ai",
    title: "AI Style",
    description: "Ubah gaya foto untuk seluruh kartu-kartumu secara otomatis.",
    price: 29000,
    receiptTitle: "AI Style (1 Bulan)",
    clarification: "Berlaku 1 bulan. Paket Template Premium JQKA/Trivia permanen dijual terpisah.",
    successMessage: "Akses AI Style kini aktif selama 1 bulan di akunmu.",
    icon: "✦",
  },
};
