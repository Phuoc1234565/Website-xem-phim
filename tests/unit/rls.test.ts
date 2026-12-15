import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, it, expect } from "vitest";
const db = new PGlite(),
  a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002";
const sql = readFileSync(
  "supabase/migrations/20261213120502_account_library.sql",
  "utf8",
);
async function asUser(id: string) {
  await db.exec("reset role; set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
}
beforeAll(async () => {
  await db.exec(`create schema auth; create role anon; create role authenticated;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ('${a}'),('${b}');`);
  await db.exec(sql);
}, 30000);
afterAll(() => db.close());
for (const table of ["saved_titles", "watch_progress"]) {
  const cols =
    table === "saved_titles"
      ? "saved"
      : "season_number,episode_number,position_seconds,duration_seconds";
  const values = table === "saved_titles" ? "true" : "1,1,30,130";
  const edit = table === "saved_titles" ? "saved=false" : "position_seconds=5";
  const conflict =
    table === "saved_titles"
      ? "user_id,title_slug"
      : "user_id,title_slug,season_number,episode_number";
  const insert = (
    owner: string,
  ) => `insert into public.${table}(user_id,title_slug,updated_at,change_id,${cols})
 values ('${owner}','after-zero','2026-01-01','${a}',${values})`;
  it(table + " · hai chủ sở hữu độc lập, guest bị chặn", async () => {
    await asUser(a);
    await db.exec(insert(a));
    await expect(db.exec(insert(b))).rejects.toThrow();
    await asUser(b);
    expect((await db.query("select * from " + table)).rows).toHaveLength(0);
    expect(
      (
        await db.query(
          `update ${table} set ${edit} where user_id='${a}' returning *`,
        )
      ).rows,
    ).toHaveLength(0);
    await db.exec(insert(b));
    expect((await db.query("select user_id from " + table)).rows).toEqual([
      { user_id: b },
    ]);
    await expect(
      db.exec(`update ${table} set user_id='${a}',updated_at='2026-01-02'`),
    ).rejects.toThrow();
    await expect(db.exec("delete from " + table)).rejects.toThrow();
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from " + table)).rejects.toThrow();
    await expect(db.exec(insert(a))).rejects.toThrow();
  });
  it(
    table + " · bản ghi cũ không khôi phục mục đã bỏ hoặc tua tiến trở lại",
    async () => {
      await asUser(a);
      await db.exec(`update ${table} set ${edit},updated_at='2026-01-02'`);
      await db.exec(
        insert(a) +
          ` on conflict (${conflict}) do update set updated_at=excluded.updated_at,${cols
            .split(",")
            .map((c) => c + "=excluded." + c)
            .join(",")}`,
      );
      const field = table === "saved_titles" ? "saved" : "position_seconds";
      expect(
        (await db.query("select " + field + " from " + table)).rows,
      ).toEqual([{ [field]: table === "saved_titles" ? false : 5 }]);
    },
  );
}
