"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { supabaseConfig } from "@/lib/supabase/config";
import {
  accountOwner,
  enterAccount,
  leaveAccount,
  syncAccount,
  syncStatus,
} from "../library/account-store";
import { subscribe } from "../library/storage";
export function SessionGate({ children }: { children: React.ReactNode }) {
  const configured = !!supabaseConfig();
  const [view, setView] = useState<string | null>(configured ? null : "guest");
  const state = useSyncExternalStore(subscribe, syncStatus, () => "");
  useEffect(() => {
    const client = browserClient();
    if (!client) return;
    let current: string | null | undefined,
      mounted = true;
    const initial = window.setTimeout(() => {
      if (mounted && current === undefined) setView("guest");
    }, 5500);
    const listener = client.auth.onAuthStateChange((_event, session) => {
      const owner = session?.user.id ?? null;
      if (current === owner) return;
      clearTimeout(initial);
      current = owner;
      if (!owner) {
        leaveAccount();
        setView("guest");
        return;
      }
      enterAccount(owner);
      setView(null);
      // Return from the Auth callback before invoking a service operation.
      queueMicrotask(
        () =>
          void syncAccount().finally(() => {
            if (mounted && current === owner) setView(owner);
          }),
      );
    });
    const refresh = () => {
      if (accountOwner() && document.visibilityState === "visible")
        void syncAccount();
    };
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    const poll = window.setInterval(refresh, 30000);
    return () => {
      mounted = false;
      clearTimeout(initial);
      clearInterval(poll);
      listener.data.subscription.unsubscribe();
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
      leaveAccount(false);
    };
  }, []);
  if (!view)
    return (
      <div className="wrap inner" role="status">
        Đang mở thư viện…
      </div>
    );
  return (
    <div key={view}>
      {view !== "guest" && state.startsWith("Chưa đồng bộ") && (
        <div className="sync-notice" role="status">
          {state} <button onClick={() => void syncAccount()}>Thử lại</button>
        </div>
      )}
      {children}
    </div>
  );
}
