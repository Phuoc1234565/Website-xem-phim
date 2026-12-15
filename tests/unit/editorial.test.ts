import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const db = new PGlite();
const [editor, other, admin, member] = Array.from({ length: 4 }, () =>
  randomUUID(),
);
const gateway = randomUUID();
const seed = readFileSync("supabase/editorial-seed.sql", "utf8");
const item = "thu-nghiem/2/7";
const body = {
  title: "Mẫu riêng",
  name: "Bản gốc",
  genre: "Kịch",
  description: "Mô tả",
  year: 2026,
  quarter: "Hạ",
  language: "Việt",
  captions: "none",
  asset: "sample",
  checked: true,
  rights: "project",
  evidence: "Hồ sơ nội bộ",
  cut: "V1",
};
beforeAll(async () => {
  await db.exec(`create schema auth; create role anon; create role authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;`);
  await db.exec(
    readFileSync("supabase/migrations/20261215102207_editorial.sql", "utf8"),
  );
  await db.exec(seed);
  await db.exec(`insert into auth.users values ('${editor}'),('${other}'),('${admin}'),('${member}');
    insert into editorial.gateway(digest) values (sha256(convert_to('${gateway}','UTF8')));
    insert into editorial.staff_roles values ('${editor}','editor'),('${other}','editor'),('${admin}','admin');
    insert into editorial.assets(id,label,owner_id,video,poster,burned)
      values ('sample','Mẫu','${editor}',repeat('a',64),repeat('b',64),false);`);
}, 45000);
afterAll(() => db.close());

function run(id: string, action: string, version = 0, extra: object = {}) {
  return db.transaction(async (tx) => {
    await tx.exec(id ? "set local role authenticated" : "set local role anon");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [id]);
    const r = await tx.query<{ result: unknown }>(
      "select public.editorial_action($1::jsonb) as result",
      [JSON.stringify({ action, item, version, gateway, ...extra })],
    );
    return r.rows[0].result;
  });
}
it("chặn khách, hội viên, tự cấp quyền và gọi ghi trực tiếp thiếu mã máy chủ", async () => {
  for (const id of ["", member])
    await expect(run(id, "desk")).rejects.toThrow(/denied/);
  await expect(run(editor, "save", 0, { body, gateway: "" })).rejects.toThrow(
    /denied/,
  );
  await expect(
    db.transaction(async (tx) => {
      await tx.exec(
        "set local role authenticated; insert into editorial.staff_roles values ('" +
          member +
          "','admin')",
      );
    }),
  ).rejects.toThrow(/permission/);
  await expect(
    run(editor, "hide", 1, { item: "after-zero/1/1" }),
  ).rejects.toThrow(/denied/);
});
it("ẩn seed rồi chạy lại không làm sống lại tập", async () => {
  await run(admin, "hide", 1, { item: "after-zero/1/1", reason: "rights" });
  await db.exec(seed);
  expect(await run("", "catalog")).toHaveLength(1);
});
it("từ chối khi thiếu quyền, sai phụ đề, lịch sai hoặc đã hết hạn", async () => {
  let version = 0;
  for (const bad of [
    { evidence: "" },
    { captions: "webvtt" },
    { checked: false },
    { expires: "2001-01-01T00:00Z" },
    { scheduledAt: "2026-02-30T00:00Z" },
    { scheduledAt: "2099-01-01T00:00Z" },
  ]) {
    await run(editor, "save", version++, { body: { ...body, ...bad } });
    await expect(run(editor, "submit", version)).rejects.toThrow();
  }
  await expect(run(other, "save", version, { body })).rejects.toThrow(/denied/);
  expect(JSON.stringify(await run(other, "desk"))).not.toContain("Mẫu riêng");
  await run(editor, "save", version++, { body });
  await run(editor, "submit", version++);
  await expect(run(editor, "save", version, { body })).rejects.toThrow(
    /conflict/,
  );
  await expect(run(editor, "publish", version)).rejects.toThrow(/denied/);
  await expect(
    run(admin, "return", version, { reason: "metadata" }),
  ).rejects.toThrow(/feedback/);
  await expect(
    run(admin, "rollback", version, { rev: version, reason: "metadata" }),
  ).rejects.toThrow(/revision/);
  expect(JSON.stringify(await run("", "catalog"))).not.toContain("Mẫu riêng");
  await db.exec(
    "alter table editorial.events add constraint fail_audit check(action <> 'publish')",
  );
  await expect(run(admin, "publish", version)).rejects.toThrow(/fail_audit/);
  expect(await run("", "catalog")).toHaveLength(1);
  await db.exec("alter table editorial.events drop constraint fail_audit");
  const results = await Promise.allSettled([
    run(admin, "publish", version),
    run(admin, "publish", version),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(await run("", "file", 0, { rev: version + 1 })).toMatchObject({ id: "sample" });
  const visible = JSON.stringify(await run("", "catalog"));
  expect(visible).toContain("Mẫu riêng");
  expect(visible).not.toContain(body.evidence);
  expect(
    (await db.query("select * from editorial.events where action='publish'"))
      .rows,
  ).toHaveLength(1);
  await db.exec(
    "update editorial.releases set expires=now()-interval '1 day',body=body||jsonb_build_object('expires','2001-01-01T00:00Z') where item='thu-nghiem/2/7'",
  );
  expect(await run("", "catalog")).toHaveLength(1);
  expect(await run("", "file", 0, { rev: version + 1 })).toBeNull();
  await run(admin, "hide", version + 1, { reason: "rights" });
  await expect(
    run(admin, "rollback", version + 2, {
      rev: version + 1,
      reason: "quality",
    }),
  ).rejects.toThrow(/expired/);
});
