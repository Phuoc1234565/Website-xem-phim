# GĐ2 · Tài khoản và thư viện cá nhân

## Chạy lần đầu

1. Chạy `npm.cmd ci` với Node ≥22.12. Khi hai biến cấu hình trống, khách xem phim và dùng tủ/tiến độ ngay trên thiết bị như GĐ1.
2. Để bật tài khoản, dùng **project Supabase thử nghiệm riêng của Website-xem-phim**. Trong môi trường đó, người quản lý chạy [migration GĐ2](../supabase/migrations/20261213120502_account_library.sql) một lần. Kiểm tra Data API cho schema `public`, Auth Email/Password và yêu cầu xác minh email theo cấu hình của project.
3. Chép `.env.example` thành `.env.local`. Điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` từ cùng project. Cả hai được dùng cho bản build phía trình duyệt. Build lại sau khi đổi project.
4. Chọn một origin nhất quán, chẳng hạn `http://127.0.0.1:3000`. Đặt Site URL và cho phép URL callback của origin này trong Auth Redirect URLs, bao gồm callback có tham số `next`. Kiểm tra email template sử dụng redirect của yêu cầu. Trong luồng PKCE, mở email trên cùng trình duyệt đã đăng ký/yêu cầu khôi phục. SMTP do project thử nghiệm cung cấp.
5. Khởi động `npm.cmd run dev -- --hostname 127.0.0.1 --port 3000`. Nút **Tài khoản** trên trang xem giữ đường dẫn trở về sau khi đăng nhập.

