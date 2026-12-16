"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, RefreshCw } from "lucide-react";
import styles from "./AppControls.module.css";

type InstallPrompt = Event & { prompt: () => Promise<void> };

// A connected tab may already have loaded an account, a player or an edit
// form. Unmount that tree on disconnect. Reconnect via a fresh request so an
// old account cannot reappear while the session is being revalidated.
export function ConnectionGuard({ children }: { children: ReactNode }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const disconnected = () => setOffline(true);
    const checkNetwork = () => {
      if (!navigator.onLine) disconnected();
    };
    window.addEventListener("offline", disconnected);
    window.addEventListener("pageshow", checkNetwork);
    queueMicrotask(checkNetwork);
    return () => {
      window.removeEventListener("offline", disconnected);
      window.removeEventListener("pageshow", checkNetwork);
    };
  }, []);
  if (!offline) return children;
  return (
    <main className={styles.offline} aria-live="assertive">
      <h1>Bạn đang ngoại tuyến</h1>
      <p>Kết nối lại mạng để xem phim và mở tài khoản.</p>
      <button type="button" className="button primary"
        onClick={() => location.replace(location.origin + location.pathname)}>
        Thử lại
      </button>
    </main>
  );
}

export function InstallAndUpdate() {
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [updated, setUpdated] = useState(false);
  const [failed, setFailed] = useState(false);
  const approved = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !window.isSecureContext || !("serviceWorker" in navigator)) return;
    const workers = navigator.serviceWorker;
    const controller = new AbortController();
    const { signal } = controller;
    const standalone = matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    let controlled = !!workers.controller;

    window.addEventListener("beforeinstallprompt", event => {
      if (standalone || !("prompt" in event) || typeof event.prompt !== "function") return;
      event.preventDefault();
      setInstall(event as InstallPrompt);
      setFailed(false);
    }, { signal });
    window.addEventListener("appinstalled", () => {
      setInstall(null);
      setIos(false);
    }, { signal });
    workers.addEventListener("controllerchange", () => {
      if (approved.current) return location.reload();
      // Don't interrupt playback or discard a draft in other tabs.
      if (controlled) {
        setWaiting(null);
        setUpdated(true);
      }
      controlled = true;
    }, { signal });

    void workers.register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(registration => {
        if (signal.aborted) return;
        const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        setIos(!standalone && appleMobile && /Version\/.+Safari\//.test(navigator.userAgent));
        function checkUpdate() {
          if (registration.active && registration.waiting) setWaiting(registration.waiting);
        }
        function watchInstall() {
          registration.installing?.addEventListener("statechange", checkUpdate, { signal });
          checkUpdate();
        }
        registration.addEventListener("updatefound", watchInstall, { signal });
        watchInstall();
      })
      .catch(() => {
        // Private modes may disable workers. Leave the website usable online.
        if (!signal.aborted) setInstall(null);
      });
    return () => controller.abort();
  }, []);

  if (!ios && !install && !waiting && !updated && !failed) return null;
  return (
    <div className={styles.controls}>
      {install ? (
        <button type="button" onClick={async () => {
          setInstall(null);
          try { await install.prompt(); } catch { setFailed(true); }
        }}>
          <Download size={16} aria-hidden /> Cài ứng dụng
        </button>
      ) : ios && (
        <details>
          <summary>Cài ứng dụng</summary>
          <p>Trong Safari, chọn Chia sẻ, chọn Thêm vào Màn hình chính rồi nhấn Thêm.</p>
        </details>
      )}
      {failed && <p role="status">Không mở được trình cài đặt. Hãy thử từ menu trình duyệt.</p>}
      {(waiting || updated) && (
        <button type="button" onClick={() => {
          if (!waiting || waiting.state !== "installed") return location.reload();
          approved.current = true;
          waiting.postMessage("ACTIVATE_UPDATE");
        }}>
          <RefreshCw size={16} aria-hidden /> Tải lại để cập nhật
        </button>
      )}
    </div>
  );
}
