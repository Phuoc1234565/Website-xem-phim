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

<a id="gd5"></a>
## GĐ5 · Tìm phim tự nhiên và hỏi theo mốc đã xem

**Ngày 16/12/2026.** Repo Anime ở `D:\Xem Anime Moi Ngay` có origin khác, HEAD `4247c49` và nhiều thay đổi GĐ3 đang dở. Đã giữ nguyên thư mục đó. Đối chiếu GitHub HEAD của `Phuoc1234565/Website-xem-phim` và bản sạch `D:\Website-xem-phim-GD4` (nhánh `gd4-editorial`) cùng ở [85b787b5a66eef4afea8c714335677430e60e725](https://github.com/Phuoc1234565/Website-xem-phim/commit/85b787b5a66eef4afea8c714335677430e60e725). Bản làm việc mới ở `D:\Website-xem-phim-GD5`, nhánh `gd5-ai`, origin trỏ đúng Website-xem-phim. Working tree ban đầu sạch, Vitest nền 40/40. Phần GĐ5 chưa commit nên chưa có SHA ứng viên riêng.

Đã đọc AGENTS, Super Prompt và prompt GĐ5, README, tiến độ, quyền nội dung, hướng dẫn GĐ2–4, tài liệu Route Handlers và ranh giới client/server của Next.js đi kèm. Đã đối chiếu luồng phiên, thư viện, định danh mùa/tập, nguồn công khai, SQL về quyền và con trỏ bản phát, seed, ẩn, quay lui cùng fixture tài khoản và biên tập. Hai MP4 After Zero gốc trùng SHA-256 đã khai báo. Ghi chú được rà trên Vietsub của hai bản đó. Không chép tệp từ repo Anime, không đổi poster, video, migration hay DB live.

| Hạng mục | Kết quả |
| --- | --- |
| Lint, typecheck, build webpack và git diff --check | Đạt trên Windows, Node 24.21.0, Next.js 16.5.1 |
| Vitest | Đạt 125/125. Gồm 40 ca hồi quy, 24 ca tìm và 61 ca hỏi đáp, dữ liệu, adapter và API |
| Hỏi đáp local | 19/19 câu có bằng chứng trực tiếp trả đúng dữ kiện và đúng tập. 22/22 câu không được hỗ trợ bị chặn, không gọi bộ chọn. Kiểm thêm giới thiệu an toàn, hash sai và thiếu nguồn |
| Adapter giả | 0 ghi chú cấm đi vào payload được kiểm, 0 câu kiểm thử tiết lộ ngoài mốc, 0 dẫn nguồn sai. Đã kiểm tuple nhiều mùa, dữ liệu tổng hợp lẫn bản cũ, nháp, nguồn ẩn, phim khác, timeout, mã hoặc JSON lạ và kiểm tra lại sau khi chọn |
| Chrome GĐ5 | Đạt 9/9. Tìm, bỏ tiêu chí, đổi mốc, hỏi lại, dẫn nguồn, hủy phản hồi đến trễ, xử lý 429, kiểm tra HTTP và HTML. Đã xem ảnh ở 360, 390, 1280 px trong test-results/gd5-ai |
| Chrome E2E và media | Đạt 14/14 và 2/2. Hai tập dài 126 và 117 giây, phát, tua, reload đúng vị trí riêng, đổi tập và Range 206 cho bytes 20–99 |
| Chrome tài khoản | Đạt 3/3. Supabase SDK thật với Auth và REST giả lập. Mốc xem dở không tự mở nội dung. Đã kiểm đổi tài khoản, đăng xuất ở tab khác, khách, đồng bộ và khôi phục |
| Chrome biên tập | Đạt 4/4. SQL GĐ4 trên PGlite, Auth và RPC qua loopback. Đã thử vòng duyệt, sửa nháp, đổi bản, ẩn, quay lui, hết quyền và mất DB ở lần đọc đầu lẫn lần kiểm cuối. Lỗi kho trả 503 |
| Chưa đạt | Không còn bài lỗi trong các bộ đã chạy |
| Chưa kiểm | Thiết bị iPhone/Safari thật, Supabase hoặc SMTP live, HLS live, cạnh tranh nhiều kết nối PostgreSQL, hàng rào giới hạn nhiều instance và nhà cung cấp model thật. Chưa đo chất lượng, p50/p95, quota hay chi phí nhà cung cấp |

**Phạm vi số liệu.** Các con số trên chỉ mô tả corpus và fixture đã chạy. Bản local chỉ khớp các mẫu đã rà, có thể từ chối cách diễn đạt khác. Đã sửa lý do “Khớp tên” khi người xem chỉ lọc thể loại và giữ cụm mùa/tập trên cùng dòng. Đã kiểm gói JavaScript client không chứa mã ghi chú mẫu, dấu hash đã rà, tên biến khóa mô hình hay dữ kiện fixture riêng. Thời gian xử lý thành công trên máy chủ có trong header `Server-Timing`, không lưu nội dung hỏi đáp.

**Tệp chính.** Trang `src/app/kham-pha/page.tsx`, `src/components/{Catalog.tsx,Search.module.css}`, `src/features/catalog/{public,search}.ts`, `src/app/anime/[slug]/page.tsx`, `src/app/api/ai/hoi-phim/route.ts`, `src/features/ai/`, `.env.example`, `package.json`, `playwright.{ai,editorial}.config.ts`, `tests/unit/{ai,search}.test.ts`, `tests/{ai,account,editorial}/`, README và tài liệu GĐ5.

Xem [lệnh đã chạy, sơ đồ dữ liệu, cách thêm ghi chú, kịch bản demo 3 phút và giới hạn](gd5-ai.md). Ở thời điểm nghiệm thu ban đầu, chưa commit, push hay deploy; chưa chạy Docker và chưa làm GĐ5B/GĐ6.

**Kiểm tra trước khi phát hành:** Lint, typecheck, build, 125/125 Vitest và 9/9 bài Edge GĐ5 đã được chạy lại. Bản demo Render chỉ bật tra cứu local, không cấu hình Supabase, bộ quản trị hoặc model ngoài.

<a id="gd6"></a>
## GĐ6 · Kiểm thử, khả năng truy cập và phát hành

Ngày 16/12/2026, Windows, Node 24.21.0, Next.js 16.5.1. Trong `D:\Website-xem-phim-GD5`, nhánh ban đầu `gd5-ai`. Sau `git fetch origin`, HEAD và `origin/main` cùng là [515bea9](https://github.com/Phuoc1234565/Website-xem-phim/commit/515bea90c95d9926de336c8586b1360dad113c7c). Kiểm tra tổ tiên trả 0. Không cần fast-forward. Giữ nguyên hai prompt GĐ2/GĐ3 đã xóa, Super Prompt đã chỉnh và hai prompt mới chưa theo dõi. Không đưa các thay đổi đó vào bản phát hành.

Đã kiểm SHA-256 của hai MP4 After Zero khớp seed. Dùng Microsoft Edge 159.0.4402.55, thao tác trực tiếp ở `http://127.0.0.1:3106/` từ trang chủ qua Khám phá, tìm “mạt thế, giọng Trung, có Vietsub”, mở lịch, chi tiết và thử hỏi tập 2 khi chưa xem. Chỉ có thông báo thiếu dữ kiện. Phát tập 1, dừng, tua đến 00:36 rồi tải lại, phim trở về 00:36 trên tổng thời lượng 02:06.

| Nhóm | Kết quả kiểm tra trên máy |
| --- | --- |
| Lint, typecheck, build production, `git diff --check` | Đạt. Không đổi dependency hoặc migration |
| Vitest và SQL | 125/125, gồm kiểm chính sách chủ sở hữu và quy trình duyệt trên PGlite |
| Playwright khách | 23/23. Tám URL mở trực tiếp và refresh trả 200. Không có lỗi console hoặc mạng ngoài dự kiến ở 1280, 390 và 360 px. Đã kiểm 404, Tab, Shift+Tab, Enter, Esc, phím phát, dừng và tua hai chiều, hai cặp màu đạt 4,5 trên 1, chữ gốc 200% và giảm chuyển động |
| Media | 5/5. Hai MP4 dài 126 và 117 giây, Range 206, tua và tải lại, nguồn lỗi và nguồn thay thế. Video mẫu vẫn dừng ở giây 2 sau khi tải lại track, chỉ một dòng WebVTT tiếng Việt hoạt động |
| AI cục bộ | 10/10. Cùng câu hỏi không trả dữ kiện khi chưa xem hoặc ở tập 1, có dẫn nguồn tập 2 khi đủ mốc. Không bịa chi tiết chưa có bằng chứng |
| Tài khoản | 3/3. Hai phiên, mất mạng, tua lùi, đổi tài khoản, đăng xuất liên tab và khôi phục |
| Biên tập | 4/4. Kiểm preview, trả về, duyệt, sửa, ẩn, quay lui, lọc tìm kiếm và đề xuất, quyền hết hạn và mất DB |

Các lượt đầu phát hiện lỗi kiểu trong bài kiểm tra, giả định sai về bước tua của trình duyệt, 404 khi Edge tải favicon và sự kiện lỗi WebVTT không đến được trình xử lý React. Đã sửa kiểu, đo chiều tua khi tạm dừng, dùng biểu tượng của dự án và lắng nghe trực tiếp sự kiện trên track. Video tổng hợp ban đầu trả 200 khiến Edge không tua được, đã bổ sung Range cho fixture và kiểm vị trí cả trước lẫn sau khi tải lại phụ đề. Mỗi trang xem có tiêu đề theo phim, mùa và tập để trình đọc màn hình nhận biết khi chuyển trang.

Ảnh kiểm tra tại `test-results/{e2e,media,ai,editorial}/` chỉ giữ trên máy. [Ma trận, lệnh chạy, lỗi, cách tái kiểm, demo và quy trình phát hành](gd6-release.md). Các số trên là kết quả local. Xem [GitHub Actions](https://github.com/Phuoc1234565/Website-xem-phim/actions/workflows/ci.yml) theo đúng SHA để xác nhận kết quả từ xa.

Giới hạn kiểm thử gồm màn hình điện thoại giả lập, Auth và PostgREST mô phỏng, PostgreSQL nhúng, liên kết thay thế giả và HLS ở mức adapter. Firefox/WebKit chưa được cài cho Playwright. Chưa kiểm thiết bị thật, HLS hoặc iframe có quyền phát trực tiếp, SMTP, Supabase thật, tải đồng thời nhiều kết nối hay URL công khai. Không thêm nhà cung cấp AI, thay DB live, đưa phim mới lên mạng hoặc triển khai hosting.

<a id="gd7"></a>
## GĐ7 · Thảo luận theo mốc xem và PWA

Nền GĐ6 là [80a8bfa](https://github.com/Phuoc1234565/Website-xem-phim/commit/80a8bfa543577987277302eae30df539cae6773a); [workflow GĐ6](https://github.com/Phuoc1234565/Website-xem-phim/actions/runs/49702124668) hoàn tất thành công. GĐ7 tiếp tục trên repo Website-xem-phim; không lấy thay đổi từ repo Xem-Anime-m-i-ng-y. Giữ các thay đổi prompt chưa thuộc phạm vi commit. Không thêm MP4, không thay dữ liệu Supabase production và không cập nhật bản Vercel.

GĐ7 thêm bình luận theo phim, tập và bản phát hành; lọc bài gắn spoiler theo tiến độ đồng bộ của từng tài khoản. Tác giả sửa/xóa bài của mình; người khác có thể báo cáo; quản trị xử lý và ẩn bài. PWA chỉ cache trang báo ngoại tuyến và icon; khi nối mạng lại có thể xem tiếp. Thảo luận mặc định tắt với cấu hình mẫu. Xem [cách chạy, demo và rollback](gd7-community-pwa.md).

| Hạng mục | Kết quả nghiệm thu local |
| --- | --- |
| Lint, typecheck, build production, git diff --check | Đạt |
| Vitest/PGlite | 133/133, gồm 8 ca thảo luận và quyền |
| Edge 159.0.4402.55 · khách/PWA | 26/26; kiểm desktop 1280 px và mobile mô phỏng 360/390 px |
| Edge · trình phát và hỏi phim | Media 5/5, hỏi đáp/tìm kiếm 10/10 |
| Edge · tài khoản và biên tập | Tài khoản 3/3, biên tập 6/6 sau khi sửa fixture và chạy lại |

Đã kiểm tra ca khách và tài khoản mới xem tập 1 không nhận nội dung spoil tập 2 trong HTML/response; sau khi xem đủ tập 2 mới hiện. Quản trị đọc báo cáo và ẩn bài; đăng xuất ở tab khác xóa bài spoil khỏi giao diện. Đã kiểm offline → reload → online và cập nhật service worker, không xóa cache ngoài phạm vi. Kiểm thử chỉ dùng loopback, Auth/REST giả lập và PostgreSQL nhúng. Chưa chạy trên iPhone/Safari thật hoặc Supabase production, chưa xác minh cài PWA ở hệ điều hành thật.
