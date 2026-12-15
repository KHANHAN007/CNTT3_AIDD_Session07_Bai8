# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào |
|---|---|---|---|
| 1 | Chỉ lập docs/plans/equipment-request.md trong ex08/submission/HN-KS24-CNTT3_AIDD_Session07_Ex08 theo spec và AGENTS.md của bản sao. Ba task theo thứ tự dữ liệu, API gồm đổi giờ, màn hình. Mỗi task có cách kiểm, kết quả cần đạt và điều kiện chuyển bước. Ghi câu hỏi còn thiếu. Không sửa spec, chưa viết code, không commit. Báo khi xong. | [Plan](docs/plans/equipment-request.md) có 3 task và câu hỏi về tên lặp. | So với spec, xem dữ liệu thật, thêm ca có lịch đã hủy và ca trộn tên đúng với tên sai trước khi cho viết code. |
| 2 | Plan đã duyệt và bổ sung ca kiểm. Chỉ làm task 1 trong server/db.js của bản sao theo plan. Không chạy trên data.db chính, không làm task 2, không commit. Kiểm cú pháp và báo lại. | Thêm cột equipment mặc định `[]`, chỉ thêm nếu thiếu. | Chạy `npm run show:bookings` hai lần và `node tests/data.js --local`. [Từng trường cũ giữ nguyên](evidence/task1.txt). |
| 3 | Task 1 đã kiểm đạt, commit 84ef360. Chỉ làm task 2 trong server/index.js của bản sao theo plan. Nhận mảng tên hợp lệ, từ chối sai kiểu, trả đúng thứ tự, giữ khi đổi giờ. Với tên lặp tạm trả một lần và ghi nhận đây là giả định. Không sửa giao diện, không sửa spec, không commit. Kiểm cú pháp và báo lại. | API nhận, kiểm tra, trả và sao chép thiết bị khi đổi giờ. | Chạy `npm run build`, `npm test -- evidence --copy-data`, xem [kết quả API](evidence/task2.txt) và dữ liệu SQLite. Mở lại ba màn cũ bằng Chrome. |

## 2. Quyết định đã chốt

| Tình huống | Bạn chọn | Lý do |
|---|---|---|
| Dữ liệu thật chưa có lịch hủy | Tạo một ca riêng có thời điểm hủy trước khi nâng cấp | Kiểm đúng trường cần giữ mà không tác động lịch thật. |
| Giao diện cũ không gửi equipment | Mặc định mảng rỗng | Biểu mẫu cũ vẫn đặt phòng được. |
| Yêu cầu có cả Micro và Tivi | Từ chối cả yêu cầu và so sánh toàn bộ bảng | Không để phát sinh lịch có dữ liệu khác với yêu cầu. |
| Đã kiểm xong API | Dừng sau task 2 | Phạm vi lần này chỉ gồm hai task đầu. |

## 3. Một chỗ agent làm lệch, làm thiếu hoặc tự đoán

- Lệch gì: Plan đầu yêu cầu so sánh cả lịch đã hủy nhưng thiếu bước tạo lịch đã hủy khi dữ liệu mẫu chưa có.
- Phát hiện bằng cách nào: Đọc [kết quả trước nâng cấp](evidence/before.txt), cả ba dòng đều có `cancelled_at` bằng `null`.
- Đã xử lý và kiểm lại ra sao: Bổ sung ca riêng trước khi triển khai. Đặt thời điểm hủy cho lịch số 2 trên cấu trúc cũ, chạy nâng cấp hai lần và so sánh mọi trường. Cả hai lần đều giữ đúng thời điểm hủy.
