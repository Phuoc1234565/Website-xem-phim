"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { accountOwner, syncAccount } from "../library/account-store";
import { clampPosition, readProgress, saveProgress } from "../library/storage";
type Props = {
  storageKey: string;
  url: string;
  poster: string;
  captions?: string;
  label: string;
};
export function NativePlayer(props: Props) {
  const [ready, setReady] = useState(() => !accountOwner());
  useEffect(() => {
    if (!accountOwner()) return;
    let mounted = true;
    void syncAccount().finally(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return ready ? (
    <Video {...props} />
  ) : (
    <div className="screen" role="status">
      Đang tải mốc xem…
    </div>
  );
}
function Video({ storageKey, url, poster, captions, label }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const ownerAtMount = accountOwner();
    let ready = false,
      lastWrite = 0,
      interacted = false;
    let restoring = false;
    let completed = readProgress(storageKey)?.completed ?? false;
    let savedPosition = -1;
    let savedCompletion = completed;
    function store() {
      if (
        !v ||
        ownerAtMount !== accountOwner() ||
        !ready ||
        !interacted ||
        v.seeking ||
        !Number.isFinite(v.duration) ||
        v.duration <= 0
      )
        return;
      if (savedPosition === v.currentTime && savedCompletion === completed)
        return;
      savedPosition = v.currentTime;
      savedCompletion = completed;
      lastWrite = Date.now();
      saveProgress(storageKey, {
        positionSeconds: v.currentTime,
        durationSeconds: v.duration,
        updatedAt: lastWrite,
        completed,
      });
    }
    function metadata() {
      if (!v || ready) return;
      const p = readProgress(storageKey);
      if (p && !p.completed && p.positionSeconds > 0) {
        restoring = true;
        v.currentTime = clampPosition(p.positionSeconds, v.duration);
      }
      ready = true;
      setStatus("ready");
    }
    const play = () => {
      interacted = true;
      if (v.currentTime < 1) completed = false;
    };
    const seek = () => {
      if (restoring) {
        restoring = false;
        return;
      }
      interacted = true;
      store();
    };
    const time = () => {
      if (!v.paused && Date.now() - lastWrite >= 15000) store();
    };
    const ended = () => {
      completed = true;
      interacted = true;
      store();
    };
    const error = () => {
      ready = false;
      setStatus("error");
    };
    v.addEventListener("loadedmetadata", metadata);
    v.addEventListener("play", play);
    v.addEventListener("pause", store);
    v.addEventListener("seeked", seek);
    v.addEventListener("timeupdate", time);
    v.addEventListener("ended", ended);
    v.addEventListener("error", error);
    window.addEventListener("pagehide", store);
    if (v.error) error();
    else if (v.readyState >= 1) metadata();
    return () => {
      store();
      v.removeEventListener("loadedmetadata", metadata);
      v.removeEventListener("play", play);
      v.removeEventListener("pause", store);
      v.removeEventListener("seeked", seek);
      v.removeEventListener("timeupdate", time);
      v.removeEventListener("ended", ended);
      v.removeEventListener("error", error);
      window.removeEventListener("pagehide", store);
    };
  }, [storageKey, url, attempt]);
  return (
    <>
      <div className="screen">
        <video
          key={attempt}
          ref={ref}
          src={url}
          poster={poster}
          controls
          playsInline
          preload="metadata"
          aria-label={label}
        >
          {captions && (
            <track
              kind="subtitles"
              label="Tiếng Việt"
              srcLang="vi"
              src={captions}
            />
          )}
        </video>
        {status === "loading" && (
          <span className="loading" role="status">
            Đang tải video…
          </span>
        )}
        {status === "error" && (
          <div className="player-error" role="alert">
            <h3>Không tải được video</h3>
            <button
              className="button secondary"
              onClick={() => {
                setStatus("loading");
                retry((x) => x + 1);
              }}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
      {status === "ready" && (
        <button
          className="text-btn"
          onClick={() => {
            if (ref.current) {
              ref.current.currentTime = 0;
              void ref.current.play().catch(() => {});
            }
          }}
        >
          <RotateCcw size={14} />
          Xem lại từ đầu
        </button>
      )}
    </>
  );
}
