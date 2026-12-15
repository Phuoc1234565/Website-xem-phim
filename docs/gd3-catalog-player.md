# GĐ3 · Danh mục, lịch phát và trình phát

## Chạy và kiểm tra

Dùng Node.js 22.12 trở lên trên Windows. Từ thư mục dự án, chạy `npm.cmd ci` khi cài mới, sau đó `npm.cmd run dev -- --hostname 127.0.0.1 --port 3000`. Chế độ khách dùng hai biến trống trong `.env.example`. GĐ3 không cần biến mới. Xem [thiết lập GĐ2](gd2-tai-khoan.md) nếu cần tài khoản.

- Mở [/kham-pha](http://127.0.0.1:3000/kham-pha?q=ngay+so+0&year=2026). Tìm bằng tên hoặc bí danh. Kết hợp `q`, `genre`, `season` (quý Xuân, Hạ, Thu, Đông), `year` và `status`. Bấm **Lọc**, tải lại hoặc gửi URL. Chọn **Xóa bộ lọc** để đặt lại.
- Mở [/lich-phat](http://127.0.0.1:3000/lich-phat). Bấm tên tập để đến đúng mùa và hàng tương ứng. Hai tập After Zero hiện chưa có giờ phát đã xác nhận nên được nhóm riêng. Những tập chỉ có trên máy không được đưa vào bản GitHub.
- Chọn mùa bằng `/anime/after-zero?mua=1` và chọn một tập. URL cũ `/xem/after-zero/1/2` vẫn dùng khóa `after-zero/1/2`. Thử phát, tạm dừng, tua lùi, tải lại và xem tiếp từ trang chủ. Dùng Tab và Enter để chọn tập, dùng điều khiển gốc của trình duyệt trên video.
- Bật **Tự chuyển tập** để đi tiếp khi video kết thúc. Trình duyệt có thể yêu cầu bấm phát lại nếu chặn tự phát có tiếng. Tải lại hoặc chọn tập thủ công sẽ tắt lựa chọn này. Chỉ sự kiện `ended` đánh dấu hoàn tất. Mất nguồn thì dùng **Thử lại** hoặc chọn một bản phát khác nếu có.

## Thêm dữ liệu đã duyệt

1. Giữ nguyên slug, số mùa và số tập cũ. Khai báo theo `src/features/catalog/types.ts` trong `catalog.ts`. Tình trạng của phim phục vụ lọc. Trạng thái từng tập quyết định quyền xem. Có thể bỏ thời lượng khi chưa đo.
2. `draft` bị loại khỏi kết quả tra cứu và danh sách trang. Không lưu bí mật hay URL riêng tư trong mã được đóng gói cho trình duyệt. `scheduled` chỉ lên lịch khi có `scheduledAt` hợp lệ, chẳng hạn `2026-12-15T19:30:00+07:00` (ví dụ cú pháp). Luôn nhóm theo Asia/Ho_Chi_Minh. Đến giờ không tự công khai. Đặt `released` sau khi duyệt và kiểm nguồn. Dữ liệu sai làm validator báo lỗi khi nạp catalog.
3. Mỗi nguồn có ID duy nhất, nhãn, quyền `project` hoặc `licensed` và URL. Nguồn đầu tiên được chọn mặc định, các nguồn sau là lựa chọn dự phòng cho cùng bản dựng. MP4, HLS và WebVTT dùng đường dẫn nội bộ dưới `/media/`. Kiểm Range 206, thời lượng, tua và âm thanh trước khi phát hành.
4. Chọn đúng một kiểu phụ đề. `burned-in` chỉ khai ngôn ngữ, `none` không kèm track. `webvtt` cần mã ngôn ngữ, nhãn và URL .vtt cho đúng bản thu. Không gắn WebVTT bổ sung lên bản có chữ.
5. HLS ưu tiên native, sau đó tải động [hls.js](https://github.com/video-dev/hls.js/blob/master/README.md) và kiểm hỗ trợ. Kiểm manifest, segment và khóa trên trình duyệt đích. Nếu manifest tham chiếu tài nguyên khác origin, máy chủ tài nguyên phải cho phép CORS. Lỗi nghiêm trọng dẫn tới màn hình thử lại. Không có proxy.
6. Chỉ dùng bản nhúng được cấp quyền trên `www.youtube-nocookie.com/embed/` hoặc link chính thức `www.youtube.com/watch?v=` qua HTTPS. Không ghi mốc từ iframe hay link ngoài. Trình duyệt có thể không báo trang nhúng bị nhà phát hành chặn. Kiểm khả năng phát trực tiếp trước khi thêm.

## Nghiệm thu lặp lại

Dừng dev server của dự án trước khi chạy bộ tài khoản. Dùng bản build khách, không điền thông tin live.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:PW_CHANNEL = 'chrome'
npm.cmd run test:e2e -- --output=test-results/gd3-web
npm.cmd run test:media -- --output=test-results/gd3-media
npm.cmd run test:account -- --output=test-results/gd3-account
```

Có thể chọn `msedge` nếu máy dùng Edge. Playwright tự mở server khách cổng 3147 và môi trường tài khoản 3257–3258. Ảnh kiểm thử nằm dưới test-results. Test liên kết ngoài chỉ thêm nguồn trong phản hồi trình duyệt thử nghiệm. HLS dùng kiểm thử adapter và mô phỏng lỗi. Auth và PostgREST chạy bằng fixture, RLS chạy trên PostgreSQL nhúng. Xem [kết quả và phần chưa kiểm](progress.md).

## Tệp GĐ3

| Phần | Tệp |
| --- | --- |
| Catalog và lịch | `src/features/catalog/{catalog,types,validation,schedule}.ts` |
| Giao diện | `src/components/{Catalog,FilterPicker,Episodes,Header}.tsx`, `src/app/globals.css`, `src/app/page.tsx`, các page tại `lich-phat`, `anime/[slug]`, `xem/[slug]/[season]/[episode]` |
| Phát và lưu | `src/features/player/{NativePlayer.tsx,source-adapter.ts}`, `src/features/library/{Library.tsx,storage.ts}` |
| Test | `tests/unit/{catalog,gd3}.test.ts`, `tests/e2e/{flows,gd3}.spec.ts`, `tests/media/episodes.spec.ts`, `tests/video.ts`, `playwright.account.config.ts` |
| Phụ thuộc và tài liệu | `package.json`, `package-lock.json`, `.env.example`, `README.md`, `docs/{gd3-catalog-player,progress,media-rights}.md` |
