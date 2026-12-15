# Xem Phim AI Mỗi Ngày

Website xem phim AI nguyên bản. Khách có thể phát, tua và xem tiếp mà không cần tài khoản. GĐ2 thêm đăng ký, đăng nhập, hồ sơ và đồng bộ tủ phim, tiến độ theo tài khoản.

## Chạy trên Windows

Yêu cầu Node.js 22.12 trở lên.

~~~powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
~~~

Mở http://127.0.0.1:3000/. Không đặt biến môi trường thì chạy chế độ khách. Để thử tài khoản, xem [hướng dẫn Supabase GĐ2](docs/gd2-tai-khoan.md), dùng project riêng, không trỏ vào database của dự án khác.

## Nội dung và công nghệ

Bản GitHub giữ hai tập After Zero đã có ở GĐ1 (Quan Thoại và Vietsub gắn trong video). Tập hoặc poster đang duyệt trên máy không thuộc lần đẩy GĐ2. Xem [phạm vi nội dung](docs/media-rights.md).

- Next.js App Router, TypeScript, React, Tailwind CSS, Lucide.
- MP4 HTML5, tiếp tục xem bằng localStorage đối với khách.
- Supabase Auth SSR, PostgreSQL và RLS đối với tài khoản.
- Vitest, PGlite và Playwright. Xem [biên bản tiến độ](docs/progress.md).