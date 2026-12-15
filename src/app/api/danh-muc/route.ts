import { published } from "@/features/catalog/public";
import { failure, headers } from "@/features/editorial/server";
export async function GET() {
  try {
    return Response.json(await published(), { headers });
  } catch (error) {
    return failure(error);
  }
}
