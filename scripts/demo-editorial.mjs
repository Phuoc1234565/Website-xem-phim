// Standalone local demo. Do not import test identities from the Next.js application.
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!process.stdin.isTTY) throw Error("Mở terminal để đặt mật khẩu thử.");
const quiet = new Writable({
  write(_, encoding, done) {
    done();
  },
});
const prompt = createInterface({
  input: process.stdin,
  output: quiet,
  terminal: true,
});
process.stdout.write(
  "Đặt mật khẩu thử dùng một lần (ít nhất 8 ký tự, không dùng mật khẩu thật) ",
);
const password = await prompt.question("");
prompt.close();
if (password.length < 8) throw Error("Mật khẩu thử quá ngắn.");
const gateway = randomBytes(32).toString("hex");
const dir = join(tmpdir(), "gd4-demo-" + randomBytes(10).toString("hex"));
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3258",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_contract_fixture",
  EDITORIAL_ENABLED: "true",
  COMMUNITY_ENABLED: "true",
  EDITORIAL_GATEWAY: gateway,
  EDITORIAL_MEDIA_DIR: dir,
};
Object.assign(process.env, {
  EDITORIAL_FIXTURE: "1",
  EDITORIAL_TEST_PASSWORD: password,
  EDITORIAL_MEDIA_DIR: dir,
  EDITORIAL_GATEWAY: gateway,
});
await import("../tests/account/fixture.mjs");
console.log(
  "\nDữ liệu thử trong RAM. Mở http://127.0.0.1:3257/quan-tri bằng hai hồ sơ trình duyệt.",
);
console.log(
  "Biên tập editor@example.test · Quản trị admin@example.test · Hội viên member@example.test và other@example.test",
);
const app = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3257",
  ],
  { env, stdio: "inherit", windowsHide: true },
);
app.on("exit", (code) => process.exit(code ?? 1));
process.on("SIGINT", () => app.kill());
