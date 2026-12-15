# Xem Phim AI Mỗi Ngày · Super Prompt

> Dùng làm tài liệu gốc cho Codex trong VS Code, cùng với prompt của giai đoạn cần làm. Đọc cả hai trước khi sửa. Không tự chạy tất cả giai đoạn.

## 1. Sản phẩm và phạm vi

Xây website xem **phim AI nguyên bản**, tên hiển thị **Xem Phim AI Mỗi Ngày**, giao diện tiếng Việt, ưu tiên điện thoại. Người xem khám phá theo thể loại, xem tập có thoại và Vietsub, lưu tủ phim, tiếp tục đúng chỗ; người quản trị về sau quản lý tập và nguồn; AI về sau hỗ trợ khám phá mà không tiết lộ phần chưa xem. Website không phải trình phát anime thương mại hay công cụ sinh phim trực tiếp.

Repo đích: https://github.com/Phuoc1234565/Website-xem-phim.git. Mở checkout thực tế đang dùng, có thể là `D:\Xem Anime Moi Ngay`. Tên thư mục hoặc `origin` cũ có thể khác; đừng đổi hay push nhầm. Kiểm tra `git status`, nhánh, remote và khác biệt local trước khi làm. Không ghi đè thay đổi đang dở, không tự reset/clean/stash/checkout cưỡng bức. Tách phần chưa kiểm tra khỏi phần đã xác nhận.

Coi catalog và file video trong checkout hiện tại là nguồn sự thật. Ba loạt đang có: **After Zero** (Quan Thoại), **After the Last Bell** (tiếng Nhật), **Heaven’s Ninth Gate / Cửu Thiên Môn** (Quan Thoại khi có tập). Không đếm tập chưa được tích hợp, không tự thêm badge “Sắp ra mắt”. Chỉ phát nội dung do chủ dự án sở hữu hoặc được cấp quyền; không tải lại nguồn bên thứ ba, không nhúng tập thương mại hoặc khai thác link phát. Phụ đề đã cháy vào video không bật đồng thời track mặc định.

## 2. Kiến trúc

- **Web:** giữ Next.js App Router, TypeScript, React, Tailwind/CSS, Lucide. Dùng Server Components cho catalog, metadata và những trang đọc; Client Components cho player, nút lưu và tương tác. Giữ layout điện ảnh nền tối, ảnh bìa gọn, menu lọc không che lỗi; mobile 360–390px.
- **Auth và dữ liệu cá nhân:** Supabase Auth + PostgreSQL + RLS trong project riêng, không dùng chung TroTDMU hay điểm danh. Tách Supabase client browser và server theo hướng dẫn SSR. Thiếu cấu hình vẫn chạy như GĐ1, xem phim và lưu trên thiết bị. Không tạo NestJS/Express riêng chỉ để gọi Supabase.
- **Catalog:** GĐ1/GĐ2 tiếp tục dùng dữ liệu trong mã. GĐ3 mới thêm mô hình phim–mùa–tập–nguồn phát. Tất cả nguồn có trạng thái phát hành, ngôn ngữ và loại phụ đề rõ ràng. Giữ URL ổn định và link cũ hoạt động.
- **Phát video:** HTML5 video, HTTP Range; MP4 hiện tại. WebVTT cho phụ đề tách rời, chỉ trên tập cần. HLS là nâng cấp ở GĐ3 nếu có nguồn phù hợp (ưu tiên native khi hỗ trợ, adapter hls.js khi cần). Môi trường deploy tách video khỏi gói Next.js nếu file lớn; cân nhắc kho có hỗ trợ seek/Range và băng thông, không tự mở dịch vụ tính phí.
- **AI:** GĐ5 mới chọn nhà cung cấp dựa trên chi phí/độ trễ/chất lượng tiếng Việt thực đo. Server quyết định giới hạn tập được phép, chỉ lấy ghi chú trong phạm vi đó rồi mới gọi mô hình. Không đưa toàn bộ lịch sử, email hay khóa vào prompt. Không coi câu nhắc “đừng spoil” là biện pháp bảo vệ duy nhất. GĐ5B là thử nghiệm mô hình mở/fine-tune tùy chọn khi có dữ liệu phim của mình và GPU phù hợp; không bắt buộc.
- **Vận hành:** GitHub, unit/integration/Playwright. Vercel hoặc nền tảng phù hợp cho Next.js sau khi duyệt; Supabase cho auth/data; host video tách theo nhu cầu. Không dùng lại tài nguyên của dự án khác. Chưa yêu cầu microservice, Redis, Kubernetes, app native hay AI trả phí.