Callback nhận `code` của PKCE hoặc token hash của email template, xác minh tại Supabase rồi chuyển về đường dẫn nội bộ. Route đổi mật khẩu và hồ sơ yêu cầu phiên đã xác minh phía server. Không đưa nội dung liên kết email vào log khi cấu hình reverse proxy hoặc hosting. [Hướng dẫn Supabase SSR](https://supabase.com/docs/guides/auth/server-side/nextjs) · [Hướng dẫn RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Luồng dữ liệu

```mermaid
flowchart LR
  Guest[Khách] --> Local[localStorage GĐ1]
  Local -->|Người dùng chọn nhập| Account[Thư viện theo tài khoản]
  Player[Player và nút lưu] --> Account
  Account -->|Hàng đợi theo phiên/tab| API[Route thư viện xác minh getUser]
  API -->|JWT người dùng| DB[PostgreSQL với RLS]
  DB -->|Bản ghi thắng| Account
```

- Khách dùng khóa `xamn:v1:*` hiện có. Trong phiên đăng nhập, mỗi tab có cache và hàng đợi trong `sessionStorage` riêng theo UUID tài khoản. Nếu browser chặn bộ nhớ, tab giữ bản tạm trong RAM. Đóng tab có thể làm mất thao tác tài khoản đang chờ gửi.
- Hồ sơ hiển thị số phim và số mốc khách trước khi nhập. Tủ khách cũ chưa lưu thời điểm thay đổi nên thao tác nhập dùng phiên bản cơ sở, chỉ bổ sung mục chưa từng có trong tài khoản. Mốc xem nhập giữ thời gian gốc. Lặp lại nhập cho cùng dữ liệu tạo cùng khóa và phiên bản.
- Thay đổi được ghi cục bộ trước. Trình phát gom tiến độ khoảng 15 giây, ghi thêm khi dừng, tua xong hoặc kết thúc. Hàng đợi gom những thay đổi trong 300 ms, gửi tuần tự. Server chỉ chấp nhận slug và tập trong catalog, lấy chủ sở hữu từ `getUser()` và đối chiếu UUID của phiên đã phát sinh request.
- Bản ghi mới nhất thắng theo cặp `(updated_at, change_id)`. Cùng thời gian thì UUID lớn hơn theo thứ tự byte thắng. Tua lùi và xem lại giữ đúng ý định. Các thiết bị nên có đồng hồ đúng giờ. Khi đã biết phiên bản từ server, thay đổi kế tiếp luôn tăng ít nhất 1 ms. Thao tác bỏ lưu giữ hàng `saved=false` để chống request lưu cũ đến trễ.
- Client đọc hàng thắng sau upsert. Khi mất mạng, UI báo chưa đồng bộ. Thử lại khi có mạng, quay lại cửa sổ, bấm thử lại hoặc sau 30 giây trong tab đang hiển thị. Trước khi phát, tài khoản đọc mốc cho tập đang mở. Nếu request lỗi, player dùng mốc cục bộ của đúng tài khoản. Sự kiện `ended` đánh dấu hoàn tất.
- Đăng xuất trên thiết bị hủy request, bỏ timer và dọn cache tài khoản. Tủ khách đã có trước khi đăng nhập trở lại. Mỗi thiết bị khác giữ phiên Supabase của mình.
- Hai bảng bật RLS. Role khách không có quyền bảng. Role authenticated chỉ có SELECT, INSERT, UPDATE theo chủ sở hữu. UPDATE kiểm cả hàng cũ và mới. Xóa khỏi tủ là cập nhật `saved=false`. Khóa ngoại xóa dữ liệu khi tài khoản được xóa. SDK trực tiếp vẫn chịu RLS và CHECK, còn danh sách slug/tập hiện hành được kiểm ở route server.

## Kiểm thử

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:PW_CHANNEL = 'chrome'
npm.cmd run test:e2e
npm.cmd run test:media
npm.cmd run test:account
```

E2E khách dùng bản build với hai biến Supabase trống. Có thể chọn `msedge` nếu máy cài Edge. Ảnh hồi quy trong `test-results/`. Bài tài khoản build rồi chạy Next ở chế độ production (sau hai suite kiểm thử khách) và chạy dịch vụ HTTP giả lập trên hai cổng loopback 3257–3258. Nó chạy qua giao diện, Supabase SDK, cookie, callback và route thư viện thật. Nhà cung cấp Auth, hộp thư và PostgREST của bài này được thay bằng fixture có danh tính tổng hợp. Unit test RLS thực thi nguyên migration bằng PostgreSQL/PGlite trong bộ nhớ với hai UUID và role anon.

Trên project thử nghiệm đã cấp cấu hình, nghiệm thu bổ sung bằng hai tài khoản thử: nhận email xác minh và khôi phục qua SMTP, mở liên kết, đăng nhập trên hai browser context, lưu phim và tua lùi ở thiết bị thứ nhất, mở lại tập ở thiết bị thứ hai, rồi đăng xuất và đổi tài khoản trên thiết bị dùng chung.

## Tệp triển khai

| Phần | Tệp |
| --- | --- |
| Cấu hình, SSR, cookie | `.env.example`, `src/lib/supabase/{config,browser,server}.ts`, `src/proxy.ts`, `next.config.ts` |
| Form, hồ sơ, phiên | `src/features/auth/{AuthForm,Profile,SessionGate}.tsx`, `validation.ts`, `account.css` |
| Route | `src/app/tai-khoan/{page,ho-so/page,doi-mat-khau/page}.tsx`, `src/app/auth/callback/route.ts`, `src/app/api/thu-vien/route.ts` |
| Tủ phim và player | `src/features/library/{storage,account-store,changes}.ts`, `src/features/player/NativePlayer.tsx` |
| Điều hướng và bố cục | `src/components/Header.tsx`, `src/app/layout.tsx` |
| Database | `supabase/migrations/20261213120502_account_library.sql` |
| Kiểm thử | `tests/unit/{account,rls}.test.ts`, `tests/e2e/{account-guest,flows}.spec.ts`, `tests/account/{fixture.mjs,session.spec.ts}`, `playwright.account.config.ts` |
| Phụ thuộc và hướng dẫn | `package.json`, `package-lock.json`, `.gitignore`, `README.md`, `docs/progress.md`, tài liệu này |
