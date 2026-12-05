// =====================================================================
// HỌC TOÁN MỖI NGÀY · Kết nối Supabase dùng chung cho mọi trang
// Chỉ cần dán khóa ở ĐÚNG MỘT CHỖ này.
// Dùng khóa anon / publishable. KHÔNG BAO GIỜ dán khóa service_role / secret.
// =====================================================================
const SUPABASE_URL = 'https://cwpntljdxrwhbhrocblj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KLRugTinIfakAUxMVYYTrQ_yk51wp07';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Địa chỉ thư mục chứa trang web, ví dụ http://127.0.0.1:5500/
// hoặc https://ten-site.netlify.app/ (dùng cho link trong email)
function diaChiGoc() {
  return location.origin + location.pathname.replace(/[^/]*$/, '');
}

// Dịch các thông báo lỗi thường gặp của Supabase sang tiếng Việt
function dichLoi(loi) {
  const m = (loi && loi.message ? loi.message : String(loi)).toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (m.includes('email not confirmed')) return 'Bạn chưa xác nhận email. Hãy mở hộp thư và bấm vào link xác nhận.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Email này đã được đăng ký. Hãy chuyển sang Đăng nhập.';
  if (m.includes('not authorized')) return 'Supabase chưa được phép gửi email tới địa chỉ này (xem hướng dẫn Giai đoạn 3, bước 1).';
  if (m.includes('rate limit')) return 'Đã gửi quá nhiều email trong thời gian ngắn. Vui lòng thử lại sau ít phút.';
  if (m.includes('password should be') || m.includes('at least 6')) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  if (m.includes('same as the old') || m.includes('different from the old')) return 'Mật khẩu mới phải khác mật khẩu cũ.';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return 'Địa chỉ email không hợp lệ.';
  if (m.includes('invalid api key')) return 'Khóa Supabase trong js/ket-noi.js chưa đúng. Hãy copy lại khóa anon / publishable.';
  if (m.includes('failed to fetch')) return 'Không kết nối được máy chủ. Kiểm tra mạng hoặc khóa Supabase trong js/ket-noi.js.';
  return 'Có lỗi: ' + (loi && loi.message ? loi.message : loi);
}

// Hiện thông báo vào một ô; loai = 'ok' | 'loi' | 'tin'
function thongBao(idO, noiDung, loai = 'tin') {
  const o = document.getElementById(idO);
  o.className = 'msg ' + loai;
  o.textContent = noiDung;
  o.hidden = !noiDung;
}

// Nhắc nếu quên dán khóa: hiện một dải đỏ trên đầu trang
if (SUPABASE_KEY.startsWith('DAN_KHOA')) {
  window.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div');
    d.textContent = '⚠️ Chưa dán khóa Supabase vào file js/ket-noi.js';
    d.style.cssText = 'background:#B42318;color:#fff;padding:10px;text-align:center;font-weight:600';
    document.body.prepend(d);
  });
}
