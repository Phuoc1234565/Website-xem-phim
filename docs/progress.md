# Tiến độ Xem Phim AI Mỗi Ngày

## GĐ1

Bản GitHub trước GĐ2: 4247c49. Có trang chủ, khám phá, chi tiết, tủ khách và hai tập After Zero.

## GĐ2

Tài khoản và đồng bộ tủ phim, vị trí xem. Tách dữ liệu khách với dữ liệu của từng tài khoản. Origin cũ trên máy có thể là repo anime, không dùng để phát hành. Bản phát hành GĐ2 không cập nhật video, poster hay ảnh chụp đang làm trên máy.

Xem [kiến trúc, migration, thiết lập và lệnh kiểm thử](gd2-tai-khoan.md). Bộ kiểm thử dùng hai danh tính tổng hợp, Supabase SDK với Auth/REST mô phỏng trên loopback và migration thực thi bằng PGlite. Chưa xác minh email đến hộp thư hoặc kết nối Supabase thật; chưa áp migration cloud hay deploy.
### Nghiệm thu Windows 15/12/2026

- Lint, typecheck, build và git diff --check: đạt.
- Vitest: 30/30, gồm migration và chính sách chủ sở hữu trên PostgreSQL nhúng.
- Edge: 7/7 E2E (khách, bố cục 360/390/1280), 1/1 media (hai tập GĐ1) và 2/2 tài khoản (hai browser context, tua lùi, retry, bỏ lưu, đổi tài khoản và khôi phục mật khẩu).
- Suite tài khoản chạy bản production với dịch vụ Auth/REST cục bộ mô phỏng; chưa thử Supabase hoặc SMTP thật. Chuyển suite này sang bản build sau khi một lượt dev bị timeout.