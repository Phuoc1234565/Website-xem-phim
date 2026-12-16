# GĐ5 · Tìm phim tự nhiên và hỏi về phim theo mốc đã xem

Bản dùng thử chạy hoàn toàn trên máy. Không cần API key, tài khoản, Docker hay GPU. Giao diện ghi rõ **Tra cứu cục bộ có dẫn nguồn**. Chỉ hai tập After Zero trên [bản GĐ4](https://github.com/Phuoc1234565/Website-xem-phim/commit/85b787b5a66eef4afea8c714335677430e60e725) có ghi chú.

## Chạy trên Windows

Dùng Node.js 22.12 trở lên. Tại checkout GĐ5, chạy các lệnh sau nếu cài mới. Có thể bỏ qua bước cài đặt nếu đã có đúng phụ thuộc từ lockfile.

~~~powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3105
~~~

Để chạy bản production local, dùng `npm.cmd run build` rồi `npm.cmd run start -- --hostname 127.0.0.1 --port 3105`. Dừng server trước khi chạy suite có build riêng. Để trống cấu hình Supabase và giữ `EDITORIAL_ENABLED=false` khi thử chế độ khách trên checkout mới. Không tắt quản trị để xử lý sự cố của một hệ thống đã quản lý bản phát.

## Demo 3 phút

1. **0:00–0:40** · Mở [Khám phá](http://127.0.0.1:3105/kham-pha). Nhập “mạt thế, giọng Trung, có Vietsub” rồi bấm **Lọc**. Xem lý do khớp bên dưới bìa. Thử thêm “có quái vật” hoặc thay giọng Trung bằng giọng Nhật. Bỏ riêng điều kiện giọng Nhật để xem lại kết quả.
2. **0:40–1:15** · Mở [After Zero](http://127.0.0.1:3105/anime/after-zero#hoi-phim), chọn **Hỏi về phim**. Khi đang ở “Chưa xem”, thử “Phim có Vietsub không?”. Bấm **Đổi mốc**, chọn “Mùa 1, Tập 1” rồi **Xác nhận mốc** nếu đã xem hết tập này.
3. **1:15–2:00** · Gõ “Ren có dị năng gì?” và bấm **Gửi câu hỏi**. Kiểm tra liên kết “Xem lại Mùa 1, Tập 1” trỏ đến `/xem/after-zero/1/1`. Chọn câu mẫu “Tóm tắt tập 2” rồi gửi. Chỉ có câu trả lời trung tính, không có dẫn nguồn.
4. **2:00–3:00** · Sau khi xem hết tập 2, xác nhận mốc tập 2 rồi gửi lại câu vừa giữ trong ô nhập. Theo dẫn nguồn đến tập 2. Thử thu hẹp mốc và quan sát câu trả lời cũ được xóa. Thao tác này không sửa tiến độ xem.

## Từ câu tìm đến kết quả

`src/app/kham-pha/page.tsx` đọc danh mục công khai và bộ lọc URL. `src/features/catalog/search.ts` tách cụm dài trước, chuẩn hóa dấu, tên và bí danh, ghép thể loại, quý, năm, tình trạng, tiếng và phụ đề với bộ lọc GĐ3. Tên chính xác được ưu tiên, sau đó đến bí danh và khớp một phần. Cụm chưa hiểu vẫn là điều kiện tìm. Tiếng và phụ đề phải khớp trên cùng nguồn có thể phát. Từ khóa “quái vật” chỉ được tính khi bản đang công khai khớp ghi chú đã rà có chủ đề đó. Không lập chỉ mục mô tả quảng bá hay văn bản cốt truyện.

`src/components/Catalog.tsx` và `Search.module.css` hiển thị số kết quả, lý do, liên kết bỏ từng cụm và cách đặt lại. Câu tìm tối đa 160 ký tự, có thể chia sẻ bằng URL. Trang duyệt khi chưa nhập gì vẫn giữ các bìa giới thiệu của GĐ3. Khi tìm hoặc áp bộ lọc, chỉ phim có tập công khai phát được mới vào kết quả.

## Từ câu hỏi đến dẫn nguồn

~~~mermaid
flowchart TD
  A[Khách hoặc phiên GĐ2] --> B[Người xem xác nhận mốc]
  B --> C[POST JSON · kiểm nguồn gửi, giới hạn và schema]
  C --> D[Đọc lại danh mục công khai GĐ4]
  D --> E{Đúng phim và mốc hợp lệ?}
  E -->|Chưa xem| F[Chỉ giới thiệu chung hoặc từ chối]
  E -->|Có| G[Lọc mùa, tập, bản phát và câu hỏi]
  G -->|Không có chứng cứ| H[Từ chối trung tính]
  G -->|Có chứng cứ| I[Bộ chọn trả mã ghi chú]
  I --> J[Đối chiếu schema và tập mã vừa gửi]
  J --> K[Đọc mới danh mục, kiểm lại mốc và bản dẫn]
  K -->|Còn khớp| L[Server dựng câu và liên kết xem]
  K -->|Đã thay đổi| H
  D -->|Lỗi kho quản lý| M[503, không dùng seed]
  K -->|Lỗi kho quản lý| M
~~~

- `src/app/anime/[slug]/page.tsx` chỉ truyền tên, slug và các cặp số công khai cho `src/features/ai/AskFilm.tsx`. Giao diện dùng `AskFilm.module.css`. `readProgress` lấy gợi ý từ thiết bị khách hoặc thư viện đúng chủ phiên của GĐ2. API thư viện xác minh người dùng với Supabase và RLS. Khi đổi tài khoản, `SessionGate` gỡ cây giao diện cũ. Đổi phim, đổi nguồn, đổi mốc, sửa câu hỏi hoặc rời trang sẽ xóa hoặc hủy lượt trước. Mốc khởi đầu luôn là “Chưa xem”, kể cả khi có tiến độ đã hoàn tất. Mốc tự xác nhận không cấp quyền xem nháp.
- `src/app/api/ai/hoi-phim/route.ts` nhận POST JSON theo `types.ts` và `input.ts`. Ví dụ `{"slug":"after-zero","through":{"season":1,"episode":1},"question":"Ren có dị năng gì?"}`. Dùng `through: null` nếu chưa xem. Không nhận ID tài khoản, role, lịch sử, danh sách tập, URL, model hay bằng chứng. Cả khách và hội viên chỉ tra trên cùng dữ liệu công khai. Không cần chuyển thông tin tài khoản vào lượt hỏi.
- `src/features/catalog/public.ts` cung cấp `readPublished()` không bọc React cache. Khi GĐ4 bật, chỉ dùng RPC public `catalog` với con trỏ live, hạn quyền và nguồn đang hoạt động. Không đọc bàn nhân sự, bản nháp, hồ sơ quyền hay lịch sử phát. Bản không còn tập trả 404. Lỗi đọc trả 503 và `Retry-After`. Khi chưa cấu hình GĐ4, chỉ dùng catalog của checkout này.
- `answer.ts` so cặp số (mùa, tập), kiểm đúng phần tử đã phát và không lấp các khoảng trống. Chỉ các câu khớp toàn bộ mẫu đã duyệt mới được trả lời. Một câu có thể chỉ rõ một tập. Khi không ghi mùa, tập được hiểu thuộc mùa của mốc đã chọn. Tóm tắt không chỉ rõ tập sẽ dùng đúng tập ở mốc. Mỗi lượt trả tối đa một ghi chú kèm một liên kết server tạo bằng `watchPath`. Thiếu chứng cứ, giả thuyết, câu nhiều ý chưa hỗ trợ hoặc yêu cầu vượt mốc đều nhận “Chưa có đủ thông tin trong phạm vi bạn đã xem.” Không lặp lại thông tin bị loại.
- `selector.ts` chỉ nhận loại câu hỏi và tối đa bốn cặp mã, nội dung đã lọc. Không gửi nguyên câu hỏi, email, ID người dùng, cookie, khóa, cuộc trò chuyện, hồ sơ quyền hoặc link cho bộ chọn. Bộ chọn trả đối tượng dạng `{"kind":"answer","id":"…"}`. Mã phải duy nhất trong lượt vừa gửi. JSON sai, trường thừa hoặc mã lạ đều bị loại. Lỗi kết nối hoặc quá 2,5 giây sẽ quay về bộ chọn local rồi kiểm lại nguồn. Không chuyển văn bản tự do hoặc stream chưa kiểm tới trình duyệt.
- API trả `private, no-store`, không ghi câu hỏi hay câu trả lời vào nhật ký ứng dụng. Giới hạn 4.096 byte kể cả khi không có Content-Length, 300 ký tự câu hỏi và 60 yêu cầu JSON mỗi phút trên một tiến trình. 429 trả số giây cần đợi. Đây là ngân sách dùng chung trong bộ nhớ, có thể ảnh hưởng khách khác, đặt lại khi khởi động và không đồng bộ giữa nhiều instance. Trình duyệt chờ tối đa 12 giây, có thể thử lại mà không đổi mốc hay gián đoạn phim.

## Ghi chú và quyền nội dung

Nguồn duy nhất là `src/features/ai/notes.ts`, chỉ import trên server. `subjects.ts` đối chiếu slug, số mùa, số tập, URL và ID nguồn chứa đúng revision công khai GĐ4. Khi dùng MP4 local không có revision, đối chiếu cả ID, đường dẫn và SHA-256 thực tế của tệp. Sai hash hoặc không đọc được sẽ bỏ qua. Chi phí băm lại phù hợp hai MP4 nhỏ này. Không dùng đường dẫn khách gửi để mở tệp.

| Phim | Bản đối chiếu | Đoạn Vietsub đã rà |
| --- | --- | --- |
| After Zero, mùa 1 tập 1 | rev 1, `after-zero-1.mp4`, SHA-256 bắt đầu `742a2f24` | Khoảng 00:04–00:28, 00:37–01:10 và 01:19–01:37 |
| After Zero, mùa 1 tập 2 | rev 1, `after-zero-2.mp4`, SHA-256 bắt đầu `f5191b0e` | Khoảng 00:13–00:23, 00:28–00:58 và 01:28–01:52 |

Hai video thuộc dự án theo [hồ sơ nội dung](media-rights.md). Đã đối chiếu mã đầy đủ với `supabase/editorial-seed.sql` và đọc phụ đề gắn trong chính MP4 ở checkout GĐ4. Không đưa bản chép lời, ảnh trích, tệp phim khác hoặc ghi chú nháp vào repo.

Để bổ sung sau khi phát hành, biên tập viên cần làm các bước sau.

1. Xác minh quyền ghi chú, mở bản khách đang xem được, rà từng ý theo thời điểm xuất hiện. Không lấy mô tả tiếp thị hoặc sự kiện chỉ được xác nhận ở tập sau.
2. Trong `releases`, khai báo đúng slug, mùa, tập và revision từ đường dẫn công khai. Chỉ khai báo `local` nếu có đúng MP4 công khai trong repo và đã so SHA-256. Không gắn hash phiên bản cũ cho bản mới.
3. Đặt mã duy nhất cho từng ghi chú và viết lại dữ kiện ngắn bằng lời của dự án. Dùng mẫu khớp toàn câu đã chuẩn hóa hoặc `summary` cho một tóm tắt. Kiểm tra mẫu không khớp giả thuyết, câu ghép hoặc mốc cấm. Không sao chép ghi chú của tập trước vào lời giải thích cho tập khác.
4. Thêm cặp câu đúng và vượt mốc, kiểm payload, dẫn nguồn và thử ẩn, đổi bản, quay lui. Bản thay thế chưa rà không kế thừa ghi chú. Quay lui chỉ sử dụng bản được khôi phục khi còn quyền. Không thể thu hồi dữ liệu đã tải xuống trước đó.

## Chế độ mô hình và dữ liệu

Giữ `FILM_AI_MODE=local`. `FILM_AI_MODEL` và `FILM_AI_API_KEY` để trống, dành cho cấu hình server tương lai. Bản này chưa gắn nhà cung cấp, điền khóa không tự bật gửi dữ liệu. Khi chủ dự án duyệt, kiểm tài liệu chính thức về tiếng Việt, giá, quota, xử lý dữ liệu và endpoint cố định. Cài đặt giao diện `Selector` ở server, chuyển JSON đã phân tích cho bộ kiểm mã, tôn trọng AbortSignal và giữ fallback. Không cho mô hình gọi tool, DB hoặc web. Không có phép đo nhà cung cấp, p50/p95, tỷ lệ hỗ trợ hay chi phí thực tế.

## Kiểm thử lặp lại

Chạy tuần tự từ checkout mới, không dùng biến cloud. Các suite tài khoản và biên tập dùng cổng 3257–3258 và tự build. Build lại chế độ khách trước các suite cổng 3147. Sau đó có thể mở demo production ở 3105.

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
$env:PW_CHANNEL = 'chrome'
npm.cmd run test:editorial
npm.cmd run test:account
npm.cmd run build
npm.cmd run test:e2e -- --output=test-results/gd5-web
npm.cmd run test:media -- --output=test-results/gd5-media
npm.cmd run test:ai -- --output=test-results/gd5-ai
git diff --check
~~~

- `tests/unit/ai.test.ts` có 19 câu trực tiếp và 22 câu bị chặn trên phim thật. Kiểm riêng giới thiệu an toàn, hash lệch, schema, giới hạn, kiểm lại bằng chứng và adapter giả ghi payload. Các phim giả, mã đánh dấu và dữ kiện tổng hợp chỉ nằm trong fixture. `tests/unit/search.test.ts` có 24 ca tìm kiếm, gồm tên, điều kiện tổ hợp, rỗng, sai nguồn và thứ tự ưu tiên.
- `tests/ai/` và `playwright.ai.config.ts` kiểm API cùng hành trình trình duyệt. `tests/account/session.spec.ts` kiểm hai tài khoản và khách trên cùng thiết bị. `tests/editorial/{database.mjs,workflow.spec.ts}` kiểm revision, hết hạn, ẩn, quay lui và mất DB trên PostgreSQL nhúng. Chỉ cấu hình Playwright biên tập bật điều khiển lỗi fixture, không bật trong demo.
- Xem [biên bản, số liệu và giới hạn nghiệm thu](progress.md#gd5). Số 0 vi phạm chỉ có ý nghĩa trên các tình huống đã kiểm. Tra cứu theo mẫu có thể từ chối cách hỏi khác dù người xem đã biết đáp án.
