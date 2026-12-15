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

## GĐ4 · Quản trị và duyệt phát hành

Ngày 15/12/2026. Checkout riêng `D:\Website-xem-phim-GD4`, nhánh `gd4-editorial` từ [807df91](https://github.com/Phuoc1234565/Website-xem-phim/commit/807df91aaf8918d6618b0e2eb483af334b69f7e8). Origin trỏ đúng Website-xem-phim. Không sửa working tree của repo anime, không chép media chưa duyệt. Phạm vi phát hành: mã và tài liệu GĐ4; không deploy hoặc áp migration cloud.

| Hạng mục | Kết quả trên Windows |
| --- | --- |
| Lint, typecheck, build, git diff --check | Đạt |
| Vitest | Đạt 40/40 với SQL thật trên PGlite. Kiểm chống tự cấp quyền, xung đột phiên bản, hủy toàn bộ giao dịch khi ghi audit lỗi, seed lặp, quyền hết hạn và hàng đợi mốc của tập vừa ẩn |
| Chrome khách | Đạt 14/14 với desktop, 390 và 360 px, có kiểm thiếu cấu hình quản trị |
| Chrome media | Đạt 2/2 trên hai MP4 After Zero của repo gốc, tua, reload và HTTP Range |
| Chrome tài khoản | Đạt 2/2 với Auth và PostgREST mô phỏng trên loopback |
| Chrome biên tập | Đạt 2/2 với hai editor, quản trị, hội viên và khách. API qua Supabase SDK với lớp vận chuyển mô phỏng, SQL chạy trên PGlite |
| Chưa kiểm | Supabase Auth, PostgreSQL nhiều kết nối, Storage và SMTP live, Safari/iPhone thật, HLS live |
| Chưa đạt | Không còn bài lỗi trong bộ đã chạy |

**Bằng chứng.** Dùng video testsrc2 tạo từ đầu để kiểm quyền nháp và Range, không dùng hai MP4 lịch sử làm bằng chứng riêng tư. Đã kiểm từ chối khi thiếu quyền, trả về kèm lý do, gửi lại, phát hành, sửa không đổi bản đang phát, xem và lưu mốc ở khách lẫn hội viên, quay lui, ẩn và chặn URL cũ. Hai lệnh duyệt sát nhau trả 200 và 409 với đúng một lần phát hành cho phiên bản đó. Đã kiểm ảnh giao diện tại 360/390/1280 px trong `test-results/editorial`. Không đưa các ảnh này lên portfolio.

Các lượt đầu phát hiện URL không công khai có thể trả HTML 200 khi Next đã bắt đầu stream, tracing liệt kê dữ liệu thử nằm trong repo và bài phục hồi mật khẩu có thể điều hướng trước khi đăng xuất xong. Đã thêm kiểm tra trạng thái trước khi trả HTML, chuyển kho tệp ra ngoài checkout, chờ màn hình đăng nhập và chạy lại. Đã rà soát bản build để kiểm tên tệp, dấu hiệu mẫu thử và dữ liệu nội bộ không được đưa vào gói trình duyệt.

### Lệnh đã chạy

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
$env:PW_CHANNEL='chrome'
npm.cmd run test:editorial
npm.cmd run test:account
npm.cmd run build
npm.cmd run test:e2e -- --output=test-results/gd4-web
npm.cmd run test:media -- --output=test-results/gd4-media
git diff --check
npm.cmd run demo:editorial
~~~

Đã mở thử [khu quản trị](http://127.0.0.1:3257/quan-tri) trên bản demo. Trang trả 200, API quản trị trả 401 cho khách và API danh mục trả 200. Đã dừng demo sau kiểm tra để lần chạy tiếp theo có thể đặt mật khẩu riêng.

### Tệp GĐ4

| Phần | Đường dẫn |
| --- | --- |
| Quản trị | `src/app/quan-tri/{page.tsx,studio.css}`, `src/features/editorial/{Workspace.tsx,types.ts,server.ts,files.ts}` |
| API, media | `src/app/api/{quan-tri,danh-muc,thu-vien}/route.ts`, `src/app/api/quan-tri/preview/[asset]/[file]/route.ts`, `src/app/media/ban/[...path]/route.ts`, `src/proxy.ts` |
| Khách | `src/features/catalog/{catalog,public}.ts`, `src/components/Catalog.tsx`, `src/app/error.tsx`, page tại trang chủ, khám phá, lịch phát, chi tiết, xem, tủ phim, hồ sơ |
| Tài khoản | `src/features/auth/Profile.tsx`, `src/features/library/{Library.tsx,storage.ts,account-store.ts,changes.ts}` |
| DB, công cụ | `supabase/migrations/20261215102207_editorial.sql`, `supabase/editorial-seed.sql`, `scripts/{editorial-assets,demo-editorial}.mjs` |
| Kiểm thử | `tests/editorial/{database.mjs,workflow.spec.ts}`, `tests/account/{fixture.mjs,session.spec.ts}`, `tests/e2e/account-guest.spec.ts`, `tests/unit/{editorial,sync}.test.ts`, `playwright.editorial.config.ts` |
| Cấu hình và tài liệu | `AGENTS.md` do Next.js tạo, `package.json`, `package-lock.json`, `next.config.ts`, `.gitignore`, `.env.example`, `README.md`, `docs/{gd4-editorial,media-rights,progress}.md` |

Xem [hướng dẫn chạy, ma trận quyền, lệnh nghiệm thu và xử lý sự cố](gd4-editorial.md).

**Rà soát trước khi đẩy GitHub:** Đối chiếu prompt GĐ4 và giữ mã tài sản/dấu kiểm tệp ở server. Xác minh lại lint, typecheck, build, 40/40 Vitest và 20/20 Chrome (14 web, 2 media, 2 tài khoản, 2 biên tập). Không thêm video hoặc ảnh vào commit.
