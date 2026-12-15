# Prompt GĐ2 · Tài khoản và đồng bộ tủ phim

Bạn là kỹ sư phụ trách **chỉ GĐ2** của **Xem Phim AI Mỗi Ngày**. Đọc file `Xem-Phim-AI-Moi-Ngay-Super-Prompt.md`, README, `AGENTS.md` nếu có, `docs/progress.md`, `docs/media-rights.md`, mã catalog, player và localStorage trước khi sửa. Nếu tên tài liệu khác, tìm bản tương ứng. Đọc git status và remote; không dọn/reset/stash thay đổi của Phước. Repo đích là `Phuoc1234565/Website-xem-phim`, không phải repo anime cũ.

## A. Đầu ra bắt buộc

1. **Đăng ký, xác minh, đăng nhập, đăng xuất.** Form tiếng Việt, kiểm tra email/mật khẩu và nhập lại mật khẩu, hiện lỗi thật và có trạng thái đang xử lý. Email/password qua Supabase Auth; chỉ báo “đã gửi” sau khi nhận kết quả thành công từ dịch vụ, không cam kết email đã tới hộp thư. Tạo luồng xác minh/callback và quên–đổi mật khẩu nếu SMTP/môi trường test đã sẵn sàng; nếu thiếu, triển khai route + test hợp đồng và ghi rõ phần chưa kiểm thực. Khi đăng nhập thành công giữ đường dẫn nội bộ đang xem; chặn redirect ra ngoài và URL bắt đầu `//`. Route profile/tài khoản riêng; xem phim không bắt buộc đăng nhập.
2. **Giữ local-first.** Không có cấu hình Supabase hoặc đang mất mạng: phát/tua/xem tiếp và tủ khách vẫn hoạt động. Nút tài khoản giải thích rõ khi tính năng chưa cấu hình. Không thông báo đã đồng bộ nếu chưa xác nhận ghi thành công.
3. **Đồng bộ hai thiết bị.** Tủ phim và tiến độ đồng bộ có chủ sở hữu. Khi mới đăng nhập, không mặc định đẩy tủ khách dùng chung sang tài khoản: cho người dùng chọn nhập dữ liệu từ thiết bị, nêu số mục; thao tác nhập phải idempotent. Khi đăng xuất, hủy tác vụ đang chờ, reset cache/UI tài khoản, không trộn tài khoản A vào tủ khách hay B trong cùng trình duyệt.

## B. Kiến trúc triển khai

