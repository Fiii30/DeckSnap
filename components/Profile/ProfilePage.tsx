"use client";

import { useState, useEffect } from "react";

import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

import { usePremium } from "@/lib/hooks/usePremium";

import ProfileHeader from "./sections/ProfileHeader";
import ProfileIdentity from "./sections/ProfileIdentity";
import AccessSummary from "./sections/AccessSummary";
import ProfileMenu from "./sections/ProfileMenu";
import AccountSettingsAccordion from "./sections/AccountSettingsAccordion";
import LogoutModal from "./modals/LogoutModal";
import DeleteAccountModal from "./modals/DeleteAccountModal";

export default function ProfilePage() {
  const router = useRouter();

  const [displayName, setDisplayName] = useState("Wafi");

  const [nameInput, setNameInput] = useState("Wafi");

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [isEditNameOpen, setIsEditNameOpen] = useState(false);

  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);

  const {
    templatesUnlocked,
    isLoading: isPremiumLoading,
    error: premiumError,
  } = usePremium();

  useEffect(() => {
    async function getUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
    }
    getUser();
  }, []);

  function handleSaveName() {
    const newName = nameInput.trim();

    if (newName) {
      setDisplayName(newName);
    }

    setIsEditNameOpen(false);
  }

  async function handleConfirmLogout() {
    const supabase = createClient();

    await supabase.auth.signOut();

    router.push("/login");
  }

  return (
    <main className="relative min-h-dvh bg-surface pb-10 pt-20 text-ink">
      <ProfileHeader onBack={() => router.back()} />

      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-4">
        <ProfileIdentity displayName={displayName} user={user} />

        <AccessSummary
          onTopUp={() =>
            alert("Prototype: fitur isi ulang token belum tersedia.")
          }
          onOpenPremium={() => router.push("/payment")}
          templatesUnlocked={templatesUnlocked}
          isPremiumLoading={isPremiumLoading}
        />

        <ProfileMenu
          onOpenPurchases={() =>
            alert("Prototype: halaman Pembelian Saya belum tersedia.")
          }
          onOpenHelp={() =>
            alert("Prototype: halaman Bantuan & Panduan belum tersedia.")
          }
          onOpenPrivacy={() =>
            alert("Prototype: halaman Kebijakan Privasi belum tersedia.")
          }
        />

        <AccountSettingsAccordion
          displayName={displayName}
          isOpen={isSettingsOpen}
          isEditNameOpen={isEditNameOpen}
          nameInput={nameInput}
          onToggle={() => setIsSettingsOpen((current) => !current)}
          onToggleEditName={() => {
            setNameInput(displayName);
            setIsEditNameOpen((current) => !current);
          }}
          onNameInputChange={setNameInput}
          onSaveName={handleSaveName}
          onDeleteAccount={() => setIsDeleteOpen(true)}
        />

        <section className="pt-1">
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-surface-hover py-3.5 text-sm font-semibold text-ink shadow-button transition-colors hover:bg-surface-muted"
          >
            ↪ Keluar
          </button>
        </section>
      </div>

      {isLogoutOpen && (
        <LogoutModal
          onCancel={() => setIsLogoutOpen(false)}
          onConfirm={handleConfirmLogout}
        />
      )}

      {isDeleteOpen && (
        <DeleteAccountModal
          onCancel={() => setIsDeleteOpen(false)}
          onConfirm={() => {
            setIsDeleteOpen(false);
            alert("Prototype: penghapusan akun belum diaktifkan.");
          }}
        />
      )}
    </main>
  );
}
