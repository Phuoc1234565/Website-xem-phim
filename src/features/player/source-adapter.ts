import type { Source } from "../catalog/types";
import { validSource } from "../catalog/validation";

export function adapter(source: Source, nativeHls: boolean) {
  if (!validSource(source)) return "invalid";
  if (source.kind === "hls") return nativeHls ? "native" : "hls.js";
  return source.kind === "mp4" ? "native" : source.kind;
}

export function attach(video: HTMLVideoElement, source: Source, fail: () => void) {
  let disposed = false;
  let engine: import("hls.js").default | undefined;
  const mode = adapter(source, !!video.canPlayType("application/vnd.apple.mpegurl"));
  if (mode === "native") video.src = source.url;
  else if (mode === "hls.js") {
    void import("hls.js").then(({ default: Hls }) => {
      if (disposed) return;
      if (!Hls.isSupported()) return fail();
      engine = new Hls();
      engine.on(Hls.Events.ERROR, (_, data) => {
        if (!disposed && data.fatal) fail();
      });
      engine.loadSource(source.url);
      engine.attachMedia(video);
    }).catch(() => { if (!disposed) fail(); });
  } else fail();
  return () => {
    disposed = true;
    engine?.destroy();
    video.removeAttribute("src");
    video.load();
  };
}
