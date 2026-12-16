import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { ingest } from "../../scripts/editorial-assets.mjs";

function sample(owner) {
  const dir = resolve(process.env.EDITORIAL_MEDIA_DIR, "fixture");
  mkdirSync(dir, { recursive: true });
  // A synthetic moving test pattern. No footage or production files involved.
  const base = [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    "testsrc2=size=480x270:rate=24",
  ];
  execFileSync(
    ffmpeg.path,
    [
      ...base,
      "-t",
      "12",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      join(dir, "video.mp4"),
    ],
    { windowsHide: true },
  );
  execFileSync(
    ffmpeg.path,
    [...base, "-frames:v", "1", "-c:v", "libwebp", join(dir, "poster.webp")],
    { windowsHide: true },
  );
  writeFileSync(
    join(dir, "sub.vtt"),
    "WEBVTT\n\n00:00:00.100 --> 00:00:09.000\nBảng màu kiểm tra nội bộ\n",
  );
  return ingest(dir, "test-pattern", owner, "webvtt");
}

export async function editorialFixture(users) {
  const db = new PGlite();
  const password = process.env.EDITORIAL_TEST_PASSWORD;
  if (!password || !process.env.EDITORIAL_GATEWAY)
    throw Error("Missing random fixture secrets");
  await db.exec(`create schema auth; create role anon; create role authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`);
  await db.exec(
    readFileSync("supabase/migrations/20261215102207_editorial.sql", "utf8"),
  );
  await db.exec(readFileSync("supabase/editorial-seed.sql", "utf8"));
  await db.query(
    "insert into editorial.gateway(digest) values(sha256(convert_to($1,'UTF8')))",
    [process.env.EDITORIAL_GATEWAY],
  );
  for (const role of ["editor", "second", "admin", "member"]) {
    const id = randomUUID(),
      email = role + "@example.test";
    users.set(email, { id, email, password, confirmed: true });
    await db.query("insert into auth.users values ($1)", [id]);
    if (role !== "member")
      await db.query("insert into editorial.staff_roles values ($1,$2)", [
        id,
        role === "second" ? "editor" : role,
      ]);
    if (role === "editor") {
      await db.query(
        "update editorial.series set editor=$1 where slug='after-zero'",
        [id],
      );
      const pack = sample(id);
      await db.query(
        "insert into editorial.assets(id,label,owner_id,video,poster,vtt,burned) values ($1,'Bảng màu thử nghiệm',$2,$3,$4,$5,false)",
        [pack.id, id, pack.video, pack.poster, pack.vtt],
      );
    }
  }
  // Only the isolated Playwright process can arm these one-shot catalog faults.
  // Expire the actual PGlite release so both the public view and file RPC see it.
  let fault = null;
  const setExpiry = (expired) =>
    db.query(
      "update editorial.releases set expires = case when $1::boolean then now() - interval '1 second' end where item='after-zero/1/2' and rev=1",
      [expired],
    );
  return async (user, cmd, send) => {
    try {
      if (
        process.env.EDITORIAL_TEST_CONTROLS === "1" &&
        cmd?.action === "fixture" &&
        cmd.key === password
      ) {
        if (cmd.mode === "reset") {
          fault = null;
          await setExpiry(false);
        } else if (
          ["expired", "unavailable", "visibility-offline"].includes(cmd.mode) &&
          [1, 2].includes(cmd.read)
        ) {
          fault = { mode: cmd.mode, remaining: cmd.read };
        } else return send({ message: "Bad fixture mode" }, 400);
        return send({ ok: true });
      }
      if (cmd?.action === "visible" && fault?.mode === "visibility-offline") {
        fault = null;
        return send({ message: "Fixture visibility offline", code: "08006" }, 503);
      }
      if (cmd?.action === "catalog" && fault && fault.mode !== "visibility-offline" && --fault.remaining === 0) {
        const { mode } = fault;
        fault = null;
        if (mode === "unavailable")
          return send({ message: "Fixture catalog offline", code: "08006" }, 503);
        await setExpiry(true);
      }
      const result = await db.transaction(async (tx) => {
        await tx.exec(
          user ? "set local role authenticated" : "set local role anon",
        );
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
          user?.id ?? "",
        ]);
        const q = await tx.query(
          "select public.editorial_action($1::jsonb) as result",
          [JSON.stringify(cmd)],
        );
        return q.rows[0].result;
      });
      return send(result);
    } catch (err) {
      return send(
        { message: err.message, code: err.code },
        err.code === "42501" ? 403 : 400,
      );
    }
  };
}
