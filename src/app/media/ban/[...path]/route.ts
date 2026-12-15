import { serverClient } from "@/lib/supabase/server";
import { managed, rpc, headers } from "@/features/editorial/server";
import { streamFile } from "@/features/editorial/files";
import type { Asset } from "@/features/editorial/types";

export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const absent = () => new Response(null, { status: 404, headers });
  try {
    const { path } = await params;
    const client = managed() && (await serverClient());
    if (!client || path.length !== 5 || !/^[1-9]\d*$/.test(path[3]))
      return absent();
    const pack = await rpc<Asset | null>(client, {
      action: "file",
      item: path.slice(0, 3).join("/"),
      rev: Number(path[3]),
      gateway: process.env.EDITORIAL_GATEWAY,
    });
    return pack ? await streamFile(req, pack, path[4]) : absent();
  } catch {
    return absent();
  }
}
