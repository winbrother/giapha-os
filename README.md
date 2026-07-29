# Gia Phả OS (GiaPha-OS)

Ứng dụng sơ đồ và quản lý gia phả dòng họ hiện đại, riêng tư và dễ sử dụng.

---

## Tính năng nổi bật

- **Sơ đồ cây gia phả tương tác:** Trực quan hóa cây gia phả với nhiều góc nhìn (Thế hệ, Tâm đồ / Bubble map, Danh sách).
- **Tính toán mối quan hệ:** Tự động tính xưng hô, quan hệ họ hàng giữa 2 thành viên bất kỳ.
- **Tính toán thế hệ & thứ bậc:** Tự động xác định số đời và thứ tự sinh dựa trên cây quan hệ.
- **Sự kiện & Ngày giỗ:** Tự động tính toán ngày giỗ Âm lịch / Dương lịch.
- **Bộ nhớ Ảnh gia đình:** Lưu trữ hình ảnh và tư liệu dòng họ.
- **Xuất / Nhập dữ liệu:** Hỗ trợ xuất/nhập định dạng JSON và GEDCOM chuẩn gia phả quốc tế.

---

## Cài đặt và Chạy dự án (Docker Compose)

Chỉ cần 1 lệnh duy nhất với **Docker Compose** là bạn đã có thể khởi chạy ứng dụng:

```bash
docker compose up -d --build
```

- **Web UI:** `http://localhost:8080` (hoặc `http://localhost` qua Nginx reverse proxy)
- **PostgREST API:** `http://localhost:3000`

---

## Khởi tạo Database Schema

Khi chạy lần đầu, hãy nạp schema cơ sở dữ liệu PostgreSQL:

```bash
psql "postgres://admin:AebcChayVai9x@postgres.adamas-hotel.com:5432/giapha" -f docs/schema.sql
```

*(Tùy chọn)* Nạp dữ liệu mẫu 4 thế hệ để thử nghiệm:

```bash
psql "postgres://admin:AebcChayVai9x@postgres.adamas-hotel.com:5432/giapha" -f docs/seed.sql
```

Sau khi nạp schema, khởi động lại service `postgrest` để cập nhật cache:

```bash
docker compose restart postgrest
```

---

## Tuyên bố từ chối trách nhiệm & Quyền riêng tư

> **Dự án này chỉ cung cấp mã nguồn (source code). Không có bất kỳ dữ liệu cá nhân nào được thu thập hay lưu trữ bởi tác giả.**

- **Tự lưu trữ hoàn toàn (Self-hosted):** Toàn bộ dữ liệu gia phả được lưu trữ trong cơ sở dữ liệu PostgreSQL của chính bạn. Tác giả dự án không có quyền truy cập vào database đó.
- **Không thu thập dữ liệu:** Không có analytics, tracking hay telemetry.
- **Bạn kiểm soát dữ liệu:** Dữ liệu hoàn toàn nằm trong cơ sở dữ liệu PostgreSQL do bạn quản lý.

---

## Giấy phép (License)

Dự án được phân phối dưới giấy phép MIT.
