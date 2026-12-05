-- =====================================================================
-- HỌC TOÁN MỖI NGÀY · Giai đoạn 2 · Nhập 5 đề mẫu
-- Chạy SAU file 01-tao-bang.sql. Mỗi đề là "Bài hôm nay" của một ngày,
-- bắt đầu từ hôm nay.
-- =====================================================================

with de_moi as (
  insert into public.problems (khoi_lop, chu_de, de_bai, do_kho, ngay_dang) values
    (9,  'Phương trình bậc hai', 'Giải phương trình $x^2 - 5x + 6 = 0$.',                                   1, current_date),
    (8,  'Hằng đẳng thức',       'Rút gọn biểu thức $A = (x-1)(x+1) + 1$.',                                 1, current_date + 1),
    (6,  'Phân số',              'Tính $\dfrac{2}{3} + \dfrac{1}{6}$.',                                     1, current_date + 2),
    (9,  'Căn bậc hai',          'Rút gọn $\sqrt{50} - \sqrt{18}$.',                                        2, current_date + 3),
    (9,  'Hệ phương trình',      'Giải hệ phương trình $\begin{cases} x + y = 5 \\ x - y = 1 \end{cases}$', 2, current_date + 4)
  returning id
),
thu_tu as (
  select id, row_number() over (order by id) as stt from de_moi
)
insert into public.problem_answers (problem_id, dap_an, loi_giai_mau)
select thu_tu.id, d.dap_an, d.loi_giai
from thu_tu
join (values
  (1, '$x = 2$ hoặc $x = 3$',
      '$\Delta = 25 - 24 = 1$, $\sqrt{\Delta} = 1$. Vậy $x_1 = \dfrac{5+1}{2} = 3$, $x_2 = \dfrac{5-1}{2} = 2$.'),
  (2, '$A = x^2$',
      '$A = x^2 - 1 + 1 = x^2$.'),
  (3, '$\dfrac{5}{6}$',
      '$\dfrac{2}{3} + \dfrac{1}{6} = \dfrac{4}{6} + \dfrac{1}{6} = \dfrac{5}{6}$.'),
  (4, '$2\sqrt{2}$',
      '$\sqrt{50} - \sqrt{18} = 5\sqrt{2} - 3\sqrt{2} = 2\sqrt{2}$.'),
  (5, '$x = 3,\ y = 2$',
      'Cộng hai phương trình: $2x = 6 \Rightarrow x = 3$. Thay vào: $y = 5 - 3 = 2$.')
) as d(stt, dap_an, loi_giai) using (stt);