Giữ Next.js/TypeScript/React/Tailwind hiện có. Dùng `@supabase/supabase-js` và `@supabase/ssr` phù hợp phiên bản repo, không dùng Auth Helpers cũ. Đọc [Supabase SSR cho Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) và [changelog](https://supabase.com/changelog.md) trước khi chọn API. Dùng cấu hình công khai publishable key và project URL, không dùng `service_role` trong app. Tạo client server/browser tách riêng, dùng cơ chế refresh cookie cho phiên bản Next hiện tại, xác minh danh tính ở server cho thao tác bảo vệ và không cache chung trang cá nhân. Không lấy `user_id` gửi từ form làm chủ sở hữu. Không lưu mật khẩu, token, hoặc nội dung email xác minh trong log hoặc repository.

Hai bảng đề xuất:
- `saved_titles`: `user_id uuid` tham chiếu `auth.users`, `title_slug text`, `saved_at timestamptz`, khóa chính `(user_id,title_slug)`.
- `watch_progress`: `user_id`, `title_slug`, `season_number`, `episode_number`, `position_seconds`, `duration_seconds`, `completed_at` tùy chọn, `updated_at`; khóa chính `(user_id,title_slug,season_number,episode_number)`. Có CHECK cho chỉ số tập/mùa và giá trị hợp lệ. Kiểm tra tập tồn tại ở lớp ghi server theo catalog; nếu chọn ghi trực tiếp từ SDK dưới RLS, ghi rõ DB chỉ bảo đảm quyền chủ sở hữu và giá trị hữu hạn/hợp lệ, không bảo đảm phim có trong catalog cho đến GĐ3.

Migration bật RLS, thu quyền không cần thiết của `anon`, cấp quyền nhỏ nhất cho authenticated; mọi `SELECT/INSERT/UPDATE/DELETE` ràng buộc người sở hữu theo `auth.uid()`, update có cả `USING` và `WITH CHECK`. Không sửa nhờ rút tắt RLS hoặc dùng hàm đặc quyền để né lỗi. Chỉ test DB riêng, không đụng TroTDMU, điểm danh hay production. Nếu thiếu quyền/credentials, để migration và bài kiểm thử sẵn, ghi rõ chưa chạy DB thật; đừng giả kết quả.

## C. Quy tắc hợp nhất

- Đồng bộ khóa phim/mùa/tập ổn định theo API cũ. Khi xem tiếp, luôn lấy mốc hợp lệ mới hơn; không lấy số giây lớn nhất vì người dùng có thể cố ý tua lùi hoặc xem lại. Khi trùng phiên bản, quy định một cách quyết định rõ ràng trong test. Có chống ghi đè bởi request cũ, ví dụ điều kiện phiên bản server hoặc cùng cơ chế tương đương.
- Lưu có debounce và lúc pause/kết thúc; không gửi mỗi giây. Kết quả ghi trễ không làm sống lại mục vừa bỏ lưu. Xác định rõ hàng đợi lỗi và phạm vi tài khoản; nếu chưa hỗ trợ đồng bộ lại thao tác ngoại tuyến an toàn, báo “chưa đồng bộ” và không âm thầm đánh dấu thành công.
- Luồng bấm xem tiếp không giật từ 0 rồi mới nhảy nhiều lần. Sau khi tải dữ liệu đồng bộ, khôi phục đúng tập và chặn vị trí quá duration. Không tự coi 95% là đã xem trọn nếu chưa thống nhất ngưỡng; ghi rõ quy tắc.

## D. Không thuộc GĐ2

Không đổi nhận diện Xem Phim AI Mỗi Ngày, không lấy video từ web anime, không tự thêm nội dung đang duyệt, không xóa poster/tập local hoặc thêm tag “Sắp ra mắt”. Giữ playback After Zero và After the Last Bell, tiếng thoại đúng theo từng phim và không hiện Vietsub hai lớp. Không làm admin, AI chống spoil, CMS tập hay PWA. Không chạy Docker Desktop, áp migration cloud, dùng dịch vụ trả phí, commit/push/deploy nếu chưa được yêu cầu; có thể dùng PostgreSQL/Supabase test tách biệt đã được cấp.

## E. Nghiệm thu và bàn giao

- Chạy lệnh đúng theo `package.json`: lint, typecheck, unit, build và test media/E2E. Windows có thể dùng `npm.cmd`; cấu hình Edge nếu repo đã hỗ trợ. Không ghi đè bộ ảnh chụp repo chỉ để chạy test.
- Kiểm thử khách không env, signup sai/đúng, redirect nội bộ hợp lệ, xác minh/đăng nhập theo môi trường, đăng xuất và mở lại, lưu/bỏ lưu, tiếp tục tại mốc X trên trình duyệt thứ hai, cập nhật tua lùi, lỗi mạng, chuyển A → B cùng trình duyệt, nhập lặp không tạo bản ghi trùng.
- Kiểm chính sách trên DB test với **hai danh tính giả** và role khách: mỗi người chỉ đọc/ghi dữ liệu của mình. Thử kiểm thử tích hợp phòng thủ theo hợp đồng thông thường; không dùng dữ liệu hay hệ thống bên thứ ba.
- Chrome/Edge desktop và 360–390px; xác nhận video phát/tua/reload không đổi. Nếu thiếu DB, SMTP hoặc browser, đánh dấu đúng “chưa xác minh”.
- Nộp danh sách file, migration, hướng dẫn chạy lần đầu, biến môi trường mẫu, sơ đồ luồng đồng bộ ngắn, test đã chạy/chưa chạy và trạng thái Git. Dừng ở GĐ2.
