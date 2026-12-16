import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import type { CommentPage } from "../../src/features/community/types";

const db = new PGlite();
const [alice, bob, editor, admin, gateway] = Array.from({ length: 5 }, () => randomUUID());
const first = "after-zero/1/1";
const second = "after-zero/1/2";
const other = "phim-b/1/2";
const guest = "";

beforeAll(async () => {
  await db.exec(`create schema auth; create role anon; create role authenticated;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${alice}'), ('${bob}'), ('${editor}'), ('${admin}');`);
  for (const name of [
    "migrations/20261213120502_account_library.sql",
    "migrations/20261215102207_editorial.sql",
    "migrations/20261216023442_community.sql",
    "editorial-seed.sql",
  ]) await db.exec(readFileSync("supabase/" + name, "utf8"));
  await db.exec(`
    insert into editorial.gateway(digest) values (sha256(convert_to('${gateway}','UTF8')));
    insert into editorial.staff_roles values ('${editor}', 'editor'), ('${admin}', 'admin');
    insert into editorial.series(slug) values ('phim-b');
    insert into editorial.episodes(slug,season,episode,state,draft) values
      ('phim-b',1,2,'idle',null), ('after-zero',2,2,'idle',null), ('phim-b',1,3,'draft','{}');
    insert into editorial.releases(item,rev,body,asset) values
      ('${other}',1,'{}','legacy-2'), ('after-zero/2/2',1,'{}','legacy-2'),
      ('${second}',2,'{}','legacy-2');
  `);
}, 45000);
afterAll(() => db.close());
beforeEach(async () => {
  await db.exec(`
    delete from editorial.comments;
    delete from editorial.comment_submissions;
    delete from public.watch_progress;
    update editorial.releases set expires = null;
    update editorial.assets set enabled = true;
    update editorial.episodes set live = 1 where state = 'idle';
  `);
});

function rpc<T = CommentPage>(user: string, command: object) {
  return db.transaction(async (tx) => {
    await tx.exec(user ? "set local role authenticated" : "set local role anon");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [user]);
    const result = await tx.query<{ value: T }>(
      "select public.community_action($1::jsonb) as value",
      [JSON.stringify({ gateway, ...command })],
    );
    return result.rows[0].value;
  });
}

const list = (user: string, slug = "after-zero", before?: string) =>
  rpc(user, { action: "list", slug, before });
const create = (user: string, item: string, body: string, spoiler = false) =>
  rpc<{ ok: boolean }>(user, { action: "create", item, body, spoiler });
async function progress(user: string, item: string, position = 120, complete = true) {
  const [slug, season, episode] = item.split("/");
  await db.query(`insert into public.watch_progress
    (user_id, title_slug, season_number, episode_number, position_seconds,
     duration_seconds, completed_at, updated_at, change_id)
    values ($1,$2,$3,$4,$5,120,case when $6 then now() end,now(),$7)
    on conflict (user_id,title_slug,season_number,episode_number) do update
      set position_seconds=excluded.position_seconds, completed_at=excluded.completed_at,
          updated_at=public.watch_progress.updated_at + interval '1 second'`,
    [user, slug, season, episode, position, complete, randomUUID()]);
}

it("RLS chặn truy cập bảng, RPC chỉ nhận lệnh từ máy chủ và đúng vai trò", async () => {
  for (const table of ["comments", "comment_reports", "comment_submissions"]) {
    const result = await db.query(`select relrowsecurity from pg_class
      where oid = 'editorial.${table}'::regclass`);
    expect(result.rows).toEqual([{ relrowsecurity: true }]);
    for (const role of ["anon", "authenticated"]) {
      await expect(db.transaction(async (tx) => {
        await tx.exec(`set local role ${role}; select * from editorial.${table}`);
      })).rejects.toThrow(/permission/);
    }
  }
  await expect(rpc(guest, { action: "list", slug: "after-zero", gateway: "" })).rejects.toThrow("denied");
  await expect(rpc(alice, { action: "queue", gateway: "wrong" })).rejects.toThrow("denied");
  await expect(create(guest, first, "khách")).rejects.toThrow("denied");
  for (const extra of [{ userId: admin }, { role: "admin" }, { watched: [second] }]) {
    await expect(rpc(bob, { action: "list", slug: "after-zero", ...extra })).rejects.toThrow("invalid");
  }
});

