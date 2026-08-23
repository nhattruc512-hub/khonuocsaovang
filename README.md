# Kho Nước Sao Vàng

Web kiểm kê nước hằng ngày, tối ưu cho điện thoại.

## Cách đếm

Mỗi loại nước có 3 ô:

- **Trong tủ**: số chai đang nằm trong tủ mát.
- **Chai lẻ**: số chai rời bên ngoài thùng.
- **Thùng**: số thùng nguyên.

Web tự tính:

`Tổng chai = Trong tủ + Chai lẻ + (Số thùng × Số chai/thùng)`

Ví dụ Aquarius: `35 + 3 + (5 × 24) = 158 chai`.

## Tính năng

- Nút + / − để đếm nhanh trên điện thoại.
- Tự lưu số đang nhập trong ngày để tránh mất khi tải lại trang.
- Đồng bộ loại nước và số lượng hiện tại giữa nhiều điện thoại/máy tính qua Supabase.
- Tự kéo dữ liệu chung định kỳ khi trang đang mở và đồng bộ lại khi quay lại tab.
- Lưu bản kiểm kê theo ngày và xem lịch sử dùng chung.
- Nạp lại bản kiểm kê cũ.
- Sao chép báo cáo để gửi Zalo.
- Thêm, sửa, xóa loại nước và đồng bộ thay đổi cho tất cả máy.
- Đổi quy cách chai/thùng riêng cho từng loại (12, 24, ...).

## Dữ liệu và đồng bộ nhiều máy

Phiên bản deploy trên GitHub Pages dùng `sync.js` để lưu dữ liệu chung trên Supabase. `localStorage` vẫn được giữ làm bản tạm trên từng thiết bị để trang không mất dữ liệu đang nhập khi tải lại.

Khi kho cloud chưa có dữ liệu, thiết bị đầu tiên mở bản đã bật đồng bộ sẽ đưa danh sách loại nước và số kiểm kê hiện tại của thiết bị đó lên làm dữ liệu chung. Sau đó các thiết bị khác mở cùng trang sẽ nhận dữ liệu chung này và tiếp tục đồng bộ các thay đổi.

Workflow GitHub Pages tự chèn `sync.js` vào bản deploy và dùng version query để tránh trình duyệt giữ file đồng bộ cũ trong cache.

## GitHub Pages

Repo có sẵn workflow `.github/workflows/pages.yml` để deploy trang tĩnh lên GitHub Pages. Trong **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions** nếu Pages chưa được bật.
