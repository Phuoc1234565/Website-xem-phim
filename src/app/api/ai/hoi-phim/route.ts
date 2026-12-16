import { readPublished } from "@/features/catalog/public";
import { headers } from "@/features/editorial/server";
import { answerFilm } from "@/features/ai/answer";
import { createLimiter, readQuestion } from "@/features/ai/input";
import { configuredSelector } from "@/features/ai/selector";

const budget = createLimiter(60, 60_000);
function error(status: number, message: string, retry?: number) {
  return Response.json({ error: message }, {
    status, headers: { ...headers, ...(retry && { "Retry-After": String(retry) }) },
  });
}

export async function POST(request: Request) {
  const start = performance.now();
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && origin !== new URL(request.url).protocol + "//" + host)
    return error(403, "Nguồn yêu cầu không hợp lệ.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return error(415, "Cần gửi dữ liệu JSON.");
  const retry = budget(Date.now());
  if (retry) return error(429, "Đã đạt giới hạn tra cứu. Vui lòng thử lại sau.", retry);
  const input = await readQuestion(request);
  if (typeof input === "number") return error(input, "Kiểm tra lại phim, mốc xem và câu hỏi.");
  try {
    const answer = await answerFilm(input, { read: readPublished, select: configuredSelector() });
    if (!answer) return error(404, "Phim hiện không khả dụng.");
    return Response.json(answer, {
      headers: { ...headers, "Server-Timing": "local;dur=" + (performance.now() - start).toFixed(1) },
    });
  } catch {
    return error(503, "Tạm thời chưa tra cứu được. Vui lòng thử lại.", 5);
  }
}
