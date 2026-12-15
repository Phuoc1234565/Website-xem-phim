import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { validDate } from "@/features/catalog/validation";
import { actions, type Draft } from "@/features/editorial/types";
import {
  staff,
  rpc,
  failure,
  denied,
  headers,
  EditorialError,
} from "@/features/editorial/server";
import { verifyPack } from "@/features/editorial/files";

export async function GET() {
  try {
    return Response.json((await staff()).desk, { headers });
  } catch (error) {
    return failure(error);
  }
}

function sanitize(input: Record<string, unknown>) {
  const text = (key: string, max = 140) => {
    const v = input[key];
    if (typeof v !== "string" || v.trim().length > max)
      throw new EditorialError("Kiểm tra thông tin bản nháp.");
    return v.trim();
  };
  const date = (key: string) => {
    const value = text(key);
    if (value && !validDate(value))
      throw new EditorialError("Ngày giờ phải có múi giờ hợp lệ.");
    return value;
  };
  return {
    title: text("title"),
    name: text("name"),
    genre: text("genre", 80),
    quarter: text("quarter"),
    year: Number(input.year),
    description: text("description", 1800),
    language: text("language", 60),
    asset: text("asset", 72),
    cut: text("cut", 100),
    captions: text("captions"),
    checked: input.checked === true,
    rights: text("rights"),
    evidence: text("evidence", 2000),
    expires: date("expires"),
    scheduledAt: date("scheduledAt"),
  };
}
export async function POST(req: NextRequest) {
  try {
    if (
      req.headers.get("origin") !==
        req.nextUrl.protocol + "//" + req.headers.get("host") ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      throw denied();
    const { desk, client } = await staff();
    const raw = await req.text();
    if (raw.length > 24000) throw new EditorialError("Nội dung quá dài.", 413);
    const command = JSON.parse(raw);
    if (
      !command ||
      typeof command !== "object" ||
      (command.action === "save" &&
        (!command.body || typeof command.body !== "object"))
    )
      throw new EditorialError("Thiếu thông tin bản nháp.");
    const { action, item, version, reason, feedback, rev } = command;
    if (
      typeof action !== "string" ||
      !Object.hasOwn(actions, action) ||
      (desk.role === "editor") !== ["save", "submit"].includes(action)
    )
      throw denied();
    if (
      typeof item !== "string" ||
      !/^[a-z0-9-]{1,100}\/[1-9]\d{0,2}\/[1-9]\d{0,4}$/.test(item) ||
      !Number.isSafeInteger(version)
    )
      throw new EditorialError("Kiểm tra slug, mùa và số tập.");
    const row = desk.items.find((i) => i.id === item);
    if (!row && (action !== "save" || version !== 0)) throw denied();
    if (row && row.version !== version)
      throw new EditorialError("Phiên bản đã thay đổi. Hãy tải lại.", 409);
    const body = action === "save" ? sanitize(command.body) : undefined;
    if (["submit", "publish", "rollback"].includes(action)) {
      const snapshot: Draft | null | undefined =
        action === "rollback"
          ? row?.history.find((r) => r.rev === rev)?.body
          : row?.draft;
      if (!snapshot) throw new EditorialError("Không tìm thấy phiên bản.", 409);
      await verifyPack(
        desk.assets.find((a) => a.id === snapshot.asset),
        snapshot.captions,
      );
    }
    const result = await rpc(client, {
      action,
      item,
      version,
      reason,
      feedback,
      rev,
      body,
      gateway: process.env.EDITORIAL_GATEWAY,
    });
    if (["publish", "hide", "rollback"].includes(action))
      revalidatePath("/", "layout");
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof SyntaxError)
      return failure(new EditorialError("Dữ liệu không hợp lệ."));
    return failure(error);
  }
}
