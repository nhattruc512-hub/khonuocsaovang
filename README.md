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
- Lưu bản kiểm kê theo ngày và xem lịch sử.
- Nạp lại bản kiểm kê cũ.
- Sao chép báo cáo để gửi Zalo.
- Thêm, sửa, xóa loại nước.
- Đổi quy cách chai/thùng riêng cho từng loại (12, 24, ...).

## Dữ liệu

Phiên bản hiện tại lưu dữ liệu bằng `localStorage` trên thiết bị/trình duyệt đang dùng. Vì vậy dữ liệu chưa tự đồng bộ giữa nhiều điện thoại.

## GitHub Pages

Repo có sẵn workflow `.github/workflows/pages.yml` để deploy trang tĩnh lên GitHub Pages. Trong **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions** nếu Pages chưa được bật.