it("chỉ mở đúng phim, mùa, tập đã hoàn tất, không miễn trừ tác giả hay admin ở trang công khai", async () => {
  const secret = "Dữ kiện dành riêng cho tập hai";
  await expect(create(alice, second, secret, true)).rejects.toThrow("spoiler");
  for (const item of [second, other, "after-zero/2/2"]) {
    await progress(alice, item);
    await create(alice, item, secret + item, true);
  }
  await create(alice, first, "  Góc quay đẹp  ");
  await progress(bob, first);
  await progress(bob, second, 24);
  for (const viewer of [guest, bob, admin]) {
    const page = await list(viewer);
    expect(page.items).toHaveLength(1);
    expect(page.items[0]).toMatchObject({ body: "Góc quay đẹp", mine: false, spoiler: false });
    expect(page.canPost).toBe(viewer !== guest);
    expect(JSON.stringify(page)).not.toContain(secret);
    expect(JSON.stringify(page)).not.toContain(alice);
    expect(page.watched).toEqual(viewer === bob ? [first] : []);
  }
  await progress(bob, second, 120, false);
  expect((await list(bob)).items).toHaveLength(1);
  await progress(bob, second, 119.6);
  expect((await list(bob)).items.map((row) => row.item)).toEqual([first, second]);
  expect((await list(bob, "phim-b")).items).toEqual([]);
  await progress(alice, second, 0, false);
  expect(JSON.stringify(await list(alice))).not.toContain(secret + second);
});

it("kiểm nội dung, mốc đã phát và dữ liệu riêng ngay tại DB", async () => {
  for (const body of [
    " \t\n ", "x".repeat(801), "a@example.test", "Bearer demo", "eyJabc.demo.sample",
    "https://example.test/?access_token=demo", '{"refresh_token":"demo"}', "sb_secret_demo",
  ]) await expect(create(alice, first, body)).rejects.toThrow("invalid");
  for (const item of ["phim-b/1/3", "phim-b/1/1", "after-zero/1/3"])
    await expect(create(alice, item, "không được ghi")).rejects.toThrow("missing");
  await expect(list(guest, "phim-chua-co")).rejects.toThrow("missing");
  await expect(rpc(alice, { action: "create", item: first, body: "x", spoiler: "false" }))
    .rejects.toThrow("invalid");
  const body = "ọ".repeat(800);
  await expect(create(alice, first, body)).resolves.toEqual({ ok: true });
  const comment = (await list(alice)).items[0];
  expect(comment.body).toBe(body);
  expect(Object.keys(comment).sort()).toEqual(["body", "createdAt", "id", "item", "mine", "spoiler"]);
});

it("chỉ tác giả sửa nội dung hoặc xóa, không thể đổi tập hoặc bỏ nhãn spoiler", async () => {
  await create(alice, first, "bản gốc");
  const { id, mine } = (await list(alice)).items[0];
  expect(mine).toBe(true);
  const edit = { action: "edit", id, body: "bản sửa" };
  for (const user of [bob, admin]) {
    await expect(rpc(user, edit)).rejects.toThrow("denied");
    await expect(rpc(user, { action: "delete", id })).rejects.toThrow("denied");
  }
  for (const extra of [{ item: second }, { spoiler: false }, { body: " " }])
    await expect(rpc(alice, { ...edit, ...extra })).rejects.toThrow("invalid");
  await rpc(alice, edit);
  expect((await list(bob)).items[0].body).toBe(edit.body);
  await rpc(bob, { action: "report", id });
  await rpc(alice, { action: "delete", id });
  expect((await list(guest)).items).toEqual([]);
  expect((await rpc(admin, { action: "queue" })).items).toEqual([]);
});

