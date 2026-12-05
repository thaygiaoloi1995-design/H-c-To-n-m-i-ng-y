-- =====================================================================
-- HỌC TOÁN MỖI NGÀY · Sửa lỗi "permission denied for table problems"
-- Cấp quyền cho trang web (vai trò anon và authenticated) được dùng các bảng.
-- Row Level Security vẫn giữ nguyên: mỗi người chỉ thấy đúng phần của mình.
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- Đề bài: ai cũng được xem
grant select on public.problems to anon, authenticated;

-- Hồ sơ: người đã đăng nhập được xem, và chỉ được sửa họ tên
grant select on public.profiles to authenticated;
grant update (ho_ten) on public.profiles to authenticated;

-- Bài làm: người đã đăng nhập được xem và nộp (chỉ gửi đề nào và các bước)
grant select on public.submissions to authenticated;
grant insert (problem_id, cac_buoc) on public.submissions to authenticated;

-- Bảng đáp án problem_answers: cố ý KHÔNG cấp quyền nào cho trình duyệt
