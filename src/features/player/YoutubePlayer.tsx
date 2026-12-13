"use client";
import { useEffect, useRef, useState } from "react";
import { clampPosition, readProgress, saveProgress } from "../library/storage";
declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
  }
}
let api: Promise<typeof YT> | undefined;
function youtubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!api)
    api = new Promise<typeof YT>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        api = undefined;
        reject(new Error("YouTube unavailable"));
      };
      const timeout = window.setTimeout(fail, 12000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        resolve(window.YT);
      };
      script.onerror = fail;
      document.head.appendChild(script);
    });
  return api;
}
export function YoutubePlayer({
  id,
  storageKey,
}: {
  id: string;
  storageKey: string;
}) {
  const host = useRef<HTMLDivElement>(null),
    live = useRef<YT.Player | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading"),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let disposed = false,
      played = false,
      ready = false,
      completed = false,
      lastWrite = 0,
      lastPos = 0;
    const cached = readProgress(storageKey);
    const node = document.createElement("div");
    box.replaceChildren(node);
    let player: YT.Player | undefined;
    function flush() {
      if (!ready || !played || !player) return;
      const durationSeconds = player.getDuration(),
        positionSeconds = player.getCurrentTime();
      if (!(durationSeconds > 0) || !Number.isFinite(positionSeconds)) return;
      lastWrite = Date.now();
      saveProgress(storageKey, {
        positionSeconds: clampPosition(positionSeconds, durationSeconds),
        durationSeconds,
        completed,
        updatedAt: lastWrite,
      });
    }
    const fail = () => {
      if (!disposed) {
        ready = false;
        setState("error");
      }
    };
    const timeout = window.setTimeout(fail, 20000);
    youtubeApi()
      .then((Y) => {
        if (disposed) return;
        player = new Y.Player(node, {
          videoId: id,
          playerVars: {
            origin: location.origin,
            playsinline: 1,
            start:
              cached && !cached.completed
                ? Math.floor(cached.positionSeconds)
                : 0,
          },
          events: {
            onReady: () => {
              clearTimeout(timeout);
              if (!disposed) {
                ready = true;
                setState("ready");
              }
            },
            onStateChange: ({ data }) => {
              if (!ready || disposed) return;
              if (data === Y.PlayerState.PLAYING) {
                played = true;
                completed = false;
              }
              if (data === Y.PlayerState.ENDED) {
                completed = true;
                flush();
              }
              if (data === Y.PlayerState.PAUSED) flush();
            },
            onError: fail,
          },
        });
        live.current = player;
      })
      .catch(fail);
    const tick = window.setInterval(() => {
      if (!ready || !played || !player) return;
      const pos = player.getCurrentTime();
      if (
        Math.abs(pos - lastPos) > 3 ||
        (player.getPlayerState() === 1 && Date.now() - lastWrite >= 15000)
      )
        flush();
      lastPos = pos;
    }, 1000);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      disposed = true;
      ready = false;
      clearTimeout(timeout);
      clearInterval(tick);
      window.removeEventListener("pagehide", flush);
      player?.destroy();
      live.current = null;
    };
  }, [id, storageKey, attempt]);
  return (
    <>
      <div className="screen">
        <div className="yt" ref={host} />
        {state === "loading" && (
          <span className="loading">Đang kết nối YouTube…</span>
        )}
        {state === "error" && (
          <div className="player-error" role="alert">
            <h3>Nguồn nhúng chưa khả dụng</h3>
            <button
              className="button secondary"
              onClick={() => {
                setState("loading");
                retry((x) => x + 1);
              }}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
      <div className="actions">
        {state === "ready" && (
          <button
            className="text-btn"
            onClick={() => {
              live.current?.seekTo(0, true);
              live.current?.playVideo();
            }}
          >
            Xem lại từ đầu
          </button>
        )}
        <a
          className="text-btn"
          href={"https://www.youtube.com/watch?v=" + id}
          target="_blank"
          rel="noreferrer"
        >
          Xem ở nguồn chính thức ↗
        </a>
      </div>
    </>
  );
}
