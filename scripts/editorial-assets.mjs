// Trusted local ingestion. Run after editorial QC. No HTTP or database credentials.
import { createHash } from "node:crypto";
import {
  writeFileSync,
  readFileSync,
  mkdirSync,
  statSync,
  realpathSync,
} from "node:fs";
import { join, extname, isAbsolute, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

export function ingest(dir, id, owner, mode) {
  if (
    !/^[a-z][a-z0-9-]{2,71}$/.test(id) ||
    id.startsWith("legacy-") ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(owner) ||
    !["burned-in", "webvtt", "none"].includes(mode)
  )
    throw Error("Kiểm tra ID, UUID và loại phụ đề.");
  const store = process.env.EDITORIAL_MEDIA_DIR;
  if (!store || !isAbsolute(store))
    throw Error("Cần đường dẫn tuyệt đối EDITORIAL_MEDIA_DIR.");
  mkdirSync(store, { recursive: true });
  const rel = relative(realpathSync("."), realpathSync(store));
  if (!isAbsolute(rel) && !rel.startsWith(".." + sep))
    throw Error("Đặt kho ngoài dự án.");
  function keep(name, limit, check) {
    const file = join(dir, name);
    if (statSync(file).size > limit) throw Error("Tệp quá lớn");
    const bytes = readFileSync(file);
    if (!check(bytes)) throw Error("Sai định dạng " + name);
    const hash = createHash("sha256").update(bytes).digest("hex");
    const dest = join(store, hash + extname(name));
    try {
      writeFileSync(dest, bytes, { flag: "wx", mode: 0o600 });
    } catch (err) {
      if (err.code !== "EEXIST" || !readFileSync(dest).equals(bytes)) throw err;
    }
    return hash;
  }
  const video = keep(
    "video.mp4",
    128 * 1024 * 1024,
    (b) =>
      b.toString("ascii", 4, 8) === "ftyp" &&
      b.includes("moov") &&
      b.includes("mdat"),
  );
  const poster = keep(
    "poster.webp",
    5 * 1024 * 1024,
    (b) =>
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  );
  const vtt =
    mode === "webvtt"
      ? keep(
          "sub.vtt",
          512 * 1024,
          (b) => /^WEBVTT[\r\n]/.test(b.toString()) && b.includes("-->"),
        )
      : null;
  return { id, owner, video, poster, vtt, burned: mode === "burned-in" };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { id, owner, video, poster, vtt, burned } = ingest(
    ...process.argv.slice(2),
  );
  console.log(`insert into editorial.assets(id,label,owner_id,video,poster,vtt,burned)
values ('${id}','${id}','${owner}','${video}','${poster}',${vtt ? "'" + vtt + "'" : "null"},${burned});`);
}
