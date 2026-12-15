"use client";
import type { Title } from "../catalog/types";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  accountOwner,
  leaveAccount,
  pauseAccount,
  resumeAccount,
  stage,
  syncAccount,
  syncStatus,
} from "../library/account-store";
import { guestImportItems, subscribe } from "../library/storage";
import { browserClient } from "@/lib/supabase/browser";
export function Profile({ owner, email, titles }: { titles:Title[]; owner: string; email: string }) {
  const active = useSyncExternalStore(subscribe, accountOwner, () => null);
  const state = useSyncExternalStore(subscribe, syncStatus, () => "");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (active !== owner)
    return (
      <p>
        <Link href="/tai-khoan">Mở tài khoản hiện tại</Link>
      </p>
    );
  const guest = guestImportItems(titles),
    count = guest.saved.length + guest.progress.length;
  async function signOut() {
    const client = browserClient();
    if (!client) return;
    setBusy(true);
    setError("");
    pauseAccount(owner);
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
      if (accountOwner() === owner) leaveAccount();
      location.replace("/tai-khoan");
    } catch (e) {
      resumeAccount(owner);
      setError(e instanceof Error ? e.message : "Chưa đăng xuất được.");
      setBusy(false);
    }
  }
  return (
    <section className="account-card">
      <h1>Tài khoản</h1>
      <p>{email}</p>
      <p role="status">{state}</p>
      <Link href="/tu-phim">Mở tủ phim của tôi →</Link>
      {count > 0 && (
        <section className="import-guest">
          <h2>Nhập từ tủ khách</h2>
          <p>
            Thiết bị này có {guest.saved.length} phim đã lưu và{" "}
            {guest.progress.length} mốc xem của khách. Chọn nhập để thêm vào tài
            khoản này.
          </p>
          <button
            className="button secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                for (const c of [...guest.saved, ...guest.progress]) stage(c);
                await syncAccount();
              } finally {
                setBusy(false);
              }
            }}
          >
            Nhập dữ liệu khách
          </button>
        </section>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="button secondary" disabled={busy} onClick={signOut}>
        Đăng xuất
      </button>
    </section>
  );
}