it("báo cáo của người khác, hàng chờ riêng của quản trị và ẩn bài", async () => {
  await progress(alice, second);
  await create(alice, second, "mẫu có tiết lộ", true);
  const { id } = (await list(alice)).items[0];
  const report = { action: "report", id };
  await expect(rpc(alice, report)).rejects.toThrow("denied");
  await expect(rpc(bob, report)).rejects.toThrow("spoiler");
  await progress(bob, second);
  await rpc(bob, report);
  await expect(rpc(bob, report)).rejects.toThrow("duplicate");
  for (const user of [guest, alice, bob, editor]) {
    await expect(rpc(user, { action: "queue" })).rejects.toThrow("denied");
    await expect(rpc(user, { action: "hide", id })).rejects.toThrow("denied");
  }
  const queue = await rpc(admin, { action: "queue" });
  expect(queue.items).toMatchObject([{ id, reports: 1, body: "mẫu có tiết lộ" }]);
  expect(JSON.stringify(queue)).not.toContain(bob);
  await rpc(admin, { action: "hide", id });
  expect((await rpc(admin, { action: "queue" })).items).toEqual([]);
  expect((await list(alice)).items).toEqual([]);
  await expect(rpc(alice, { action: "edit", id, body: "khôi phục" })).rejects.toThrow("missing");
});

it("đổi bản, hết hạn, khóa tài sản hoặc ẩn loại bài khỏi danh sách và hàng chờ", async () => {
  await create(alice, second, "Gốc");
  const { id } = (await list(alice)).items[0];
  await rpc(bob, { action: "report", id });
  for (const [restrict, restore] of [
    ["update editorial.episodes set live=2", "update editorial.episodes set live=1"],
    ["update editorial.episodes set live=null", "update editorial.episodes set live=1"],
    ["update editorial.releases set expires=now()", "update editorial.releases set expires=null"],
    ["update editorial.assets set enabled=false", "update editorial.assets set enabled=true"],
  ]) {
    const where = restrict.includes("assets") ? " where id='legacy-2'"
      : restrict.includes("releases") ? " where item='" + second + "'" : " where id='" + second + "'";
    await db.exec(restrict + where);
    expect((await list(guest)).items).toEqual([]);
    expect((await rpc(admin, { action: "queue" })).items).toEqual([]);
    await expect(rpc(alice, { action: "edit", id, body: "mới" })).rejects.toThrow("missing");
    await db.exec(restore + where);
    expect((await list(guest)).items).toHaveLength(1);
  }
});

it("chống gửi trùng và giới hạn theo tác giả trong 60 giây kể cả khi vừa xóa", async () => {
  await create(alice, first, "Xin chao");
  const { id } = (await list(alice)).items[0];
  await rpc(alice, { action: "delete", id });
  await expect(create(alice, first, "  XIN    CHAO ")).rejects.toThrow("duplicate");
  for (let i = 0; i < 4; i++) await create(alice, first, "mẫu " + i);
  await expect(create(alice, second, "bài thứ sáu")).rejects.toThrow("rate");
  await create(bob, first, "Xin chao");
  await db.exec("update editorial.comment_submissions set submitted_at = now() - interval '61 seconds'");
  await create(alice, first, "Xin chao");
});

it("phân trang theo bigint ổn định khi có bài mới và lọc spoiler trước khi lấy 20 bài", async () => {
  await db.exec(`alter table editorial.comments alter column id restart with 9007199254740993;
    insert into editorial.comments(item, rev, author, body, spoiler)
    select '${first}', 1, '${alice}', 'bài ' || n, n % 2 = 0 from generate_series(1, 45) n;`);
  const page = await list(guest);
  expect(page.items).toHaveLength(20);
  expect(page.next).toBe(page.items.at(-1)?.id);
  await create(bob, first, "bài thêm sau");
  const tail = await list(guest, "after-zero", page.next!);
  expect(tail.items.map((row) => row.body)).toEqual(["bài 5", "bài 3", "bài 1"]);
  expect(tail.next).toBeNull();
  expect(new Set([...page.items, ...tail.items].map((row) => row.id)).size).toBe(23);
  for (const before of ["", "-1", "0", "9.1", "9223372036854775808"])
    await expect(list(guest, "after-zero", before)).rejects.toThrow("invalid");
});
