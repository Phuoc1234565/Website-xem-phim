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
## GĐ3 · Danh mục và trình phát

Bản phát hành nối tiếp GĐ2 trên GitHub (2148468). Thêm danh mục theo mùa/tập, lọc tổ hợp, lịch theo múi giờ Việt Nam, lớp phát đa nguồn và tùy chọn tự chuyển tập. Giữ hai video After Zero đã có trong repo; không công khai hai tập đang giữ riêng trên máy. Hai bộ chưa phát hành không có nút xem giả.

Ngày 15/12/2026, kiểm thử lại bản phát hành trên Windows: lint, typecheck, build và 36/36 Vitest đạt; Edge đạt 13/13 E2E, 2/2 media (phát/tua/reload và HTTP Range 206) và 2/2 tài khoản mô phỏng. Đã thử desktop, 390 và 360 px. HLS đã kiểm adapter và xử lý lỗi giả lập; chưa dùng luồng HLS/nhúng live hay iPhone thật. Không thay migration Supabase hiện có, không thử SMTP thật và không deploy web phim.

Xem [hướng dẫn GĐ3](gd3-catalog-player.md).