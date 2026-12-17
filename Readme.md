# 🎓 Hệ thống Quản lý Thi Trắc nghiệm & Lớp học Trực tuyến (MCQ Exam & Class Management)

Nền tảng tổ chức thi trắc nghiệm trực tuyến toàn diện, hỗ trợ công thức toán/hóa học (LaTeX/KaTeX), nhập/xuất dữ liệu hàng loạt qua Excel/CSV và phân quyền chặt chẽ cho 3 vai trò: **Quản trị viên (Admin)**, **Giáo viên (Teacher)** và **Học sinh (Student)**.

## 📋 Mục lục

1. [Kiến trúc & Công nghệ](#-kiến-trúc--công-nghệ)
2. [Cài đặt & Khởi chạy nhanh](#-cài-đặt--khởi-chạy-nhanh)
3. [Tài khoản Demo & Dữ liệu mẫu](#-tài-khoản-demo--dữ-liệu-mẫu)
4. [Danh sách kiểm thử chức năng (QA Checklist)](#-danh-sách-kiểm-thử-chức-năng-qa-checklist)

## 🛠️ Kiến trúc & Công nghệ

Hệ thống hoạt động theo mô hình Client–Server tách biệt, yêu cầu khởi chạy song song Backend và Frontend trên 2 cửa sổ Terminal:

* **Backend (API Server):
  * **Thư mục:** `backend/`
  * **Cổng mặc định:** `5001`
  * **Công nghệ chính:** Node.js, Express, MongoDB (Mongoose), JWT
* **Frontend (Web Client):**
  * **Thư mục:** `frontend/`
  * **Cổng mặc định:** `5173`
  * **Công nghệ chính:** React, Vite, KaTeX (hiển thị công thức)
* **Dữ liệu mẫu:**
  * **Thư mục:** `data/`
  * **Nội dung:** Các tệp mẫu `.xlsx`, `.csv` phục vụ import/export

## 🚀 Cài đặt & Khởi chạy nhanh

### Bước 1: Thiết lập biến môi trường (`backend/.env`)

Sao chép tệp mẫu `backend/.env.example` thành tệp `backend/.env` và cập nhật các thông số cấu hình:

```env
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/mcq_db?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_secret_key
NODE_ENV=development
```

> **Lưu ý quan trọng:**
> * Nếu sử dụng **MongoDB Atlas**, hãy thay thế `MONGODB_URI` bằng chuỗi kết nối `mongodb+srv://...` thực tế của nhóm.
> * Tuyệt đối giữ bảo mật `JWT_SECRET` và không đẩy tệp `.env` chứa thông tin thật lên kho lưu trữ công khai.

### Bước 2: Khởi động Backend (Terminal 1)

Mở cửa sổ Terminal thứ nhất tại thư mục gốc dự án và chạy lần lượt:

```bash
cd backend
npm install
npm run dev
```

*(Mẹo trên Windows PowerShell: Nếu gặp lỗi chặn chạy script `.ps1`, hãy dùng `npm.cmd` thay cho `npm`, ví dụ `npm.cmd install` và `npm.cmd run dev`. Nếu gặp xung đột phiên bản gói, thêm cờ `--legacy-peer-deps`.)*

### Bước 3: Tạo dữ liệu mẫu (Tùy chọn)

Tại Terminal đang đứng ở thư mục `backend/`, chạy lệnh sau để khởi tạo tự động cơ sở dữ liệu mẫu:

```bash
npm run seed
```

### Bước 4: Khởi động Frontend (Terminal 2)

Mở thêm một cửa sổ Terminal thứ hai (giữ nguyên Terminal 1 đang chạy Backend) và thực hiện:

```bash
cd frontend
npm install
npm run dev
```

Sau khi khởi động thành công, truy cập địa chỉ hiển thị trên Terminal (thường là `http://localhost:5173`) trên trình duyệt.

## 🔑 Tài khoản Demo & Dữ liệu mẫu

Sau khi chạy lệnh `npm run seed`, hệ thống sẽ tự động tạo sẵn **3 kỳ thi mẫu** với đầy đủ các trạng thái (**Sắp diễn ra - Upcoming**, **Đang diễn ra - Ongoing**, **Đã kết thúc - Finished**) cùng bộ tài khoản kiểm thử dưới đây (mật khẩu dùng chung: **`123`**):

* **Admin:** `admin@test.com` — Mật khẩu: `123`
  * *Phạm vi quyền hạn:* Quản lý người dùng, phân quyền, quản trị ngân hàng đề & xem Audit Log.
* **Teacher:** `teacher@test.com` — Mật khẩu: `123`
  * *Phạm vi quyền hạn:* Tạo lớp học, quản lý ngân hàng câu hỏi, tổ chức kỳ thi & xuất bảng điểm.
* **Student:** `student@test.com` — Mật khẩu: `123`
  * *Phạm vi quyền hạn:* Tham gia lớp bằng mã code, làm bài thi trực tuyến & xem lại kết quả.

## 🧪 Danh sách kiểm thử chức năng (QA Checklist)

### 1. Xác thực & Phân quyền (Authentication)

* [ ] Đăng ký mới tài khoản **Student** và **Teacher** thành công qua giao diện và API.
* [ ] Đăng nhập kiểm tra điều hướng đúng không gian làm việc của từng vai trò: **Admin**, **Teacher**, **Student**.

### 2. Phân hệ Giáo viên (Teacher)

* [ ] **Quản lý lớp học:** Tạo lớp mới, sinh mã tham gia (*Join Code*), thêm học sinh thủ công hoặc **Import danh sách từ tệp Excel**.
* [ ] **Ngân hàng câu hỏi:** Soạn câu hỏi mới (hỗ trợ công thức LaTeX) hoặc **Import hàng loạt từ CSV / XLSX**; kiểm tra ràng buộc đồng nhất môn học và khối lớp.
* [ ] **Tổ chức kỳ thi:** Tạo đề thi từ ngân hàng câu hỏi (kiểm tra tự động điền thông tin môn/khối), gán cho lớp học cụ thể, cài đặt thời gian làm bài và đảo ngẫu nhiên câu hỏi.
* [ ] **Thống kê & Xuất điểm:** Xem lịch sử các kỳ thi đã tổ chức, tra cứu bảng điểm chi tiết và xuất báo cáo định dạng **CSV / Excel**.

### 3. Phân hệ Học sinh (Student)

* [ ] **Gia nhập lớp học:** Nhập mã *Join Code* do giáo viên cung cấp để tham gia lớp và nhận danh sách bài thi.
* [ ] **Tham gia làm bài:** Làm bài thi đang diễn ra, chọn đáp án, nộp bài chủ động và kiểm tra cơ chế **tự động thu bài** khi hết thời gian đếm ngược.
* [ ] **Tra cứu kết quả:** Xem lại lịch sử thi, điểm số và chi tiết đáp án đúng/sai từng câu (*Review*).
* [ ] **Kiểm soát trạng thái:** Đảm bảo hệ thống ẩn/khóa bài thi khi chưa tới giờ mở đề và hiển thị đúng trạng thái *"Đã hoàn thành"* sau khi nộp bài.

### 4. Phân hệ Quản trị viên (Admin)

* [ ] **Quản lý tài khoản:** Tạo, chỉnh sửa, xóa tài khoản Student/Teacher và thay đổi vai trò (*Role*) người dùng.
* [ ] **Cấp tài khoản hàng loạt:** Kéo thả tệp Excel mẫu (`mau_import_tai_khoan.xlsx`) để đăng ký đồng loạt nhiều tài khoản.
* [ ] **Nhật ký hệ thống (Audit Log):** Kiểm tra tính chính xác của log khi phát sinh các thao tác quan trọng (đăng xuất, tạo/xóa câu hỏi, tạo/xóa kỳ thi...).

### 5. Toàn vẹn dữ liệu khởi tạo (Seed Data)

* [ ] Chạy `npm run seed` và xác nhận dữ liệu mẫu hiển thị đủ 3 trạng thái kỳ thi: **Upcoming** (Sắp diễn ra), **Ongoing** (Đang diễn ra) và **Finished** (Đã kết thúc).