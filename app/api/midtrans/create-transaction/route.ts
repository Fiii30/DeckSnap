import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

function getProducts() {
  const templatePrice = Number(process.env.TEMPLATE_PREMIUM_PRICE);
  const aiPrice = Number(process.env.AI_STYLE_MONTHLY_PRICE);

  if (
    !Number.isSafeInteger(templatePrice) ||
    templatePrice <= 0 ||
    !Number.isSafeInteger(aiPrice) ||
    aiPrice <= 0
  ) {
    throw new Error("Harga produk backend belum dikonfigurasi.");
  }

  return {
    templates: {
      name: "DeckSnap Template Premium - Permanen",
      price: templatePrice,
    },
    ai: {
      name: "DeckSnap AI Style - 1 Bulan",
      price: aiPrice,
    },
  };
}

export async function POST(req: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;

    if (!serverKey) {
      throw new Error("MIDTRANS_SERVER_KEY belum diatur.");
    }

    const authorization = req.headers.get("authorization");

    const accessToken = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 },
      );
    }

    const admin = createAdminClient();

    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 },
      );
    }

    const body = await req.json();

    if (body.productKey !== "templates" && body.productKey !== "ai") {
      return NextResponse.json(
        { error: "Produk tidak tersedia." },
        { status: 400 },
      );
    }

    const productKey: "templates" | "ai" = body.productKey;
    const product = getProducts()[productKey];

    // Cegah membeli ulang hak template permanen.
    if (productKey === "templates") {
      const { data: entitlement, error } = await admin
        .from("user_entitlements")
        .select("templates_unlocked")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (entitlement?.templates_unlocked) {
        return NextResponse.json(
          { error: "Template Premium permanen sudah kamu miliki." },
          { status: 409 },
        );
      }
    }

    // Lengkapi profile akun lama jika belum ada.
    const { error: profileError } = await admin.from("profiles").upsert(
      {
        id: user.id,
        full_name:
          user.user_metadata?.full_name ?? user.user_metadata?.name ?? null,
        avatar_url: user.user_metadata?.avatar_url ?? null,
      },
      {
        onConflict: "id",
        ignoreDuplicates: true,
      },
    );

    if (profileError) throw profileError;

    const orderId = `DS-${randomUUID()}`;

    const { error: insertError } = await admin.from("payments").insert({
      user_id: user.id,
      order_id: orderId,
      product_key: productKey,
      gross_amount: product.price,
      status: "pending",
    });

    if (insertError) throw insertError;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      throw new Error("NEXT_PUBLIC_APP_URL belum diatur.");
    }

    const finishUrl = new URL("/profile", appUrl).toString();

    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
    const snapBaseUrl = isProduction
      ? "https://app.midtrans.com"
      : "https://app.sandbox.midtrans.com";

    const response = await fetch(`${snapBaseUrl}/snap/v1/transactions`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString(
            "base64",
          )}`,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: orderId,
            gross_amount: product.price,
          },

          item_details: [
            {
              id: productKey,
              name: product.name,
              price: product.price,
              quantity: 1,
            },
          ],

          customer_details: {
            first_name:
              user.user_metadata?.full_name ??
              user.user_metadata?.name ??
              "Pengguna DeckSnap",
            email: user.email,
          },

          callbacks: {
            finish: finishUrl,
          },
        }),
        cache: "no-store",
      },
    );

    const transaction = await response.json();

    if (!response.ok || typeof transaction.token !== "string") {
      const { error: updateError } = await admin
        .from("payments")
        .update({
          status: "failed",
          updated_at: new Date().toISOString(),
        })
        .eq("order_id", orderId);

      if (updateError) throw updateError;

      console.error("Midtrans create error:", transaction);

      return NextResponse.json(
        { error: "Gagal membuat transaksi Midtrans." },
        { status: 502 },
      );
    }

    const { error: tokenError } = await admin
      .from("payments")
      .update({
        snap_token: transaction.token,
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);

    if (tokenError) throw tokenError;

    return NextResponse.json({
      token: transaction.token,
      orderId,
    });
  } catch (error) {
    console.error("Create transaction error:", error);

    return NextResponse.json(
      { error: "Gagal memproses transaksi." },
      { status: 500 },
    );
  }
}
