import { expect, test } from "@playwright/test";

const api = "/api/ai/hoi-phim";
const question = { slug: "after-zero", through: { season: 1, episode: 1 }, question: "Ren có dị năng gì?" };

test("API từ chối trường thừa, nội dung không hợp lệ và phim chưa phát, không cache lỗi", async ({ request }) => {
  const cases = [
    { data: { ...question, role: "admin", evidence: ["private"] }, status: 400 },
    { data: { ...question, through: { ...question.through, completed: true } }, status: 400 },
    { data: { ...question, slug: "after-the-last-bell" }, status: 404 },
    { data: { ...question, question: "đ".repeat(2500) }, status: 413 },
    { data: question, headers: { Origin: "https://example.invalid" }, status: 403 },
    { data: "plain text", status: 415 },
  ];
  for (const { data, headers, status } of cases) {
    const res = await request.post(api, { data, headers });
    expect(res.status()).toBe(status);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(Object.keys(await res.json())).toEqual(["error"]);
  }
});

test("HTML và dữ liệu trang chi tiết không gửi kho ghi chú đến trình duyệt", async ({ request }) => {
  const html = await (await request.get("/anime/after-zero")).text();
  expect(html).toContain("Hỏi về phim");
  for (const marker of ["az-1-ability", "az-2-sound", "làm tiếng ồn lắng xuống", "FILM_AI_API_KEY", "742a2f24e840"])
    expect(html).not.toContain(marker);
});
