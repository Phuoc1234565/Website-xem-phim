# Prompt GĐ3 | Danh mục, lịch phát và trình phát
## Xem Phim AI Mỗi Ngày

Bạn là kỹ sư tiếp tục **chỉ GĐ3** cho repo **Phuoc1234565/Website-xem-phim**. Hãy làm trọn một lượt đến khi có bản chạy được và có bằng chứng kiểm thử. Không chỉ viết kế hoạch.

## 0. Đọc trước khi sửa
1. Đọc `Xem-Phim-AI-Moi-Ngay-Super-Prompt.md`, `Xem-Phim-AI-Moi-Ngay-Prompt-GD2.md`, `AGENTS.md` nếu có, `README.md`, `docs/progress.md`, `docs/media-rights.md`, tài liệu tài khoản và mã thật ở catalog, player, tủ phim. Tìm tên tương ứng nếu khác.
2. Chạy `git status --short --branch`, `git log -5 --oneline`, `git remote -v`. Checkout Windows từng nằm ở `D:\Xem Anime Moi Ngay`; origin có thể trỏ repo anime cũ: **không push hoặc đổi origin theo suy đoán**. Giữ nguyên thay đổi, poster, video và tài liệu chưa thuộc phạm vi. Không reset/clean/stash tự động.
3. Nếu GitHub chưa có GĐ2, tìm bản đang làm trên Windows. Không code lại từ GĐ1 hoặc làm mất auth/RLS. Ghi rõ đâu là kết quả chạy thật, đâu là mô phỏng; không quảng cáo SMTP hay Supabase live đã chạy nếu chưa kiểm.

## 1. Kết quả người dùng cần
- Trang **Khám phá** tìm tiếng Việt có/không dấu; lọc đồng thời thể loại, mùa/quý, năm và tình trạng phát hành; có đặt lại, kết quả rỗng và chia sẻ được URL. Giữ link query cũ; làm rõ nhãn trạng thái, không nhét lại badge “Sắp ra mắt” vào poster.
- Trang **Lịch phát** hiển thị nhóm theo ngày giờ Việt Nam (`Asia/Ho_Chi_Minh`). Phân biệt đã phát và lịch đã xác nhận. Không tự đặt giờ; khi không có lịch xác nhận thì hiện trạng thái trống, không lấy lịch anime bên ngoài.
- Trang **Chi tiết** cho chọn mùa và tập, thấy ngôn ngữ thoại/phụ đề, tập nào có thể phát. Không có nguồn hợp lệ thì không hiện nút **Xem ngay** giả; phim chưa có tập vẫn xem được mô tả.
- Trang **Xem** mở đúng tập, phát/dừng/tua, chuyển tập trước/sau; không tự nhảy đến tập thiếu nguồn hoặc chưa công khai. Giữ vị trí sau reload và tự chuyển tập chỉ khi người dùng bật. Thiết bị nhỏ vẫn dùng được danh sách tập và bộ điều khiển bàn phím/cảm ứng.
- Tủ khách localStorage và tủ tài khoản GĐ2 vẫn hoạt động; không trộn dữ liệu, giữ mốc tua lùi mới hơn, không phát từ 0 rồi nhảy khi mốc đã có thể đọc. Không đổi chủ sở hữu hay làm nới chính sách RLS.

## 2. Kiến trúc và công cụ
Giữ **Next.js App Router + TypeScript + React + Tailwind/CSS + Lucide**; dùng **Vitest** và **Playwright**. GĐ3 xây **mô hình catalog trong mã nguồn và adapter**, chưa cần CMS hay đẩy catalog lên cloud. Chỉ dùng Supabase hiện tại cho tài khoản và dữ liệu cá nhân. Không thêm backend riêng. Dùng API của các phiên bản trong lockfile.

- **Title**: `slug` ổn định, tiêu đề, bí danh, mô tả, poster, thể loại, năm/quý, tình trạng; chứa mùa.
- **Season**: số mùa ổn định và tên tùy chọn. **Episode**: số tập, tiêu đề tiếng Việt, thời lượng nếu biết, ngôn ngữ, trạng thái và `scheduledAt` tùy chọn (ISO 8601 có múi giờ). Tập nháp không xuất hiện trong danh sách hay route công khai; một bản ghi lịch không mặc nhiên cho phép phát.
- **Source**: hợp kiểu có trường phân biệt `mp4`, `hls`, `embed`, `external`, với `id` ổn định, URL, nhãn, quyền sử dụng và lựa chọn dự phòng. Phụ đề tách rõ `burned-in`, `webvtt` hoặc `none`; với WebVTT lưu ngôn ngữ, nhãn và URL theo nguồn/bản thu. Từ chối nguồn thiếu dữ liệu hoặc URL ngoài giao thức/host cho phép. Không xây proxy tải URL tùy ý.
- Tách hàm tra cứu title/mùa/tập, lọc và lịch khỏi JSX. Các khóa `slug + season + episode` của GĐ1–2 giữ nguyên. Thêm validator kiểm slug/ID trùng, tập phát không có nguồn, URL, ngày sai và metadata phụ đề không nhất quán. Không bắt buộc thay thư mục nếu cấu trúc hiện tại phù hợp.
- Thư mục gợi ý: `src/features/catalog/{types,repository,filters,schedule}.ts`; `src/features/player/{source-adapter,capabilities}.ts`; các route dùng lại `/kham-pha`, `/anime/[slug]`, `/xem/[slug]/[season]/[episode]`, thêm `/lich-phat`; test ở `tests/{unit,e2e,media}`; runbook ở `docs/gd3-catalog-player.md`.

