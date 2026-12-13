# Design Spec v2: Pig Pixel — All-App Minimalist Glass · Phòng Noel 3D Isometric & Sprint 18 Ngày

**Ngày thiết kế:** 13/12/2026  
**Mục tiêu triển khai:** `c:\Users\TanPhat\Documents\CV_2027\ai-roadmap\pig-pixel-ai\`

---

## 1. Kiến Trúc Không Gian Xuyên Suốt (Persistent Cozy Rainy World)
Thay vì tách riêng trang đọc phẳng và chế độ Focus, **toàn bộ ứng dụng** vận hành trên 2 lớp hài hòa:

1. **Lớp Nền Sống Động Xuyên Suốt (`fixed inset-0 z-0`):**
   - Vừa mở trang đã bước ngay vào **PHÒNG NOEL 3D ISOMETRIC** (mặc định bật giao diện **Đêm Ấm**): ảnh cắt lớp 3D Isometric Pixel Art độ chi tiết cao (`public/assets/noel-study-bedroom-iso.png`, tỉ lệ `16:9` căn giữa trên nền đêm `#100C18`) + lớp Canvas 60 FPS khớp tọa độ (mưa xiên & chớp **clip chặt trong khung cửa sổ**, đèn dây Noel nhấp nháy, khói cacao ấm) + **Mascot Heo Con 32×32 nhiều frame** đội mũ Noel đi lại mượt theo trục chéo Isometric giữa **Bàn học ↔ Giường ngủ ↔ Cây thông ↔ Cửa sổ**.
   - Đổi nhanh cảnh nền bất cứ lúc nào ngay trên thanh Header kính: **`NOEL 3D`** · **`SÀI GÒN`** · **`NÚI RỪNG`**.
   - **Đồng bộ xuyên app tại `App.tsx`:** 1 bộ `RainAudioEngine` duy nhất (có `unlock()` cho iOS/Android) + 1 bộ **Pomodoro 25:00 / Nghỉ 5p** (`pig_pixel_sprint_pomodoros`).
   - **Nút `NGẮM PHÒNG` (Zen Scenery Mode):** Ẩn mượt bảng chữ để nhìn trọn phòng Noel + thanh mini điều khiển Heo Con + Pomodoro + thẻ nhắc task Sprint hôm nay.

2. **Lớp Giao Diện Minimalist Pixel Glass (`z-10`) cho MỌI Tab & Màn Hình:**
   - Góc vuông `0px` đặc trưng Pixel Art + `backdrop-blur-md`, viền mảnh `1px`, khoảng trắng rộng kiểu Notion/Linear.
   - **Cozy Night Glass *(mặc định)*:** Kính tím-đêm ấm `rgba(18, 12, 26, 0.74)`, viền `rgba(244, 143, 177, 0.28)`, chữ `#FCEEF3`.
   - **Frosted Milk-Pink Glass *(Light)*:** Kính hồng sữa `rgba(255, 248, 251, 0.86)`, viền `rgba(223, 176, 196, 0.72)`, chữ `#33202A`.

---

## 2. Cấu Trúc 3 Trụ Cột Nội Dung (`LÍ THUYẾT` · `THỰC HÀNH` · `PROJECT SPRINT`)
1. **`LÍ THUYẾT`** (`CurriculumView.tsx`): Sidebar mục lục cây Notion + cột đọc `max-w-3xl` trên nền kính mờ (82 Lessons Coursera).
2. **`THỰC HÀNH`** (`PracticeHubView.tsx`): 3 sub-tab gạch chân (`938 CÂU HỎI PHỎNG VẤN` · `10 CODING DRILLS` · `THAM KHẢO CAPSTONES`).
3. **`PROJECT SPRINT`** (`ProjectSprintView.tsx` — duy nhất Sprint 18 ngày từ `DATA_AI_5_PROJECT_PROPOSALS.md`):
   - Thanh điều khiển Sprint & Heo Con, Thanh Lịch Ngày (`13/12 → 04/01`, highlight hôm nay & mốc `25/12`), 5 Nhóm Checklist (`Việc 0 VNExtract`, `Dự án 1 FootyLab A/B/C + DoD`, `Dự án 2 VNDataKit-lite`, `Dự án 3 +Bonus ForecastFC-lite`, `Gói hồ sơ 30–31/12` + `Mẫu Bullet CV`), hộp **Cut line**, ô **Bằng chứng**, và **Nhật ký 3 dòng cuối ngày**.
