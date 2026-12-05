-- =====================================================================
-- HỌC TOÁN MỖI NGÀY · Giai đoạn 5 · Cấp quyền cho máy chủ chấm bài
-- Hàm chấm bài trên Netlify dùng vai trò service_role (khóa secret).
-- Vai trò này bỏ qua Row Level Security nhưng vẫn cần được cấp quyền dùng bảng.
-- Chạy trong Supabase > SQL Editor > New query > Run (chỉ chạy một lần)
-- =====================================================================

grant usage on schema public to service_role;

grant select on public.problems        to service_role;
grant select on public.problem_answers to service_role;   -- chỉ máy chủ được đọc đáp án
grant select on public.profiles        to service_role;
grant select, update on public.submissions to service_role;  -- ghi điểm và nhận xét
