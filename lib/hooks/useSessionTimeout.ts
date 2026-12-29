"use client";

import { useEffect, useRef } from "react";

import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

type SessionTimeoutOptions = {
  timeboxHours?: number;
  inactivityHours?: number;
};

const LOGIN_TIME_KEY = "session_login_time";
const LAST_ACTIVITY_KEY = "session_last_activity";

export function useSessionTimeout({
  timeboxHours = 8,
  inactivityHours = 2,
}: SessionTimeoutOptions = {}) {
  const router = useRouter();

  // Simpan waktu login & aktivitas terakhir di ref biar tidak re-render.
  const loginTimeRef = useRef<number | null>(null);
  const lastActivityRef = useRef<number | null>(null);

  useEffect(() => {
    const supabase = createClient();

    const timeboxMs = timeboxHours * 60 * 60 * 1000;
    const inactivityMs = inactivityHours * 60 * 60 * 1000;

    const savedLogin = localStorage.getItem(LOGIN_TIME_KEY);
    const savedActivity = localStorage.getItem(LAST_ACTIVITY_KEY);

    loginTimeRef.current = savedLogin ? Number(savedLogin) : null;
    lastActivityRef.current = savedActivity
      ? Number(savedActivity)
      : Date.now();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        const now = Date.now();
        loginTimeRef.current = now;
        lastActivityRef.current = now;
        localStorage.setItem(LOGIN_TIME_KEY, String(now));
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }

      if (event === "SIGNED_OUT") {
        loginTimeRef.current = null;
        lastActivityRef.current = null;
        localStorage.removeItem(LOGIN_TIME_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        router.replace("/login");
      }
    });

    function updateActivity() {
      const now = Date.now();
      lastActivityRef.current = now;
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    }

    const events = [
      "click",
      "keydown",
      "mousemove",
      "touchstart",
      "scroll",
    ] as const;

    events.forEach((event) =>
      window.addEventListener(event, updateActivity, { passive: true }),
    );

    const interval = setInterval(() => {
      const now = Date.now();

      if (loginTimeRef.current && now - loginTimeRef.current > timeboxMs) {
        supabase.auth.signOut();
        return;
      }

      if (
        lastActivityRef.current &&
        now - lastActivityRef.current > inactivityMs
      ) {
        supabase.auth.signOut();
        return;
      }
    }, 30_000);

    return () => {
      subscription.unsubscribe();
      events.forEach((event) =>
        window.removeEventListener(event, updateActivity),
      );
      clearInterval(interval);
    };
  }, [router, timeboxHours, inactivityHours]);
}
