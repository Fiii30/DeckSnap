import { Suspense } from "react";
import PaymentPage from "@/components/Payment/PaymentPage";

export default function PaymentRoute() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-surface text-ink">
          <p className="text-sm font-semibold">Memuat Pembayaran...</p>
        </main>
      }
    >
      <PaymentPage />
    </Suspense>
  );
}