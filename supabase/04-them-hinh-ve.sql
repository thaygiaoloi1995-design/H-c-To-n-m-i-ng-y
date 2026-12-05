-- =====================================================================
-- HỌC TOÁN MỖI NGÀY · Giai đoạn 4 · Thêm cột lưu lệnh vẽ hình vào bài làm
-- Chạy trong Supabase > SQL Editor > New query > Run (chỉ chạy một lần)
-- =====================================================================

-- Lưu nguyên các dòng lệnh vẽ (trang web tự vẽ lại hình từ lệnh)
alter table public.submissions
  add column if not exists hinh_ve text;

-- Giới hạn độ dài để tránh dữ liệu rác (tối đa 3000 ký tự)
alter table public.submissions
  add constraint hinh_ve_toi_da check (hinh_ve is null or char_length(hinh_ve) <= 3000);

-- Cho phép học sinh gửi kèm hình khi nộp bài
grant insert (problem_id, cac_buoc, hinh_ve) on public.submissions to authenticated;
