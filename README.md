# 🧼 SurgicalClean AI

Hệ thống AI đánh giá kỹ thuật rửa tay vô khuẩn trước phẫu thuật theo chuẩn WHO.

## Tính năng

- 📷 **Camera AI thời gian thực** — MediaPipe Hands nhận diện 21 điểm landmark
- 🎯 **Chấm điểm tự động** — Thang điểm 10, đánh giá 4 tiêu chí
- 🎬 **Replay phân tích** — Xem lại đoạn sai với animation tái dựng (như VAR bóng đá)
- ✏️ **Hình vẽ phân tích** — Overlay vùng bỏ sót, vòng cung góc xoay
- 📊 **Heatmap & Timeline** — Phân tích chuyên sâu từng bước

## 8 Bước rửa tay WHO

| Bước | Tên | Thời gian |
|------|-----|-----------|
| 1 | Làm ướt & xà phòng | 5s |
| 2 | Lòng bàn tay | 8s |
| 3 | Mu bàn tay | 8s |
| 4 | Kẽ ngón tay | 8s |
| 5 | Mu ngón tay | 8s |
| 6 | Ngón cái (xoay 360°) | 10s |
| 7 | Đầu ngón tay | 8s |
| 8 | Rửa sạch & lau khô | 6s |

## Cách chạy

```bash
# Chạy local server
python3 -m http.server 3000
# Mở http://localhost:3000/demo/app.html
```

> **Yêu cầu:** Chrome hoặc Edge (hỗ trợ MediaPipe + WebRTC)

## Stack công nghệ

- **AI:** MediaPipe Hands (Google)
- **Frontend:** HTML5 + Canvas API + WebRTC
- **Recording:** MediaRecorder API
- **100% offline** — không gửi dữ liệu ra ngoài

## Tiêu chí chấm điểm

| Tiêu chí | Trọng số |
|----------|----------|
| Kỹ thuật chà | 25% |
| Thời gian mỗi bước | 25% |
| Diện tích phủ | 25% |
| Trình tự bước | 25% |
