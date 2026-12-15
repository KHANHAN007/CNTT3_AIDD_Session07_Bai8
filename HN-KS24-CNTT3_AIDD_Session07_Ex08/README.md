# Bài 08 – Ghi thiết bị cần chuẩn bị

**Đạt 2/2 task được giao.** Đã nâng cấp SQLite và API đặt lịch, đọc lịch, đổi giờ. Task 3 về ô chọn thiết bị và dòng “Cần” trên thẻ chỉ có trong kế hoạch. Ba màn hình hiện tại vẫn dùng được.

[Spec đã duyệt](docs/specs/equipment-request.md) · [Plan](docs/plans/equipment-request.md) · [Nhật ký AI](ai-log.md) · [Minh chứng](evidence/)

## Duyệt trước khi viết code

Bản đầu `917be50` yêu cầu so sánh cả lịch đã hủy, nhưng cả ba lịch mẫu đều chưa hủy. Ở bản duyệt `f12ee38`, tôi thêm một ca có sẵn thời điểm hủy trên dữ liệu thử riêng. Tôi cũng thêm ca gửi đồng thời Micro và Tivi để phát hiện trường hợp máy chủ tự bỏ tên sai rồi vẫn lưu lịch. Spec được giữ nguyên.

Chỉ sau khi kiểm xong task 1 và ghi nhận kết quả ở `84ef360` mới giao task 2.

## Kiểm từng task

| Task | Cách kiểm | Bạn đã làm gì | Thấy gì | Đạt? |
|---|---|---|---|---|
| 1. Dữ liệu | So sánh từng trường cũ theo ID và đếm cột bằng `PRAGMA table_info` | Lưu [dữ liệu trước nâng cấp](evidence/before.json), chạy `npm run show:bookings` hai lần, thử thêm cơ sở dữ liệu mới và bản cũ có lịch hủy | [Kết quả](evidence/task1.png) có đúng một cột equipment, mặc định `[]`. Cả 3 phòng, 3 lịch và thời điểm hủy trong ca riêng giữ nguyên | Đạt |
| 2. API | Gọi POST, GET, PATCH rồi đối chiếu SQLite và `npm run show:bookings` | Tạo lịch với thiết bị đảo thứ tự, thiếu trường, mảng rỗng, cả ba tên. Thử dữ liệu sai rồi đổi giờ lịch có hai thiết bị | [Kết quả](evidence/task2.png) trả đúng thứ tự, từ chối tên sai với HTTP 400, giữ nguyên thiết bị sau đổi giờ | Đạt |

### Dữ liệu và API

- So sánh [trước nâng cấp](evidence/before.txt), [lần khởi động 1](evidence/start-1.txt) và [lần 2](evidence/start-2.txt). Hai kết quả sau giống nhau. Sau toàn bộ bài thử, kiểm lại `server/data.db` của dự án vẫn chỉ có ba lịch ban đầu.
- Trên bản thử tạm, POST với `["Micro","Máy chiếu"]` trả 201. GET trả `["Máy chiếu","Micro"]`. Bỏ trường hoặc gửi `[]` đều đọc lại được `[]`.
- Gửi `["Tivi"]`, `["Micro","Tivi"]`, chuỗi đơn hoặc `null` đều bị từ chối. So sánh [trước](evidence/before-invalid.txt) và [sau](evidence/after-invalid.txt) cho thấy cả 7 dòng trên bản thử giữ nguyên.
- Sau khi đổi từ 09:00–10:00 sang 11:00–12:00, [dòng 4 đã hủy và dòng 8 còn hiệu lực](evidence/rescheduled.txt) cùng có Máy chiếu và Micro. GET không còn trả dòng 4.

### Ba màn hình cũ

| Màn hình | Thao tác trên Chrome | Kết quả |
|---|---|---|
| [Phòng họp](evidence/rooms.png) | Mở danh sách, chọn Phòng Trúc | Hiện đủ Sen, Trúc, Mai và chuyển đúng phòng sang biểu mẫu |
| [Đặt phòng](evidence/booking.png) | Gửi biểu mẫu cũ trên bản thử, không có trường thiết bị | Hiện “Đã đặt phòng” |
| [Lịch của tôi](evidence/my-bookings.png) | Mở danh sách của Nam | Thấy lịch vừa đặt cùng Họp nhóm tuần và Demo cho khách. [Bản dự án](evidence/old-bookings.png) vẫn có đúng hai lịch của Nam. Lịch Phỏng vấn thuộc Hà |

Ảnh task 1 và 2 hiển thị kết quả do bộ kiểm thử ghi lại. Các ảnh màn hình ứng dụng được chụp trực tiếp trên Chrome.

## Chạy lại

Dùng Node.js 22.13 trở lên, Google Chrome và hai cổng trống 5190, 5191. Chạy trong thư mục chứa `package.json`.

```sh
npm ci
npm run build
npm test
```

Mặc định, bộ kiểm thử tạo dữ liệu tạm và lưu kết quả mới trong `test-results/`. Để mở ứng dụng, chạy `npm run server` và `npm run dev` trong hai cửa sổ riêng, sau đó vào http://localhost:5190. Chạy `npm run show:bookings` để xem dữ liệu. SQLite được tạo khi khởi động lần đầu theo quy ước `.gitignore` của dự án.

## Chờ chị Linh xác nhận

Nếu API nhận cùng một tên thiết bị nhiều lần, nên lưu một lần hay báo lỗi? Hiện API tạm lưu mỗi loại một lần. Đây là giả định triển khai, chưa có trong spec.
