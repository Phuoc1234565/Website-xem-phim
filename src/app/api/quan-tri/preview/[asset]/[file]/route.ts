import { staff, headers } from "@/features/editorial/server";
import { streamFile } from "@/features/editorial/files";
export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ asset: string; file: string }> },
) {
  try {
    const { desk } = await staff();
    const { asset, file } = await params;
    const pack = desk.assets.find((p) => p.id === asset && p.enabled);
    if (pack) return await streamFile(req, pack, file);
  } catch {
    /* Never reveal private file existence. */
  }
  return new Response(null, { status: 404, headers });
}
