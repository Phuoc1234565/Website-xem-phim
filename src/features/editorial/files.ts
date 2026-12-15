import "server-only";
import { createHash } from "node:crypto";
import { open, realpath } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { Asset } from "./types";
import { EditorialError, headers } from "./server";

const kinds = {
  "video.mp4": ["video", "video/mp4", 128 * 1024 * 1024],
  "poster.webp": ["poster", "image/webp", 5 * 1024 * 1024],
  "sub.vtt": ["vtt", "text/vtt; charset=utf-8", 512 * 1024],
} as const;
const missing = () =>
  new EditorialError("Tệp không khả dụng hoặc đã thay đổi.", 404);
async function verified(pack: Asset, file: string) {
  if (!pack || !Object.hasOwn(kinds, file)) throw missing();
  const [field, mime, max] = kinds[file as keyof typeof kinds];
  const digest = pack[field];
  if (!digest || !/^[0-9a-f]{64}$/.test(digest)) throw missing();
  const legacy = /^legacy-[12]$/.test(pack.id);
  const storage = process.env.EDITORIAL_MEDIA_DIR;
  if (!legacy && (!storage || !path.isAbsolute(storage))) throw missing();
  const root = await realpath(legacy ? "public" : storage!);
  const rel = path.relative(await realpath("."), root);
  if (!legacy && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel))
    throw missing();
  const name = legacy
    ? field === "poster"
      ? "art/after-zero.webp"
      : "media/after-zero-" + pack.id.slice(-1) + ".mp4"
    : digest + path.extname(file);
  const absolute = await realpath(path.join(root, name)).catch(() => null);
  if (!absolute?.startsWith(root + path.sep)) throw missing();
  const handle = await open(absolute, "r");
  try {
    const { size } = await handle.stat();
    if (size < 10 || size > max) throw missing();
    const head = Buffer.alloc(16);
    await handle.read(head, 0, 16, 0);
    const mark = head.toString("ascii");
    if (
      field === "video"
        ? mark.slice(4, 8) !== "ftyp"
        : field === "poster"
          ? !mark.startsWith("RIFF") || mark.slice(8, 12) !== "WEBP"
          : !mark.startsWith("WEBVTT")
    )
      throw missing();
    const hash = createHash("sha256");
    for await (const chunk of handle.createReadStream({
      autoClose: false,
      start: 0,
    }))
      hash.update(chunk);
    if (hash.digest("hex") !== digest) throw missing();
    return { handle, size, mime };
  } catch (error) {
    await handle.close();
    throw error;
  }
}
export async function verifyPack(pack: Asset | undefined, captions: string) {
  if (!pack?.enabled) throw missing();
  for (const file of [
    "video.mp4",
    "poster.webp",
    ...(captions === "webvtt" ? ["sub.vtt"] : []),
  ]) {
    const { handle } = await verified(pack, file);
    await handle.close();
  }
}
export async function streamFile(req: Request, pack: Asset, file: string) {
  const { handle, size, mime } = await verified(pack, file);
  const range = req.headers.get("range");
  let start = 0,
    end = size - 1;
  const out = new Headers({
    ...headers,
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match?.[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    } else if (match?.[2]) start = Math.max(0, size - Number(match[2]));
    else start = size;
    if (start > end || !Number.isSafeInteger(start)) {
      await handle.close();
      out.set("Content-Range", "bytes */" + size);
      return new Response(null, { status: 416, headers: out });
    }
    out.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  }
  out.set("Content-Length", String(end - start + 1));
  if (req.method === "HEAD") await handle.close();
  return new Response(
    req.method === "HEAD"
      ? null
      : (Readable.toWeb(
          handle.createReadStream({ start, end }),
        ) as ReadableStream),
    { status: range ? 206 : 200, headers: out },
  );
}
