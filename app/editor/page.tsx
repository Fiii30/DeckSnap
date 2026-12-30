import type { Metadata } from "next";
import { Suspense } from "react";

import EditorPage from "@/components/Editor/EditorPage";

export const metadata: Metadata = {
  title: "Editor Deck",
};

export default function EditorRoute() {
  return (
    <Suspense
      fallback={
        // Tampilan sementara saat Editor dimuat.
        <main className="flex min-h-dvh items-center justify-center bg-surface text-ink">
          <p className="text-sm font-semibold">Memuat Editor...</p>
        </main>
      }
    >
      {/* Editor membaca ?template=... lewat useSearchParams */}
      <EditorPage />
    </Suspense>
  );
}