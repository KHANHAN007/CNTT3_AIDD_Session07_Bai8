# Kế hoạch ghi thiết bị cần chuẩn bị

Căn cứ vào [đặc tả đã duyệt](../specs/equipment-request.md) và [quy ước dự án](../../AGENTS.md). Chỉ triển khai hai task đầu trong đợt này. Nếu kiểm tra thất bại, dừng lại, sửa và kiểm lại task hiện tại trước khi chuyển bước.

## Task 1 – Dữ liệu

Trong `server/db.js`, lưu danh sách thiết bị của từng lịch dưới dạng mảng JSON trong cột `bookings.equipment` kiểu TEXT. Mặc định là `[]`. Dùng `PRAGMA table_info(bookings)` để chỉ thêm cột khi còn thiếu. Giữ nguyên tệp dữ liệu cũ.

**Cách kiểm**

1. Trước khi sửa, lưu thông tin phòng và lịch hiện có, gồm cả lịch đã hủy. Chạy `npm run show:bookings` để xem lịch.
2. Sau khi sửa, chạy lại lệnh trên hai lần. Kiểm tra cấu trúc bảng và so sánh dữ liệu phòng cùng từng trường cũ của lịch theo ID với bản đã lưu.
3. Khởi tạo một cơ sở dữ liệu mới trong thư mục thử riêng rồi kiểm tra giá trị mặc định của các lịch mẫu.
4. Dữ liệu gốc chỉ có lịch đang hoạt động. Trên một bản thử riêng dùng cấu trúc cũ, đặt thời điểm hủy cho một lịch trước khi nâng cấp. So sánh từng trường sau nâng cấp, kể cả thời điểm hủy. Chỉ chuyển bước nếu không có trường cũ nào thay đổi.

**Điều kiện chuyển sang task 2** — Cả hai cơ sở dữ liệu đều có đúng một cột thiết bị. Các lịch ban đầu nhận `[]`, dữ liệu phòng và mọi trường cũ giữ nguyên kể cả sau lần khởi động thứ hai.

## Task 2 – API đặt lịch, đọc lịch và đổi giờ

Trong `server/index.js`, nhận `equipment` là mảng tên thiết bị. Khi thiếu trường này, dùng mảng rỗng để tương thích giao diện cũ. Kiểm tra tên trước khi ghi và trả danh sách theo thứ tự Máy chiếu, Micro, Bảng trắng. Khi đổi giờ, sao chép thiết bị từ lịch gốc sang lịch mới trong giao dịch hiện có.

**Cách kiểm**

Dùng bản sao dữ liệu sau task 1. Chạy `npm run server`, chọn các khung giờ trống khác nhau cho từng ca đặt lịch rồi kiểm tra phản hồi và dữ liệu lưu.

| Thao tác | Kết quả cần đạt |
|---|---|
| Gửi `POST /api/bookings` với `["Micro","Máy chiếu"]`, sau đó gọi `GET /api/bookings` | HTTP 201 khi tạo. Đọc lại được `["Máy chiếu","Micro"]`. |
| Đặt hai lịch, một lịch bỏ trường thiết bị, một lịch gửi `[]` | Cả hai thành công. Khi đọc lại, mỗi lịch đều có mảng rỗng. Các lịch cũ cũng đọc được. |
| Đặt lịch với `["Tivi"]`, so số dòng trước và sau bằng `npm run show:bookings` | HTTP 400, lỗi tiếng Việt, không thêm dòng. |
| Gửi `["Micro","Tivi"]` vào giờ trống và đối chiếu toàn bộ bảng trước và sau | HTTP 400. Không được tự bỏ Tivi rồi lưu riêng Micro. |
| Gọi `PATCH /api/bookings/:id/reschedule` cho lịch có hai thiết bị, sau đó đọc API và chạy `npm run show:bookings` | HTTP 200. Dòng cũ có `cancelled_at`, dòng mới giữ cả hai thiết bị. API danh sách chỉ hiện lịch còn hiệu lực. |

**Điều kiện hoàn tất** — Tất cả ca trên đạt. Chạy `npm run build`, mở lần lượt Phòng họp, Đặt phòng và Lịch của tôi bằng `npm run dev`. Xác nhận thẻ phòng, biểu mẫu và thẻ lịch cũ vẫn dùng được. Dừng tại đây và lưu minh chứng.

## Task 3 – Màn hình, chờ triển khai

Chỉ bắt đầu khi task 2 đã đạt và được giao tiếp. Bổ sung ba ô đánh dấu mặc định bỏ chọn vào `src/BookingForm.jsx`. Hiện dòng thiết bị trên thẻ trong `src/MyBookings.jsx` khi có lựa chọn.

**Cách kiểm**

1. Mở biểu mẫu mới, kiểm tra cả ba ô đều trống. Chọn Micro trước rồi Máy chiếu, đặt lịch và xác nhận thẻ hiện “Cần: Máy chiếu, Micro”.
2. Đổi giờ lịch vừa tạo, tải lại trang và kiểm tra dòng thiết bị giữ nguyên.
3. Đặt lịch không chọn thiết bị. Kiểm tra lịch này và các lịch cũ vẫn hiện bình thường, không có dòng “Cần”.
4. Chọn cả ba thiết bị và xác nhận Bảng trắng đứng cuối. Kiểm lại ca API từ chối Tivi ở task 2.

**Điều kiện nghiệm thu** — Đạt đủ năm tiêu chí của đặc tả sau khi kiểm tra trên cả giao diện và API.

## Câu hỏi gửi chị Linh

Nếu ứng dụng khác gửi cùng một tên thiết bị nhiều lần, chị muốn hệ thống chỉ ghi một lần hay báo lỗi để bên gửi sửa dữ liệu?
