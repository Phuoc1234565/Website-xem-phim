# GĐ4 · Quản trị và duyệt phát hành

## Dùng thử trên Windows

Bản này nằm ở `D:\Website-xem-phim-GD4`, nhánh `gd4-editorial` từ `807df91` của Website-xem-phim. Hai tập After Zero đã công khai là dữ liệu khởi đầu. Không chép thêm phim riêng trong checkout anime cũ.

Dùng Node.js 22.12 trở lên và Chrome hoặc Edge. Lần đầu ở bản mới, cài bằng `npm.cmd ci`. Trong thư mục dự án, chạy lệnh sau để xem thử bằng các danh tính tổng hợp.

~~~powershell
npm.cmd run demo:editorial
~~~

Đặt một mật khẩu **thử** từ 8 ký tự tại terminal. Không dùng mật khẩu thật. Mở [khu biên tập](http://127.0.0.1:3257/quan-tri) ở hai hồ sơ trình duyệt riêng. Đăng nhập bằng `editor@example.test` và `admin@example.test`. Dùng `second@example.test` để đối chiếu một biên tập viên khác, `member@example.test` để thử hội viên. Tất cả dùng mật khẩu thử vừa nhập. Các danh tính này chỉ được tạo trong fixture trên loopback. App không gán quyền theo địa chỉ email. Đóng demo bằng Ctrl+C. Dữ liệu SQL trong RAM bị mất khi dừng. Mỗi lần chạy tạo thư mục tạm riêng chứa mẫu tổng hợp, không chứa phim thật.

1. Chọn **Tạo nháp**, nhập tên phim, slug như `mau-thu`, số mùa, số tập, tên tập, thể loại và mô tả. Dùng lại slug để thêm mùa hoặc tập cho phim được giao. Các số và slug là khóa cố định sau khi tạo.
2. Chọn **Bảng màu thử nghiệm**, điền ngôn ngữ và bản dựng, phát thử rồi đánh dấu đã kiểm tra. Thử gửi khi thiếu quyền để xem cảnh báo. Bổ sung loại quyền và mô tả bằng chứng nội bộ ít nhất 5 ký tự, lưu rồi gửi duyệt. Ngày giờ tùy chọn phải có múi giờ, ví dụ cú pháp `2026-12-15T18:30:00+07:00`.
3. Quản trị mở **Hàng chờ duyệt**, đọc hồ sơ và xem thử. Nếu cần sửa, chọn lý do và ghi yêu cầu trả về. Biên tập viên mở lại tập, chỉnh sửa, lưu rồi gửi lại. Quản trị bấm **Phát hành** khi đủ điều kiện.
4. Kiểm bằng cửa sổ khách ở [Khám phá](http://127.0.0.1:3257/kham-pha), lịch, trang xem và tủ phim. Lưu bản sửa, xác nhận khách vẫn thấy bản cũ rồi duyệt lần nữa. Chọn phiên bản cũ cùng lý do để quay lui. Khi ẩn, kiểm tra lại URL cũ và tệp video. Xem quyết định trong **Nhật ký**.

Chế độ khách GĐ3 chạy bằng `npm.cmd run dev -- --hostname 127.0.0.1 --port 3104` khi chưa bật GĐ4. Lúc đó `/quan-tri` giải thích chưa cấu hình. Demo và các suite tài khoản dùng chung cổng 3257–3258, cần chạy lần lượt. Sau khi chạy suite có cấu hình giả lập, build lại với môi trường mong muốn trước khi dùng `next start`.

## Trạng thái và phân quyền

~~~mermaid
flowchart LR
  A[Nháp] -->|Biên tập lưu và xác nhận xem thử| B[Chờ duyệt]
  B -->|Trả về kèm lý do| A
  B -->|Duyệt trong giao dịch| C[Bản đã phát hành]
  C -->|Sửa bản sao| A
  C -->|Ẩn| D[Không hiển thị]
  C -->|Quay lui| E[Bản từng phát còn quyền]
  D -->|Khôi phục| E
  C -->|Hết quyền hoặc khóa tài sản| D
~~~

| Thao tác | Khách | Hội viên | Biên tập | Quản trị |
| --- | --- | --- | --- | --- |
| Đọc phiên bản công khai còn quyền | Có | Có | Có | Có |
| Đồng bộ tủ riêng | Chỉ local | Có | Có | Có |
| Xem thử và đọc hồ sơ | Không | Không | Phim được giao | Tất cả |
| Tạo phim, lưu nháp và gửi duyệt | Không | Không | Phim mới hoặc được giao | Không |
| Trả về, phát hành, ẩn, quay lui, xem audit | Không | Không | Không | Có |

Phân công theo phim. Người tạo phim được giao khi lưu tập đầu tiên. Việc chuyển giao do người vận hành tin cậy thực hiện. Biên tập không thể sửa bản đang chờ duyệt. Mỗi lần biên tập hay quyết định đều tăng `version`. Mỗi bản phát có số riêng lấy từ phiên bản khi duyệt nên có thể không liên tiếp. `live` chỉ trỏ đến một bản trong lịch sử của chính tập đó. Bản đang sửa và bản khách xem được lưu độc lập. Metadata chung của phim lấy từ tập công khai thay đổi gần nhất. Khi phim không còn tập hiển thị, phim rời danh mục quản trị.

Next.js kiểm phiên bằng `getUser()`, đối chiếu vai trò từ SQL, trả dữ liệu riêng theo quyền và kiểm Origin khi ghi. Các bảng trong schema `editorial` bật RLS và thu hồi mọi quyền bảng của anon/authenticated. Hàm công khai `editorial_action` chạy với quyền người gọi. Hàm đặc quyền đặt trong schema riêng có search_path trống, chỉ nhận các thao tác xác định, lấy chủ thể từ `auth.uid()` và kiểm lại vai trò. Lệnh ghi còn phải có mã máy chủ. Không cấp quyền dựa trên JWT user_metadata, email hay dữ liệu form. Đăng ký không tạo nhân sự.

Mỗi lệnh giữ khóa vai trò và phân công, khóa hàng tập bằng FOR UPDATE rồi so phiên bản. Bản phát, con trỏ, điều kiện quyền và nhật ký nằm trong cùng giao dịch. Lệnh cũ trả 409. Audit chỉ lưu UUID, mã thao tác, khóa tập, phiên bản, trước/sau, mã lý do và thời gian. Nhận xét chi tiết chỉ nằm trong bản trả lại. Giao diện đọc 200 sự kiện gần nhất.

## Thiết lập PostgreSQL cho môi trường thử riêng

Phần này là hướng dẫn cho người quản lý DB khi đã có project riêng. Bản bàn giao chưa áp migration lên cloud.

1. Hoàn thành [GĐ2](gd2-tai-khoan.md) trên project thử riêng. Giữ `editorial` ngoài danh sách schema phơi qua Data API. Chạy `supabase/migrations/20261215102207_editorial.sql` một lần bằng chủ sở hữu migration, sau đó `supabase/editorial-seed.sql`. Seed dùng khóa ổn định, không thay đổi tập đã có kể cả tập đang ẩn.
2. Tạo chuỗi ngẫu nhiên tối thiểu 32 byte bằng trình quản lý bí mật. Giữ nguyên chuỗi trong `EDITORIAL_GATEWAY` ở server. Lưu SHA-256 của chuỗi UTF-8 dưới dạng 64 ký tự hex ở DB. Không đặt biến này dưới tiền tố NEXT_PUBLIC, không ghi bí mật vào SQL, repo, lệnh dòng lệnh hoặc log.
3. Dùng UUID đã xác minh của nhân sự thử. Thay các chỗ giữ chỗ dưới đây bằng thông tin từ project thử. Không cấp quyền sửa bảng cho người dùng web.

~~~sql
insert into editorial.gateway(singleton,digest)
values (true,decode('<sha256-hex>','hex'))
on conflict(singleton) do update set digest=excluded.digest;

insert into editorial.staff_roles(actor,kind)
values ('<uuid-editor>','editor'),('<uuid-admin>','admin')
on conflict(actor) do update set kind=excluded.kind;

update editorial.series set editor='<uuid-editor>' where slug='after-zero';
~~~

4. Cấu hình hai biến Supabase GĐ2, `EDITORIAL_ENABLED=true`, `EDITORIAL_GATEWAY`, `EDITORIAL_MEDIA_DIR` theo `.env.example`. Dùng thư mục tuyệt đối nằm **ngoài** mã nguồn, không được web server khác phục vụ. Chỉ tiến trình nhập tệp được ghi, Next chỉ cần đọc. Chạy lại build và kiểm các vai trò. Khi cần thu quyền, người vận hành gỡ hàng tương ứng trong `staff_roles` hoặc đổi phân công. Phiên tiếp theo không nhận được dữ liệu thao tác mới. Không phát tán bản sao dữ liệu staff đã nhận.

## Nguồn và hồ sơ quyền

Kho riêng local dùng bộ tệp cố định đã được người vận hành kiểm tra. Không có chức năng tải URL tùy ý, upload công khai hay proxy đến nhà cung cấp. Với bản này chỉ nhập MP4 nội bộ, poster WebP và WebVTT tiếng Việt tùy chọn. Adapter GĐ3 cho HLS/nhúng vẫn giữ trong mã. Chưa đưa HLS vào luồng nhập hoặc phát hành mới.

Chuẩn bị thư mục đầu vào riêng có `video.mp4` (tối đa 128 MiB), `poster.webp` (5 MiB), tùy chọn `sub.vtt` (512 KiB). Trước khi nhập phải kiểm thủ công codec, tua, nội dung, âm thanh, ngôn ngữ và quyền. Dùng ID mới cho mỗi bộ bất biến. Lệnh sau tạo bản sao theo SHA-256 và in câu INSERT để người vận hành đối chiếu và thực hiện trên project thử.

~~~powershell
$env:EDITORIAL_MEDIA_DIR = 'D:\KhoPhimThuRieng'
node scripts/editorial-assets.mjs 'D:\BanDungDaKiem' mau-thu-01 '<uuid-editor>' webvtt
~~~

Chọn `burned-in` với MP4 đã có chữ, `none` nếu không phụ đề. Không khai báo đồng thời burned-in và WebVTT. Giao diện lưu mô tả và mã đối chiếu hồ sơ, không tải giấy tờ riêng lên website. Mã tài sản nội bộ, bằng chứng và ngày hết hạn không nằm trong dữ liệu phim trả cho khách. Phát thử chỉ dùng đường dẫn nhân sự có kiểm quyền và không ghi tiến độ.

Trình phát công khai dùng `/media/ban/<slug>/<mùa>/<tập>/<bản>/video.mp4`. Mỗi yêu cầu mới, kể cả Range, kiểm con trỏ, hạn quyền, trạng thái nguồn, định dạng, kích thước và hash. Cách này phù hợp kho thử nhỏ, có chi phí đọc cả tệp để xác minh. Không phát URL ký. Mã tài sản và dấu kiểm tệp chỉ được dùng nội bộ; tra cứu tệp cần xác thực máy chủ. Ẩn, đổi bản hay hết hạn sẽ chặn lần đọc mới. Một luồng đã mở có thể hoàn tất, dữ liệu đã tải hoặc lưu đệm trên thiết bị không thể thu hồi. Hai MP4 After Zero đã từng công khai trong GitHub vẫn là ngoại lệ lịch sử. Chế độ quản trị chặn URL trực tiếp của chúng trên website.

## Hết hạn, sự cố và quay lui

- Khi hết hạn, bản phát bị loại khỏi catalog, lịch, trang xem và truy cập tệp. Không cần cron. Trạng thái bản phát cũ vẫn được giữ để tra cứu. Để gia hạn, lưu nháp mới với bằng chứng và thời hạn mới, gửi duyệt lại. Không sửa lịch sử. Khóa nguồn khẩn cấp bằng cách người vận hành đặt `editorial.assets.enabled=false` cho ID liên quan. Việc này ảnh hưởng mọi tập dùng cùng nguồn.
- Để quay lui một tập, chọn bản đã phát hành còn hiệu lực trong lịch sử và ghi lý do. Không khôi phục từ bản nháp. Khóa mốc xem luôn là slug/mùa/tập. Mốc chờ của tập đang ẩn không chặn đồng bộ các phim khác.
- Khi DB lỗi, giữ chế độ quản trị bật để tránh làm lộ bản cũ. Các trang động có thể báo tạm thời không khả dụng. API danh mục báo 503, tệp không cấp mới. Kiểm kết nối, quyền thực thi hàm, digest và thư mục media trước khi mở lại.
- Nếu phải quay lui migration, đưa website vào bảo trì, chụp bản sao DB và kho tệp, đối chiếu số liệu, thu hồi quyền thực thi RPC, khôi phục bản sao DB thử trước migration và bản mã tương ứng. Xác minh các quyết định ẩn, quyền hết hạn và đường dẫn media trước khi mở truy cập. Không dùng thao tác tắt cờ GĐ4 làm rollback vì chế độ GĐ3 sẽ phục vụ lại hai tập seed. Không xóa lịch sử hoặc bảng tài khoản.

## Kiểm thử

~~~powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:PW_CHANNEL='chrome'
npm.cmd run test:e2e -- --output=test-results/gd4-web
npm.cmd run test:media -- --output=test-results/gd4-media
npm.cmd run test:account
npm.cmd run test:editorial
git diff --check
~~~

Bộ tài khoản dùng Supabase SDK và mô phỏng Auth/REST. Bộ biên tập nạp migration trong PostgreSQL nhúng (PGlite), giả lập giao thức Auth/RPC trên loopback. FFmpeg tạo bảng màu chuyển động 12 giây kèm WebP và WebVTT trong thư mục tạm. Hai yêu cầu duyệt được gửi gần nhau qua HTTP. PGlite tuần tự hóa xử lý, chưa đo tranh chấp trên hai kết nối PostgreSQL live. Các ảnh nghiệm thu nằm trong `test-results/editorial`.

Tham chiếu [xác thực Next.js](https://nextjs.org/docs/app/guides/authentication), [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security), [quyền Storage](https://supabase.com/docs/guides/storage/security/access-control). Xem [biên bản và danh sách tệp](progress.md).
