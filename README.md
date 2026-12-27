# OkeyReview (okeyreview.com)

Trang chính, gom bài mới từ goods.okeyreview.com và tech.okeyreview.com. Dựng bằng Astro, chạy trên Cloudflare Worker. Cần Node >= 22.23.4.

## Cách lấy bài

- Lúc build: đọc RSS của hai trang con và ghi sẵn bài vào HTML (tốt cho Google). RSS trống thì build báo lỗi.
- Lúc người đọc mở trang: gọi `/api/reviews` (`src/worker.ts`, lưu tạm 5 phút) để thêm bài mới hơn bản build.
- Phần đọc RSS dùng chung ở `src/lib/feed.ts`; trang chính sách bị lọc ra.

Vì vậy phải đưa goods và tech lên trước, rồi mới build main.

## Lệnh

| Việc | Lệnh |
|---|---|
| Cài thư viện | `npm install` |
| Kiểm tra và build | `npm run build` |
| Build bằng RSS trong `../goods/dist`, `../tech/dist` (xem thử khi chưa đưa lên) | đặt `LOCAL_FEEDS=1` rồi `npm run build` |

## Chỗ cần sửa

- Trang chủ: `src/pages/index.astro`; màu và phần riêng: `src/styles/global.css`
- `src/styles/brand.css`, `src/scripts/ui.ts`, `src/scripts/theme.ts`: chép nguyên từ goods, không sửa riêng ở đây
- Hình 3D: `public/art/`; ảnh chia sẻ: `public/og.png`
