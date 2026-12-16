# GĐ7 · Thảo luận theo mốc xem và PWA

## Kiểm thử trên máy

GĐ7 tiếp nối commit GĐ6 `80a8bfa`. Không cần Docker, khóa AI, SMTP hoặc tài khoản Supabase thật. Chạy với Node 24.x, npm và Edge. Dùng checkout sạch, chỉ giữ `.env.example` không có bí mật. Các bộ Playwright dùng chung cổng/thư mục build, chạy tuần tự:

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
$env:PW_CHANNEL = 'msedge'
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run test:media
npm.cmd run test:ai
npm.cmd run test:account
npm.cmd run test:editorial
git diff --check
```

Khách và PWA dùng production build tại `http://127.0.0.1:3147`. Bộ biên tập dựng app ở `http://127.0.0.1:3257`, Auth/REST giả lập và PostgreSQL nhúng riêng ở cổng 3258. Hình chụp, nếu có, nằm trong `test-results/`, không commit. Không bật các cờ điều khiển fixture ngoài bài kiểm tra.

## Demo và phạm vi

| Tình huống | Kết quả cần thấy |
| --- | --- |
| Khách mở tab Thảo luận | Chỉ thấy bài không gắn spoiler của tập đang phát; không có nút gửi |
| Tài khoản A xem hết tập 2, đợi lưu tiến độ rồi đăng bài | Mốc tập lấy từ tiến độ đồng bộ của tài khoản; bài cho phép sửa và xóa bởi chính tác giả |
| Tài khoản B chỉ xem tập 1 | Nội dung spoil tập 2 không có trong HTML, phản hồi danh sách hay giao diện; thử lại sau khi xem hết tập 2 |
| B báo cáo, quản trị ẩn | Hàng chờ chỉ dành cho quản trị; bài ẩn biến mất sau tải lại; phiên khác không sửa được bài |
| Tập ẩn, đổi bản hoặc hết quyền | Danh sách lọc theo bản phát hành hiện có; bài gắn bản không còn hiệu lực không hiện |
| Mất mạng, tải lại, kết nối lại | Chỉ màn hình ngoại tuyến với nút Thử lại; không thấy dữ liệu tài khoản hay trình phát; khi online xem tiếp được |
| Có phiên bản PWA mới | Nút tải lại chỉ hiện khi có bản cập nhật, dọn cache phiên bản cũ của app nhưng không xóa cache khác |

Bình luận là văn bản thuần, tối đa 800 ký tự. Không gắn định danh, email hoặc mã phiên vào kết quả công khai. Tác giả chủ động đánh dấu spoiler; hệ thống không tự phân loại nội dung. Mốc để hiện bài đọc từ cơ sở dữ liệu của phiên đăng nhập, không từ trường do lệnh bình luận gửi. Bài gắn với phim/mùa/tập và bản phát hành. Không có đánh giá sao ở GĐ7.

PWA không tải phim để xem offline. Chỉ cache trang báo ngoại tuyến và ba icon công khai; không cache API, đăng nhập, bình luận, AI hay media. Trình duyệt hỗ trợ mới hiển thị nút Cài ứng dụng. Safari iOS tương thích có hướng dẫn Thêm vào Màn hình chính; không suy ra đã cài khi chỉ kiểm manifest trên Edge. Không tạo thao tác ghi khi offline.

## Cấu hình và khôi phục trên môi trường thử

Giữ `COMMUNITY_ENABLED=false` đến khi đối chiếu migration và quyền. Migration `20261216023442_community.sql` cần schema GĐ2/GĐ4. Chỉ áp vào DB thử biệt lập: sao lưu trước, chạy migrations theo thứ tự, dùng tài khoản giả, rồi bật `COMMUNITY_ENABLED` cùng `EDITORIAL_ENABLED`, Supabase thử và `EDITORIAL_GATEWAY` phía server. Các bảng thảo luận không cấp quyền đọc trực tiếp; truy cập qua RPC kiểm phiên, phân quyền và bản phát hành. Không đưa khóa hoặc hồ sơ thật vào lệnh hay ảnh.

Khi cần dừng ghi, tắt `COMMUNITY_ENABLED` trước, giữ nguyên DB để có thể khôi phục, đối chiếu dữ liệu với snapshot nếu phải quay lui schema. Không xóa dữ liệu bình luận để rollback ứng dụng. Khi thay trang ngoại tuyến hoặc icon, tăng phiên bản cache trong `public/sw.js`; người dùng bấm tải lại khi thấy cập nhật. Không tắt chế độ biên tập để xử lý lỗi quyền. Xem thêm [quy trình khôi phục GĐ6](gd6-release.md).

Phạm vi bàn giao là GitHub. Không áp migration production, không redeploy Vercel/Render và không đưa phim mới vào commit GĐ7.

## Hồi quy khi chốt GĐ7

- Trang quản trị kiểm tra quyền và trạng thái backend trước khi dựng JSX. Lỗi tải dữ liệu vẫn có đường quay lại hoặc đăng nhập; không thay cách phân quyền.
- Ca mất kết nối khi đồng bộ tủ phim đợi tải xong mốc đã lưu, chỉ mô phỏng lỗi ghi và xác nhận trình duyệt thật sự báo request thất bại trước khi kiểm nút Thử lại. Ca này chặn service worker trong riêng phiên được mock theo [hướng dẫn Playwright](https://playwright.dev/docs/network#missing-network-events-and-service-workers). Các ca PWA giữ service worker thật để kiểm mất mạng, cache và thay phiên bản.
- Ca đăng xuất từ tab khác dùng hai tab trong cùng browser context; các tài khoản khác và khách dùng context riêng. Việc trộn tài khoản trong một tab không thay thế kiểm tra này.
