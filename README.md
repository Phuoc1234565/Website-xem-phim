# Xem Phim AI Mỗi Ngày

Website xem phim AI nguyên bản. Khách có thể phát, tua và xem tiếp mà không cần tài khoản. GĐ2 thêm đăng ký, đăng nhập, hồ sơ và đồng bộ tủ phim, tiến độ theo tài khoản.

## GĐ6 · Kiểm thử và phát hành

Xem [demo 4 phút, ma trận kiểm thử, CI và quy trình khôi phục](docs/gd6-release.md) cùng [biên bản nghiệm thu](docs/progress.md#gd6). Để chạy bản production cho khách sau khi cài phụ thuộc, dùng `npm.cmd run build` rồi `npm.cmd run start -- --hostname 127.0.0.1 --port 3106`. Mở [trang chủ trên máy](http://127.0.0.1:3106/).

## GĐ5 · Tìm phim và hỏi theo mốc đã xem

Chạy local bằng `npm.cmd run dev -- --hostname 127.0.0.1 --port 3105` sau khi cài phụ thuộc. Mở [Khám phá](http://127.0.0.1:3105/kham-pha), tìm “mạt thế, giọng Trung, có Vietsub”, chọn After Zero rồi vào **Hỏi về phim**. Xác nhận tập đã xem hết và thử “Ren có dị năng gì?”. Đổi mốc sẽ xóa câu trả lời cũ.

Tra cứu dùng ghi chú của hai tập công khai, có dẫn nguồn và không cần khóa API. Chưa bật nhà cung cấp AI. Xem [demo 3 phút, kiến trúc, cách rà ghi chú và lệnh kiểm thử](docs/gd5-ai.md) cùng [kết quả kiểm tra](docs/progress.md#gd5).

## GĐ4 · Quản trị nội dung

Đọc [hướng dẫn biên tập, thiết lập và khôi phục](docs/gd4-editorial.md). Sau khi cài phụ thuộc, dùng `npm.cmd run demo:editorial`, nhập một mật khẩu thử và mở [khu quản trị local](http://127.0.0.1:3257/quan-tri). Dùng hai hồ sơ trình duyệt với `editor@example.test` và `admin@example.test` để thử quy trình tạo nháp, xem thử, trả về, duyệt, quay lui và ẩn. Demo tạo tệp thử tổng hợp và PostgreSQL trong RAM. Không dùng tài khoản thật.

Chế độ quản trị được bật riêng qua biến server trong `.env.example`. Khi đã bật mà kho dữ liệu gặp lỗi, site ngừng cung cấp danh mục cho tới khi đọc lại được dữ liệu. [Biên bản kiểm tra](docs/progress.md) ghi rõ các phần mô phỏng và chưa kiểm.

## Chạy trên Windows

Yêu cầu Node.js 22.12 trở lên.

~~~powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
~~~

Mở http://127.0.0.1:3000/. Không đặt biến môi trường thì chạy chế độ khách. Để thử tài khoản, xem [hướng dẫn Supabase GĐ2](docs/gd2-tai-khoan.md), dùng project riêng, không trỏ vào database của dự án khác.

## GĐ3: danh mục và trình phát

Có bộ lọc kết hợp, lịch phát theo giờ Việt Nam, chọn mùa/tập và tự chuyển tập khi bật. Xem [hướng dẫn GĐ3](docs/gd3-catalog-player.md).

## Nội dung và công nghệ

Bản GitHub giữ nguyên hai tập After Zero đã có ở GĐ1 (Quan Thoại và Vietsub gắn trong video). Tập hoặc poster đang duyệt trên máy không thuộc thay đổi GĐ3. Xem [phạm vi nội dung](docs/media-rights.md).

- Next.js App Router, TypeScript, React, Tailwind CSS, Lucide.
- MP4 HTML5, tiếp tục xem bằng localStorage đối với khách.
- Supabase Auth SSR, PostgreSQL và RLS đối với tài khoản.
- Vitest, PGlite và Playwright. Xem [biên bản tiến độ](docs/progress.md).
