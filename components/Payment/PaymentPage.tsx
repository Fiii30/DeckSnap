"use client";

import { useEffect, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import PaymentHeader from "./sections/PaymentHeader";
import ProductSwitcher from "./sections/ProductSwitcher";
import ProductCard from "./sections/ProductCard";
import PaymentSummary from "./sections/PaymentSummary";
import PaymentAction from "./sections/PaymentAction";

import type { ProductKey } from "./data/payment-types";
import { PAYMENT_PRODUCTS } from "./data/payment-types";

import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { usePremium } from "@/lib/hooks/usePremium";

function getUserInitials(user: User | null): string {
  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "DS";

  const parts = fullName.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "DS";
}

export default function PaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialProduct: ProductKey =
    searchParams.get("product") === "template" ? "template" : "ai";

  const [activeProduct, setActiveProduct] = useState<ProductKey>(initialProduct);
  const [isPaying, setIsPaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const { permanentTemplates } = usePremium();

  useEffect(() => {
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;

    if (!clientKey) {
      console.error("NEXT_PUBLIC_MIDTRANS_CLIENT_KEY belum diatur.");
      return;
    }

    const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
    const script = document.createElement("script");
    script.src = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", clientKey);
    script.async = true;
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function getUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!cancelled) {
        setUser(data.user);
      }
    }

    void getUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const alreadyOwnsTemplate =
    activeProduct === "template" && permanentTemplates;

  async function handlePay() {
    if (isPaying || alreadyOwnsTemplate) return;

    setStatusMessage(null);

    const snap = (
      window as unknown as {
        snap?: {
          pay: (
            token: string,
            options?: {
              onSuccess?: () => void;
              onPending?: () => void;
              onError?: () => void;
              onClose?: () => void;
            },
          ) => void;
        };
      }
    ).snap;

    if (!snap) {
      setStatusMessage("Pembayaran belum siap. Coba lagi sebentar.");
      return;
    }

    setIsPaying(true);

    try {
      const supabase = createClient();

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.replace("/login");
        return;
      }

      const res = await fetch("/api/midtrans/create-transaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          productKey: activeProduct === "ai" ? "ai" : "templates",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Gagal membuat transaksi.");
      }

      if (typeof data.token !== "string") {
        throw new Error("Token pembayaran tidak tersedia.");
      }

      snap.pay(data.token, {
        onSuccess: () => {
          // Bukan mengaktifkan Premium dari browser.
          // Profile akan membaca hasil aktivasi dari database.
          router.push("/profile");
        },
        onPending: () => {
          setStatusMessage("Pembayaran masih menunggu penyelesaian.");
          setIsPaying(false);
        },
        onError: () => {
          setStatusMessage("Pembayaran gagal. Silakan coba kembali.");
          setIsPaying(false);
        },
        onClose: () => {
          // Menutup popup tidak selalu berarti transaksi gagal.
          setIsPaying(false);
        },
      });
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Gagal membuka pembayaran.",
      );
      setIsPaying(false);
    }
  }

  const product = PAYMENT_PRODUCTS[activeProduct];

  return (
    <main className="relative min-h-dvh bg-surface pb-12 pt-20 text-ink">
      <PaymentHeader
        initials={getUserInitials(user)}
        onBack={() => router.push("/")}
      />

      <div className="mx-auto w-full max-w-md px-4">
        <ProductSwitcher
          products={Object.values(PAYMENT_PRODUCTS)}
          activeProduct={activeProduct}
          onSelectProduct={(key) => {
            setActiveProduct(key);
            setStatusMessage(null);
          }}
        />

        <ProductCard product={product} />

        <PaymentSummary product={product} />

        {statusMessage && (
          <p
            role="status"
            className="mb-4 rounded-xl bg-danger/10 px-4 py-3 text-center text-xs font-semibold text-danger"
          >
            {statusMessage}
          </p>
        )}

        <PaymentAction
          product={product}
          isProcessing={isPaying}
          disabled={alreadyOwnsTemplate}
          disabledLabel="Sudah Dimiliki (Permanen)"
          onContinue={handlePay}
        />
      </div>
    </main>
  );
}
