# Xem Phim AI Mỗi Ngày

Website phim AI nguyên bản. Bản GĐ1 có hai tập After Zero với thoại Quan Thoại và Vietsub, tìm kiếm tiếng Việt không dấu, lọc danh mục, Tủ phim và Xem tiếp trên cùng thiết bị. After the Last Bell và Heaven’s Ninth Gate là phim đang phát triển; chưa có tập phát hành.

## Chạy trên Windows

Yêu cầu Node.js 22.12 trở lên. Không cần API key, cơ sở dữ liệu hay Docker.

```powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Mở http://127.0.0.1:3000/. Hoặc chạy `npm.cmd run build` rồi `npm.cmd run start -- --hostname 127.0.0.1 --port 3000`.

## Công nghệ

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS, Lucide.
- Video: HTML5, MP4 H.264/AAC, Vietsub đã chèn trong bản phát hiện tại.
- Dữ liệu: danh mục nội bộ; tiến độ và Tủ phim dùng localStorage. Không có tài khoản hoặc đồng bộ đa thiết bị.
- Kiểm thử: Vitest, Playwright; có kiểm tra phát, tua và khôi phục mốc cho hai tập After Zero.

## Nội dung

After Zero là phim ngắn dạng tranh chuyển động. Tập 1: The First Knock (2:06). Tập 2: Shelter 07 (1:57, bản đã sửa tính liền mạch). Poster ngôn tình và tu tiên là ảnh minh họa cho dự án đang phát triển, không phải phim có sẵn. Media GĐ1 cũ vẫn giữ trên máy phát triển, nhưng không đưa vào danh mục hoặc source công khai mới.