Cấu trúc gợi ý, điều chỉnh theo checkout:
```
src/app/                     # routes web và route handlers/server actions
src/components/              # thành phần giao diện dùng chung
src/features/catalog/        # dữ liệu/adapter, filters, kiểu phim/mùa/tập
src/features/player/         # native player, tiến độ, phụ đề
src/features/library/        # lưu cục bộ, đồng bộ và xung đột
src/features/auth/           # form, kiểm tra dữ liệu, phiên
src/lib/supabase/            # clients và cấu hình, thêm từ GĐ2
public/art/                  # poster nguyên bản
public/media/                # video local hiện có; giữ nguyên khi làm GĐ2
supabase/migrations/         # thay đổi schema có version, thêm từ GĐ2
tests/{unit,e2e,media}/      # kiểm thử hiện có và hồi quy
docs/                        # kiến trúc, tiến độ, runbook, quyền sử dụng
```

## 3. Luồng hoạt động

1. **Khách:** Trang chủ → lọc/khám phá → chi tiết phim → chọn tập → phát, tua, tải lại và xem tiếp. Có thể lưu tủ phim trên thiết bị. Thiếu nguồn: thông báo rõ, không dựng nút xem giả.
2. **Tài khoản:** Tạo tài khoản hoặc đăng nhập → xác minh email theo cấu hình → quay về đường dẫn hợp lệ → đồng bộ tủ phim và tiến độ giữa thiết bị. Giữ thông tin mỗi người tách riêng. Lỗi mạng không chặn xem phim.
3. **Biên tập:** Tạo nháp → khai báo quyền và kiểm tra phát → duyệt → phát hành hoặc ẩn. Khách chỉ thấy tập được công khai.
4. **AI:** Câu hỏi → backend xác định mốc đã xem (khách chọn mốc rõ ràng) → lọc dữ liệu từng tập → trả lời có thể dẫn mốc tập hoặc từ chối tiết lộ. Khi thiếu bằng chứng, không bịa.

## 4. Các giai đoạn và tiêu chí chốt

| GĐ | Phạm vi | Chốt khi |
|---|---|---|
| 1 | Trang chủ/khám phá/chi tiết/trình phát; video nguyên bản, tủ và tiến độ local | Có tập phát thực, tua và khôi phục sau reload; layout desktop/mobile |
| 2 | Auth, RLS, tủ phim và tiến độ đồng bộ | Hai thiết bị cùng tài khoản thấy cùng dữ liệu, hai tài khoản không thấy của nhau, khách vẫn dùng được |
| 3 | Catalog phim/mùa/tập, bộ lọc/lịch phát, adapter video, phụ đề | Nguồn hợp lệ phát đúng, không tạo tập giả; xử lý lỗi và tương thích mobile |
| 4 | Admin/Editor, asset và quyền phát hành | Tập nháp không rò ra ngoài, có audit tối thiểu và rollback |
| 5 | Tìm phim tự nhiên và hỏi đáp không spoil | Test vượt mốc, thiếu nguồn và prompt gây nhiễu; không đưa ghi chú tập cấm vào model |
| 5B (tùy chọn) | Đánh giá mô hình mở / fine-tune | Có baseline, dataset cho phép, benchmark và báo cáo chi phí; không thay mô hình nếu chưa tốt hơn |
| 6 | QA, khả năng truy cập, demo, quy trình triển khai | CI xanh hoặc báo rõ phần chưa xác minh; smoke test URL thật sau khi được phép deploy |
| 7 (tùy chọn) | Bình luận có gắn mốc spoiler, PWA | Chỉ mở sau khi xác nhận nhu cầu, chi phí và quyền riêng tư |

## 5. Cách làm và bàn giao mỗi giai đoạn

1. Đọc `AGENTS.md` nếu có, README, tài liệu tiến độ/quyền media, super prompt và prompt giai đoạn. Bản Anime cũ chỉ dùng tham khảo; nơi mâu thuẫn ưu tiên phim AI và chỉ đạo mới.
2. Chốt baseline (nhánh, SHA, trạng thái file, test hiện có), thực hiện phần được giao, cập nhật tài liệu và `.env.example` (không giá trị thật).
3. Chạy lint, typecheck, unit, build, E2E/hồi quy media phù hợp; thử trực tiếp laptop và khung điện thoại. Ghi kết quả rõ ràng, phân biệt đã test/thất bại/chưa thử.
4. Chỉ commit hoặc push khi Phước yêu cầu. Nếu được yêu cầu commit, dùng “GĐ<n>: …” mô tả thay đổi thực tế, chỉ stage phần thuộc giai đoạn. Không deploy, tạo dịch vụ, bật thanh toán hoặc thay DB live nếu chưa được cho phép. Mặc định không tiếp sang giai đoạn sau.
