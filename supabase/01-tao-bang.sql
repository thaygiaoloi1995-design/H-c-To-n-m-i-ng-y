-- =====================================================================
-- HỌC TOÁN MỖI NGÀY · Giai đoạn 2 · Tạo bảng và bật bảo mật
-- Dán toàn bộ file này vào Supabase > SQL Editor > New query > Run
-- =====================================================================


-- ---------- 1. BẢNG ĐỀ BÀI (ai cũng xem được) ----------
create table public.problems (
  id          bigint generated always as identity primary key,
  khoi_lop    smallint not null check (khoi_lop between 6 and 12),
  chu_de      text not null,
  de_bai      text not null,                       -- viết bằng LaTeX, công thức đặt trong $...$
  do_kho      smallint not null default 1 check (do_kho between 1 and 3),  -- 1 dễ, 2 vừa, 3 khó
  ngay_dang   date,                                -- ngày bài này là "Bài hôm nay"
  created_at  timestamptz not null default now()
);


-- ---------- 2. BẢNG ĐÁP ÁN (để riêng, trình duyệt KHÔNG đọc được) ----------
-- Tách riêng để học sinh không mở được đáp án bằng cách xem mã trang.
-- Sau này hàm chấm bài phía máy chủ (Giai đoạn 5) mới đọc bảng này.
create table public.problem_answers (
  problem_id    bigint primary key references public.problems(id) on delete cascade,
  dap_an        text not null,                     -- đáp án chuẩn (LaTeX)
  loi_giai_mau  text                               -- lời giải mẫu (LaTeX)
);


-- ---------- 3. BẢNG NGƯỜI DÙNG ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  ho_ten      text,
  vai_tro     text not null default 'hoc_sinh' check (vai_tro in ('hoc_sinh', 'giao_vien')),
  goi         text not null default 'mien_phi',    -- gói đang dùng
  created_at  timestamptz not null default now()
);

-- Tự tạo một dòng profiles mỗi khi có người đăng ký (dùng ở Giai đoạn 3)
create function public.tao_profile_moi()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, ho_ten)
  values (new.id, new.raw_user_meta_data ->> 'ho_ten');
  return new;
end;
$$;

create trigger khi_co_nguoi_dang_ky
  after insert on auth.users
  for each row execute function public.tao_profile_moi();


-- ---------- 4. BẢNG BÀI LÀM ----------
create table public.submissions (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  problem_id  bigint not null references public.problems(id) on delete cascade,
  cac_buoc    jsonb not null,                      -- danh sách các bước học sinh viết
  diem        numeric(4,2),                        -- điểm (máy chủ ghi)
  nhan_xet    jsonb,                               -- nhận xét từng bước (máy chủ ghi)
  created_at  timestamptz not null default now()
);


-- =====================================================================
-- BẢO MẬT: bật Row Level Security cho mọi bảng
-- Bảng nào bật RLS mà không có quy tắc thì không ai đọc/ghi được từ trình duyệt.
-- =====================================================================
alter table public.problems        enable row level security;
alter table public.problem_answers enable row level security;
alter table public.profiles        enable row level security;
alter table public.submissions     enable row level security;

-- Đề bài: ai cũng xem được, kể cả chưa đăng nhập
create policy "Ai cũng xem được đề bài"
  on public.problems for select
  to anon, authenticated
  using (true);

-- Đáp án: KHÔNG có quy tắc nào => trình duyệt không đọc được

-- Người dùng: chỉ xem và sửa hồ sơ của chính mình
create policy "Xem hồ sơ của mình"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Sửa hồ sơ của mình"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Chỉ cho tự sửa họ tên, không cho tự đổi vai trò hay gói học
revoke update on public.profiles from anon, authenticated;
grant update (ho_ten) on public.profiles to authenticated;

-- Bài làm: chỉ xem và nộp bài của chính mình
create policy "Xem bài làm của mình"
  on public.submissions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Nộp bài của mình"
  on public.submissions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Khi nộp chỉ được gửi đề nào và các bước, không được tự ghi điểm
revoke insert, update on public.submissions from anon, authenticated;
grant insert (problem_id, cac_buoc) on public.submissions to authenticated;