## 3. Quy tắc phát và nguồn
1. HTML5 video cho MP4. Kiểm HTTP Range, seek và sẵn sàng metadata; không giả thời lượng. Giữ 4 tập nếu checkout xác nhận: After Zero 1–3 (Quan Thoại) và After the Last Bell 1 (tiếng Nhật). Nếu GitHub có ít hơn, đối chiếu quyền và bản local; không tự thay file, không phát hành tập đang duyệt như Thiên Khuyết/Cửu Thiên Môn. Giữ phụ đề Việt hiện có; tuyệt đối không tạo Vietsub chồng lên bản đã chèn chữ.
2. Với HLS, ưu tiên hỗ trợ native khi có, chỉ tải động `hls.js` trên trang xem khi cần và kiểm tra khả năng trình duyệt, CORS và lỗi manifest/segment. Dọn adapter khi đổi nguồn/tập; không để event của nguồn cũ ghi đè mốc mới. [Tài liệu hls.js chính thức](https://github.com/video-dev/hls.js/blob/master/README.md). Nếu chưa có nguồn HLS hợp lệ trong danh mục, dùng fixture tự tạo từ nội dung được phép hoặc bài test adapter; không gắn URL thử vào phim công khai.
3. Chỉ dùng embed từ nhà phát hành cho phép, có danh sách host cố định; link ngoài ghi rõ “Xem ở nguồn chính thức”. Không báo đã phát/đồng bộ nếu embed không cung cấp sự kiện đáng tin. Không lấy phim lậu, không vượt quyền nhúng, DRM hoặc hạn chế vùng.
4. Nếu nguồn hỏng: báo lỗi dễ hiểu, có **Thử lại**, cho đổi nguồn khi thật sự có nguồn dự phòng; nhớ mốc hợp lệ, không nhảy sang tập khác. Nếu người dùng tua tới gần cuối nhưng chưa có sự kiện hoàn tất, không tự đánh dấu đã xem hết.
5. Không làm admin/editor (GĐ4), AI chống spoil (GĐ5), PWA (GĐ7); không dùng Docker trên máy Phước, tạo dịch vụ trả phí, cập nhật database live hoặc deploy. Chỉ commit/push theo chỉ đạo của Phước sau nghiệm thu.

## 4. Luồng
`Khám phá hoặc Lịch phát → Chi tiết → Chọn mùa/tập → Chọn nguồn hợp lệ → Phát + Vietsub → Lưu mốc → Xem tiếp / Tập sau`

Người dùng mở URL cũ → tra cứu bằng khóa cũ → lấy tập công khai → chọn adapter theo nguồn → khôi phục mốc đúng tài khoản/khách trước khi phát. Nếu nguồn không phát được, giữ trang và mốc để thử lại.

## 5. Nghiệm thu và bàn giao
- Theo scripts thật trong `package.json`: lint, typecheck, unit, build, E2E, media và test tài khoản GĐ2 nếu có. Windows dùng `npm.cmd`, chọn Edge/Chrome có sẵn. Không ghi đè ảnh tài liệu khi chạy test.
- Unit: lọc tổ hợp/có dấu, dữ liệu sai/trùng, nửa đêm giờ VN và lịch không có thời điểm, chọn adapter, tập nháp và nguồn bị lỗi. Kiểm DOM chỉ có một lớp phụ đề.
- Playwright: desktop và 360/390px; lọc/reload/điều hướng; chọn mùa/tập; phát MP4, tua, pause và reload; mốc độc lập theo từng tập; lỗi nguồn/thử lại; nguồn ngoài không giả mốc; khách và tài khoản tách biệt. Test disabled/autonext thật; xác nhận tập chưa có nguồn không có nút xem. Với iOS Safari thật hoặc HLS/SMTP live chưa có thiết bị/hạ tầng, ghi rõ chưa thử; kiểm WebKit giả lập không được gọi là đã chạy trên iPhone.
- Cập nhật README, tiến độ, quyền media, mục hướng dẫn kiểm thử; trả bảng **đạt / chưa đạt / chưa kiểm** cùng lệnh chạy, file thay đổi, URL local nếu thực sự chạy và SHA nếu có. Nếu được yêu cầu commit, dùng `GĐ3: Mở rộng danh mục, lịch phát và trình phát đa nguồn` hoặc mô tả sát phần thực tế. Dừng ở GĐ3.
