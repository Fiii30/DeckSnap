"use client";

import { useCallback, useSyncExternalStore } from "react";

export const DECKS_USED_STORAGE_KEY = "decksnap-decks-used";

const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};

const getSnapshot = () => {
  const saved = localStorage.getItem(DECKS_USED_STORAGE_KEY);
  const parsed = saved ? Number(saved) : 0;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const getServerSnapshot = () => 0;

export const useDecksUsed = () => {
  const decksUsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const setDecksUsed = useCallback((value: number) => {
    localStorage.setItem(DECKS_USED_STORAGE_KEY, String(Math.max(0, value)));
    window.dispatchEvent(new Event("storage"));
  }, []);

  return { decksUsed, setDecksUsed };
};
  