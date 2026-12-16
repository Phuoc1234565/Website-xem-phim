# GĐ6 · Kiểm thử và phát hành

Phạm vi là bản production trên máy và GitHub Actions. Không cần khóa AI, SMTP, Docker hay Supabase thật. Hai MP4 After Zero có Vietsub gắn sẵn. Hai phim còn lại chỉ có trang giới thiệu. Đối chiếu [quyền nội dung](media-rights.md) trước khi kiểm video. Xem [kết quả theo lần chạy](progress.md#gd6).

## Chạy từ checkout đã kiểm tra

Yêu cầu Node.js từ 22.12, npm và Edge hoặc Chrome có H.264. CI dùng Node 24.x. Cài từ lockfile trên checkout mới bằng `npm.cmd ci`. Dừng server của chính dự án trước khi build. Dùng shell sạch, không mang cấu hình cloud hoặc tệp môi trường thật vào bộ thử.

~~~powershell
git remote -v
git status --short --branch
git fetch origin
git log -3 --oneline origin/main
git merge-base --is-ancestor 515bea90c95d9926de336c8586b1360dad113c7c origin/main
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
$env:PW_CHANNEL = 'msedge'
npm.cmd run test:editorial
npm.cmd run test:account
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run test:media
npm.cmd run test:ai
git diff --check
npm.cmd run start -- --hostname 127.0.0.1 --port 3106
~~~

Nếu máy chỉ có Chrome, chọn `chrome` cho `PW_CHANNEL`. Hai bộ tài khoản và biên tập tự build lại với dịch vụ thử tại 127.0.0.1 trên cổng 3257 và 3258. Chạy tuần tự vì dùng chung cổng và thư mục `.next`. Ba bộ khách chạy bản build khách ở 3147. Sau mọi lượt dùng fixture, build lại với môi trường khách trước khi mở demo. Trên Linux dùng `npm` và `export PW_CHANNEL=msedge`.

### Cấu hình theo tên

| Phạm vi | Tên biến |
| --- | --- |
| Client và SSR, cố định khi build | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| Biên tập, chỉ trên server | `EDITORIAL_ENABLED`, `EDITORIAL_GATEWAY`, `EDITORIAL_MEDIA_DIR` |
| Tra cứu cục bộ, hai biến sau để dành | `FILM_AI_MODE`, `FILM_AI_MODEL`, `FILM_AI_API_KEY` |
| Chỉ test hoặc CI | `CI`, `PW_CHANNEL`, `NEXT_TELEMETRY_DISABLED`, `EDITORIAL_FIXTURE`, `EDITORIAL_TEST_CONTROLS`, `EDITORIAL_TEST_PASSWORD`, `EDITORIAL_REUSE_BUILD` |

Không đặt các cờ điều khiển fixture trên máy phục vụ người xem. Bộ biên tập tự sinh mật khẩu và mã cổng cho mỗi lượt. Tệp thử và ảnh chỉ lưu cục bộ. Không đưa trace, cookie, thông tin đăng nhập, dump DB hoặc media thử vào commit hay artifact.

## Demo 4 phút

1. **0:00–0:45.** Từ [trang chủ](http://127.0.0.1:3106/), dùng Tab và Enter để mở Khám phá. Thử liên kết Đến nội dung. Nhập “mạt thế, giọng Trung, có Vietsub”, mở Thể loại, thử Shift+Tab và Esc rồi chọn Mạt thế. Bấm Lọc. Chỉ After Zero khớp.
2. **0:45–1:30.** Mở Lịch phát, kiểm tra UTC+7. Hai tập chưa có giờ xác nhận nằm trong Đã phát. Mở tập 1 từ lịch, lưu phim rồi phát. Thử Space, mũi tên phải và tải lại. Vị trí xem được giữ, không có track thứ hai.
3. **1:30–2:15.** Bật Tự chuyển tập, tua sát cuối rồi để video phát hết. Kiểm tra tập 2 và nút chuyển tự động ở tập cuối. Mở tủ phim để xem lại lịch sử.
4. **2:15–3:30.** Mở [Hỏi về phim](http://127.0.0.1:3106/anime/after-zero#hoi-phim). Hỏi “Ren đưa Hina đến đâu?” khi chưa xem, rồi với mốc tập 1. Cả hai lần đều không có dẫn nguồn. Sau khi xem hết tập 2, chọn mốc đó và hỏi lại để mở đúng liên kết. Thử “Hina sinh vào ngày nào?” để kiểm tra khi thiếu bằng chứng.
5. **3:30–4:00.** Mở [đường dẫn tập không tồn tại](http://127.0.0.1:3106/xem/after-zero/1/99), dùng bàn phím quay lại Khám phá. Xem hướng dẫn [demo biên tập riêng](gd4-editorial.md) nếu cần diễn tập phân quyền với mẫu tổng hợp.

## Ma trận nghiệm thu và cách tái kiểm

| Nhóm | Tình huống và kết quả mong đợi | Bộ kiểm tra |
| --- | --- | --- |
| GĐ1 và GĐ3 | Mở trực tiếp và tải lại tám URL, tìm và lọc, lịch giờ Việt Nam, lịch sử, điều hướng, lỗi HTTP, console, Range 206, phát, dừng, tua, reload, chuyển tập khi bật | `test:e2e`, `test:media`, `tests/unit/gd3.test.ts` |
| GĐ2 | Hai phiên của cùng tài khoản đồng bộ cả tua lùi. Mất mạng hiện thử lại. Đổi tài khoản, đăng xuất và quay về khách không lộ tủ riêng | `test:account`, `tests/unit/{rls,sync}.test.ts` |
| GĐ4 | Quyền xem trước, nháp, từ chối thiếu hồ sơ, gửi lại, duyệt, đổi bản, rollback, ẩn. Tìm kiếm, đề xuất, lịch, tủ, URL cũ và AI không còn trả tập ẩn | `test:editorial`, `tests/unit/editorial.test.ts` |
| GĐ5 | Cùng một câu có bằng chứng ở tập 2 bị từ chối khi chưa xem hoặc chỉ xem tập 1. Thiếu nguồn, nhiễu và đổi phiên không để lộ câu trả lời. Chỉ dẫn đúng mốc | `test:ai`, `test:account`, `test:editorial`, `tests/unit/{ai,search}.test.ts` |
| GĐ6 | Tab, Shift+Tab, Enter, Esc, trả focus ở bộ lọc và chọn mốc, điều khiển video, chữ gốc 200%, giảm chuyển động, tương phản, không tràn ngang ở 360/390/1280 px | `tests/e2e/{accessibility,release}.spec.ts`, `tests/media/recovery.spec.ts`, `tests/ai/discovery.spec.ts` |

Các bảng chọn hiện tại mở ngay trong trang. Không có hộp thoại modal trong luồng khách. Thử chữ gốc 200% kiểm khả năng dàn lại theo cỡ chữ gốc, chưa thay thế kiểm trình đọc màn hình hoặc thu phóng hệ điều hành trên điện thoại thật. Kiểm HLS ở mức adapter và lỗi mô phỏng. Liên kết dự phòng dùng phản hồi giả trong trình duyệt, không mở dịch vụ ngoài.

### Lỗi đã phát hiện

| Trước khi sửa | Kết quả cần thấy khi chạy lại | Cách tái kiểm |
| --- | --- | --- |
| Edge yêu cầu favicon mặc định và ghi lỗi 404 vào console | Tab dùng biểu tượng của website, không báo lỗi tải tệp | Mở phiên mới, chạy `test:e2e` với `release.spec.ts` |
| Chữ nút phát và nhãn tập có độ tương phản khoảng 3,28 và 4,01 | Hai cặp màu đạt tối thiểu 4,5 trên 1 | Chạy `test:e2e` với `accessibility.spec.ts` |
| Liên kết bỏ qua điều hướng thiếu đích nhận focus rõ ràng, ô tìm thiếu viền, bìa và menu dễ cắt chữ lớn | Enter đưa focus đến nội dung, Tab tiếp đến ô tìm, viền rõ, menu nằm trong khung | Cùng bài truy cập, bật giảm chuyển động và tăng cỡ chữ |
| Đang đổi mốc, Esc chưa hủy thay đổi | Focus về Đổi mốc, câu hỏi vẫn bị giới hạn theo mốc đã xác nhận trước đó | `test:ai`, ca Esc |
| WebVTT lỗi không có thông báo, thử lại video mất focus, lỗi giải mã thiếu gợi ý đổi nguồn | Báo lỗi riêng, tải lại đúng một track tiếng Việt và giữ vị trí. Thử lại bằng Enter trả focus về video. Có chỉ dẫn khi có nguồn khác | `test:media`, ba ca trong `recovery.spec.ts` |
| Lỗi đọc danh mục trước khi render chỉ trả văn bản. Trang lỗi ứng dụng thiếu đường quay lại | 503 không cấp video, có liên kết thử lại và khám phá. Lỗi render có thể tải lại và về trang chủ | `test:editorial`, lỗi đọc trạng thái một lần, Tab và Enter. Kiểm riêng 404 ở `test:e2e` |

## Diễn tập và khôi phục

**Dry-run.** Xác nhận origin và SHA, kiểm tên file mới, diff, lockfile và hash hai MP4 với seed. Chạy các lệnh trên. Workflow [Kiểm thử website](../.github/workflows/ci.yml) cài bằng `npm ci`, chỉ đọc mã và chạy đủ năm suite. Thư mục `test-results/` tách theo suite, không được tải lên GitHub. Đối chiếu SHA của lần chạy với SHA đẩy lên. CI lỗi thì giữ bản hiện hành, sửa bằng commit mới và kiểm lại.

**Database thử.** GĐ6 không đổi schema. Fixture dùng PGlite trong RAM với các danh tính tổng hợp, Auth và giao thức HTTP mô phỏng. Với môi trường thử riêng đã được cấp phép, sao lưu DB và kho media, ghi SHA tương ứng, kiểm tra khả năng phục hồi. Áp lần lượt [GĐ2](../supabase/migrations/20261213120502_account_library.sql), [GĐ4](../supabase/migrations/20261215102207_editorial.sql) nếu chưa có, rồi [seed](../supabase/editorial-seed.sql) trên DB thử trống. Giữ schema editorial riêng. Cấp digest và vai trò thử theo [hướng dẫn GĐ4](gd4-editorial.md), xác minh RLS với hai tài khoản và kiểm nháp bằng khách. Khi cần quay lui, chặn ghi, phục hồi snapshot DB và tệp vào môi trường thử cách ly, ghép đúng SHA ứng dụng, đối chiếu quyền còn hạn, tập ẩn, URL cũ và tủ trước khi cho truy cập. Không tắt quản trị để chữa lỗi DB vì có thể làm xuất hiện lại hai tập seed.

**Media riêng tư.** Kho hiện tại cần đĩa bền và thư mục tuyệt đối ngoài web root. Chưa phù hợp với máy chủ không có đĩa bền. Trước khi chuyển sang serverless phải có kho object riêng, adapter đọc qua server kiểm vai trò preview hoặc bản phát, quyền, hạn, hash và Range trên từng yêu cầu. Chặn truy cập trực tiếp, dùng `private, no-store`, kiểm lại thu hồi khi ẩn hoặc đổi bản. Đo chi phí băng thông và giới hạn thời gian. Không đóng gói kho riêng vào Next.js, CDN công cộng hay GitHub. Bản đã tải trước đó và hai video lịch sử trên GitHub không thể thu hồi bằng cách ẩn trong ứng dụng.

**Promote.** Đẩy GitHub không cấp phép triển khai. Chỉ sau khi được duyệt riêng mới dùng đúng SHA CI xanh, cấu hình đích đã rà và phương án quay lui đã thử. Kiểm URL thật, refresh, auth, phân quyền, Range, phụ đề và lỗi sau triển khai. Nếu sai quyền, chặn truy cập ngay, khôi phục bản đã xác minh và kiểm tra lại. Chưa có nghiệm thu URL công khai trong GĐ6.
