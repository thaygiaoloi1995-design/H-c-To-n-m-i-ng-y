// =====================================================================
// HỌC TOÁN MỖI NGÀY · Bộ vẽ hình từ lệnh chữ (không cần thư viện ngoài)
// Cách dùng:  const kq = VeHinh.ve('tamgiac ABC\nduongcao AH BC');
//             kq.svg  -> chuỗi <svg> để gắn vào trang
//             kq.loi  -> danh sách lỗi theo dòng (nếu có)
// Xem danh sách lệnh trong VeHinh.HUONG_DAN
// =====================================================================
const VeHinh = (() => {
  const MAU = {
    den: '#2B1D16', do: '#E5383B', xanh: '#1F7AE0', cam: '#FF7A1A',
    tim: '#8E44AD', luc: '#16A34A', xam: '#8A817C', hong: '#FF4F81'
  };

  // ---------------- Tiện ích chung ----------------
  const boDau = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const cong = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const tru = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const nhan = (a, k) => ({ x: a.x * k, y: a.y * k });
  const dai = (a) => Math.hypot(a.x, a.y);
  const kc = (a, b) => dai(tru(a, b));
  const donVi = (a) => { const l = dai(a) || 1; return { x: a.x / l, y: a.y / l }; };
  const tichVoHuong = (a, b) => a.x * b.x + a.y * b.y;

  function docSo(s) {
    s = String(s).trim().replace(',', '.');
    if (/^-?\d*\.?\d+\/\d*\.?\d+$/.test(s)) {
      const [a, b] = s.split('/');
      return parseFloat(a) / parseFloat(b);
    }
    const v = Number(s);
    if (s === '' || !isFinite(v)) throw new Error(`"${s}" không phải là số`);
    return v;
  }

  function docToaDo(s) {
    const phan = s.includes(';') ? s.split(';') : s.split(',');
    if (phan.length !== 2) throw new Error('tọa độ phải viết dạng (x;y), ví dụ A(1;2)');
    return { x: docSo(phan[0]), y: docSo(phan[1]) };
  }

  function tachTen(chuoi) {
    const ds = chuoi.match(/[A-Z][0-9]*'*/g);
    if (!ds || ds.join('') !== chuoi) {
      throw new Error(`"${chuoi}" không phải tên điểm (dùng chữ IN HOA, ví dụ ABC, A'B', M1)`);
    }
    return ds;
  }

  // Chân đường vuông góc từ P xuống đường thẳng AB
  function chanVuongGoc(P, A, B) {
    const d = tru(B, A);
    const t = tichVoHuong(tru(P, A), d) / (tichVoHuong(d, d) || 1);
    return cong(A, nhan(d, t));
  }

  // Giao điểm 2 đường thẳng AB và CD
  function giaoDiem(A, B, C, D) {
    const r = tru(B, A), s = tru(D, C);
    const mau = r.x * s.y - r.y * s.x;
    if (Math.abs(mau) < 1e-9) throw new Error('hai đường thẳng song song, không có giao điểm');
    const t = ((C.x - A.x) * s.y - (C.y - A.y) * s.x) / mau;
    return cong(A, nhan(r, t));
  }

  function tamNgoaiTiep(A, B, C) {
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    if (Math.abs(d) < 1e-9) throw new Error('ba điểm thẳng hàng, không có đường tròn ngoại tiếp');
    const a2 = A.x ** 2 + A.y ** 2, b2 = B.x ** 2 + B.y ** 2, c2 = C.x ** 2 + C.y ** 2;
    return {
      x: (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d,
      y: (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d
    };
  }

  function tamNoiTiep(A, B, C) {
    const a = kc(B, C), b = kc(A, C), c = kc(A, B), p = a + b + c;
    const tam = { x: (a * A.x + b * B.x + c * C.x) / p, y: (a * A.y + b * B.y + c * C.y) / p };
    const dienTich = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
    return { tam, r: (2 * dienTich) / p };
  }


  // ---------------- Số đo ----------------
  // "5", "5cm", "2,5 cm", "60", "60°", "60do" -> { v: số, nhan: chữ hiển thị }
  function docSoDo(chuoi, laGoc) {
    const m = String(chuoi).trim().match(/^(-?[\d.,]+(?:\/[\d.,]+)?)\s*(.*)$/);
    if (!m) throw new Error(`"${chuoi}" không phải số đo`);
    const v = docSo(m[1]);
    let donVi = boDau(m[2]).toLowerCase().replace(/^o$/, '°');
    if (laGoc) { if (!(v > 0 && v < 180)) throw new Error('số đo góc phải từ 0° đến 180°'); donVi = '°'; }
    else if (!(v > 0)) throw new Error('độ dài phải lớn hơn 0');
    const so = m[1].replace('.', ',');
    return { v, nhan: laGoc ? so + '°' : (donVi ? so + ' ' + donVi : so) };
  }

  // Tách các mục dạng AB=5, A=60 trong dòng lệnh
  function layCacSoDo(tu) {
    const ds = [];
    tu.forEach(t => {
      const m = t.match(/^((?:[A-Z][0-9]*'*){1,2})=(.+)$/);
      if (!m) return;
      const ten = m[1].match(/[A-Z][0-9]*'*/g);
      ds.push({ ten, laGoc: ten.length === 1, ...docSoDo(m[2], ten.length === 1) });
    });
    return ds;
  }

  // Giải tam giác từ số đo. s = {a, b, c} (a = BC đối diện A...), g = {A, B, C} theo độ
  function giaiTamGiac(s, g) {
    const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
    const canh = { A: 'a', B: 'b', C: 'c' };
    for (let lap = 0; lap < 4; lap++) {
      const gocBiet = ['A', 'B', 'C'].filter(k => g[k] != null);
      if (gocBiet.length === 2) {
        const con = ['A', 'B', 'C'].find(k => g[k] == null);
        g[con] = 180 - g[gocBiet[0]] - g[gocBiet[1]];
        if (g[con] <= 0) throw new Error('tổng hai góc đã cho phải nhỏ hơn 180°');
      }
      const canhBiet = ['a', 'b', 'c'].filter(k => s[k] != null);
      if (canhBiet.length === 3) break;
      // Hai cạnh và góc xen giữa
      for (const X of ['A', 'B', 'C']) {
        const x = canh[X], [y, z] = ['a', 'b', 'c'].filter(k => k !== x);
        if (s[x] == null && s[y] != null && s[z] != null && g[X] != null) {
          s[x] = Math.sqrt(s[y] ** 2 + s[z] ** 2 - 2 * s[y] * s[z] * Math.cos(rad(g[X])));
        }
      }
      // Đủ 3 góc và một cạnh: định lý sin
      if (['A', 'B', 'C'].every(k => g[k] != null)) {
        const X = ['A', 'B', 'C'].find(k => s[canh[k]] != null);
        if (X) {
          const tiLe = s[canh[X]] / Math.sin(rad(g[X]));
          ['A', 'B', 'C'].forEach(k => { if (s[canh[k]] == null) s[canh[k]] = tiLe * Math.sin(rad(g[k])); });
        } else if (lap === 3) {
          // Chỉ có góc: tự chọn cạnh đối diện góc A dài 5 để vẽ đúng hình dạng
          s.a = 5;
        }
      }
      // Hai cạnh và một góc không xen giữa
      for (const X of ['A', 'B', 'C']) {
        const x = canh[X];
        if (g[X] == null || s[x] == null) continue;
        for (const Y of ['A', 'B', 'C']) {
          const y = canh[Y];
          if (Y === X || g[Y] != null || s[y] == null) continue;
          const sinY = s[y] * Math.sin(rad(g[X])) / s[x];
          if (sinY > 1 + 1e-9) throw new Error('các số đo này không tạo thành tam giác');
          g[Y] = deg(Math.asin(Math.min(1, sinY)));
        }
      }
    }
    const { a, b, c } = s;
    if ([a, b, c].some(v => v == null)) {
      throw new Error('chưa đủ số đo. Cần 3 dữ kiện, ví dụ: AB=5 AC=4 A=60  hoặc  AB=5 BC=6 CA=7');
    }
    if (a + b <= c + 1e-9 || a + c <= b + 1e-9 || b + c <= a + 1e-9) {
      throw new Error('ba độ dài này không tạo thành tam giác (tổng hai cạnh phải lớn hơn cạnh còn lại)');
    }
    const cosB = (a * a + c * c - b * b) / (2 * a * c);
    const sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
    return { A: { x: c * cosB, y: c * sinB }, B: { x: 0, y: 0 }, C: { x: a, y: 0 } };
  }

  const xoay = (v, doQuay) => {
    const r = doQuay * Math.PI / 180;
    return { x: v.x * Math.cos(r) - v.y * Math.sin(r), y: v.x * Math.sin(r) + v.y * Math.cos(r) };
  };

  // ---------------- Hình mẫu tự đặt điểm ----------------
  function mauTamGiac(kieu, dinh) {
    // kieu: 'thuong' | 'vuong' | 'can' | 'deu'; dinh: chỉ số đỉnh đặc biệt (0,1,2)
    let toaDo;
    if (kieu === 'vuong') toaDo = [{ x: 0, y: 0 }, { x: 0, y: 3 }, { x: 4, y: 0 }];
    else if (kieu === 'can') toaDo = [{ x: 2, y: 3.6 }, { x: 0, y: 0 }, { x: 4, y: 0 }];
    else if (kieu === 'deu') toaDo = [{ x: 2, y: 2 * Math.sqrt(3) }, { x: 0, y: 0 }, { x: 4, y: 0 }];
    else return [{ x: 1.3, y: 3.4 }, { x: 0, y: 0 }, { x: 4.8, y: 0 }];
    // Đưa đỉnh đặc biệt vào đúng vị trí số 0 của mẫu
    const kq = [null, null, null];
    kq[dinh] = toaDo[0];
    const khac = [0, 1, 2].filter(i => i !== dinh);
    kq[khac[0]] = toaDo[1];
    kq[khac[1]] = toaDo[2];
    return kq;
  }

  const MAU_TU_GIAC = {
    // A trên trái, B trên phải, C dưới phải, D dưới trái
    tugiac: [{ x: 0.6, y: 3 }, { x: 4.2, y: 3.5 }, { x: 5, y: 0 }, { x: 0, y: 0.3 }],
    hinhvuong: [{ x: 0, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 0 }, { x: 0, y: 0 }],
    hinhchunhat: [{ x: 0, y: 3 }, { x: 5, y: 3 }, { x: 5, y: 0 }, { x: 0, y: 0 }],
    hinhbinhhanh: [{ x: 1.3, y: 3 }, { x: 5.3, y: 3 }, { x: 4, y: 0 }, { x: 0, y: 0 }],
    hinhthoi: [{ x: 2.5, y: 4 }, { x: 5, y: 2 }, { x: 2.5, y: 0 }, { x: 0, y: 2 }],
    hinhthang: [{ x: 1, y: 3 }, { x: 3.6, y: 3 }, { x: 5, y: 0 }, { x: 0, y: 0 }]
  };

  // ---------------- Đồ thị hàm số ----------------
  function taoHam(bieuThuc) {
    let e = bieuThuc.replace(/^\s*y\s*=/i, '').replace(/\s+/g, '').toLowerCase().replace(/,/g, '.');
    if (!e) throw new Error('thiếu biểu thức, ví dụ: dothi y = x^2 - 2x');
    const MAU_TU = /(sqrt|can|sin|cos|tan|abs|log|ln|exp|pi|x|\d+\.?\d*|\.\d+|[+\-*/^()])/g;
    const tu = e.match(MAU_TU) || [];
    if (tu.join('') !== e) throw new Error(`không hiểu biểu thức "${bieuThuc}" (chỉ dùng x, số, + - * / ^ ( ), sin cos tan sqrt abs log ln)`);
    const HAM = { sqrt: 'Math.sqrt', can: 'Math.sqrt', sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', abs: 'Math.abs', log: 'Math.log10', ln: 'Math.log', exp: 'Math.exp' };
    let js = '';
    let truoc = null; // loại từ trước: 'so' | 'dong' | 'phep' | 'ham' | 'mo'
    for (const t of tu) {
      let loai, ma;
      if (HAM[t]) { loai = 'ham'; ma = HAM[t]; }
      else if (t === 'pi') { loai = 'so'; ma = 'Math.PI'; }
      else if (t === 'x') { loai = 'so'; ma = 'x'; }
      else if (/[\d.]/.test(t[0])) { loai = 'so'; ma = t; }
      else if (t === '(') { loai = 'mo'; ma = '('; }
      else if (t === ')') { loai = 'dong'; ma = ')'; }
      else if (t === '^') { loai = 'phep'; ma = '**'; }
      else if (t === '-' && (truoc === null || truoc === 'phep' || truoc === 'mo')) { loai = 'phep'; ma = '(-1)*'; }
      else { loai = 'phep'; ma = t; }
      // Phép nhân ngầm: 2x, 3(x+1), (x+1)(x-1), 2sin(x)
      if ((truoc === 'so' || truoc === 'dong') && (loai === 'so' || loai === 'ham' || loai === 'mo')) js += '*';
      js += ma;
      truoc = loai;
    }
    let f;
    try { f = new Function('x', '"use strict"; return (' + js + ');'); f(1); }
    catch (_) { throw new Error(`biểu thức "${bieuThuc}" viết chưa đúng`); }
    return f;
  }

  // ---------------- Đọc lệnh ----------------
  const LENH = [
    'diem', 'doan', 'netdut', 'vecto', 'duongthang', 'tia', 'tamgiac', 'tugiac', 'dagiac',
    'hinhvuong', 'hinhchunhat', 'hinhbinhhanh', 'hinhthoi', 'hinhthang',
    'trungdiem', 'duongcao', 'trungtuyen', 'phangiac', 'giao', 'duongtron',
    'goc', 'gocvuong', 'bang', 'sodo', 'mau', 'truc', 'dothi'
  ];

  function ve(vanBan) {
    const diem = {};          // tên -> {x, y}
    const thuTuDiem = [];
    const net = [];           // các nét vẽ theo thứ tự
    const loi = [];
    let mau = MAU.den;
    let nhomBang = 0, nhomGoc = 0;
    let coTruc = false, coLuoi = false;
    const doThi = [];

    const datDiem = (ten, p) => {
      if (!(ten in diem)) thuTuDiem.push(ten);
      diem[ten] = p;
    };
    const lay = (ten) => {
      if (!(ten in diem)) throw new Error(`chưa có điểm ${ten} (khai báo trước bằng: diem ${ten}(x;y))`);
      return diem[ten];
    };
    const coDu = (ds) => ds.every(t => t in diem);

    const dong = String(vanBan || '').split('\n');
    dong.forEach((dongGoc, i) => {
      const soDong = i + 1;
      let s = dongGoc.trim();
      if (!s || s.startsWith('#') || s.startsWith('//')) return;
      try {
        // Đọc toàn bộ tọa độ trước: A(1;2) -> giữ nguyên trong token
        s = s.replace(/\s*=\s*/g, '=').replace(/(\d)\s+(cm|mm|dm|m|km|°|độ|do)\b/gi, '$1$2');
        let tu = s.split(/\s+/);
        // Từ khóa có thể viết liền hoặc cách: "tam giac", "duong tron", có dấu cũng được
        let lenh = null;
        for (let n = 3; n >= 1; n--) {
          const thu = boDau(tu.slice(0, n).join('')).toLowerCase();
          if (LENH.includes(thu)) { lenh = thu; tu = tu.slice(n); break; }
        }
        if (!lenh) throw new Error(`không hiểu lệnh "${tu[0]}"`);

        // Cờ nét đứt ở cuối dòng
        let netDut = lenh === 'netdut';
        tu = tu.filter(t => {
          if (boDau(t).toLowerCase() === 'netdut') { netDut = true; return false; }
          return true;
        });
        // Gộp từ phụ viết cách: "ngoai tiep" -> "ngoaitiep", "noi tiep", "duong kinh"
        for (let k = 0; k + 1 < tu.length; k++) {
          const ghep = boDau(tu[k] + tu[k + 1]).toLowerCase();
          if (['ngoaitiep', 'noitiep', 'duongkinh'].includes(ghep)) tu.splice(k, 2, ghep);
        }
        const thuong = tu.map(t => boDau(t).toLowerCase());
        const ve1 = (loai, duLieu) => net.push({ loai, mau, netDut, ...duLieu });

        switch (lenh) {
          case 'diem': {
            // diem A(1;2)  |  diem E tren AB [ti_le]
            const m = s.match(/([A-Z][0-9]*'*)\s*\(([^)]*)\)/);
            if (m) { datDiem(m[1], docToaDo(m[2])); break; }
            if (thuong[1] === 'tren' && tu[2]) {
              const [A, B] = tachTen(tu[2]);
              const t = tu[3] ? docSo(tu[3]) : 0.4;
              datDiem(tachTen(tu[0])[0], cong(lay(A), nhan(tru(lay(B), lay(A)), t)));
              break;
            }
            throw new Error('viết dạng: diem A(1;2)  hoặc  diem E tren AB');
          }
          case 'doan': case 'netdut': case 'vecto': {
            if (!tu.length) throw new Error('thiếu tên đoạn, ví dụ: doan AB');
            // doan AB=5 [huong=30]: dựng B cách A đúng 5 đơn vị và ghi số đo
            const iHuong = thuong.findIndex(t => t.startsWith('huong'));
            let huong = 0;
            if (iHuong >= 0) {
              const vh = thuong[iHuong].includes('=') ? thuong[iHuong].split('=')[1] : thuong[iHuong + 1];
              huong = docSo(String(vh).replace(/°|do$/g, ''));
              tu.splice(iHuong, thuong[iHuong].includes('=') ? 1 : 2);
            }
            let coSoDo = false;
            layCacSoDo(tu).forEach(m => {
              if (m.laGoc || m.ten.length !== 2) throw new Error('viết độ dài dạng: doan AB=5');
              const [A, B] = m.ten;
              if (!(A in diem) && !(B in diem)) datDiem(A, { x: 0, y: 0 });
              if (!(B in diem)) datDiem(B, cong(lay(A), xoay({ x: m.v, y: 0 }, huong)));
              else if (!(A in diem)) datDiem(A, cong(lay(B), xoay({ x: -m.v, y: 0 }, huong)));
              ve1(lenh === 'vecto' ? 'vecto' : 'doan', { a: lay(A), b: lay(B) });
              net.push({ loai: 'nhanDoan', mau, a: lay(A), b: lay(B), chu: m.nhan });
              coSoDo = true;
            });
            tu.filter(t => !t.includes('=')).forEach(t => {
              const ds = tachTen(t);
              for (let k = 0; k + 1 < ds.length; k++) {
                ve1(lenh === 'vecto' ? 'vecto' : 'doan', { a: lay(ds[k]), b: lay(ds[k + 1]) });
              }
            });
            break;
          }
          case 'duongthang': case 'tia': {
            const [A, B] = tachTen(tu[0] || '');
            ve1(lenh, { a: lay(A), b: lay(B) });
            break;
          }
          case 'tamgiac': {
            const ds = tachTen(tu[0] || '');
            if (ds.length !== 3) throw new Error('tam giác cần 3 điểm, ví dụ: tamgiac ABC');
            let kieu = 'thuong', dinh = 0;
            if (thuong[1] === 'vuong' || thuong[1] === 'can') {
              kieu = thuong[1];
              const tenDinh = tu[2] ? tu[2].replace(/^tai$/i, '') || tu[3] : ds[0];
              const dinhThat = (tu[2] && /^tai$/i.test(boDau(tu[2]))) ? tu[3] : (tu[2] || ds[0]);
              dinh = ds.indexOf(dinhThat);
              if (dinh < 0) throw new Error(`đỉnh ${dinhThat || tenDinh} không thuộc tam giác ${tu[0]}`);
            } else if (thuong[1] === 'deu') kieu = 'deu';
            const soDo = layCacSoDo(tu);
            if (soDo.length && !coDu(ds)) {
              if (ds.some(t => t in diem)) throw new Error('một số đỉnh đã có tọa độ, không dựng lại theo số đo được');
              // vai trò: ds[0] = A, ds[1] = B, ds[2] = C; cạnh a = BC, b = CA, c = AB
              const vaiTro = { [ds[0]]: 'A', [ds[1]]: 'B', [ds[2]]: 'C' };
              const sCanh = {}, sGoc = {};
              soDo.forEach(m => {
                if (m.ten.some(t => !(t in vaiTro))) throw new Error(`${m.ten.join('')} không thuộc tam giác ${tu[0]}`);
                if (m.laGoc) sGoc[vaiTro[m.ten[0]]] = m.v;
                else {
                  const doiDien = ['A', 'B', 'C'].find(r => !m.ten.map(t => vaiTro[t]).includes(r));
                  sCanh[doiDien.toLowerCase()] = m.v;
                }
              });
              const R = ['A', 'B', 'C'][dinh];
              if (kieu === 'vuong') {
                if (sGoc[R] != null && sGoc[R] !== 90) throw new Error('góc vuông phải bằng 90°');
                sGoc[R] = 90;
              }
              if (kieu === 'deu') {
                const v = Object.values(sCanh)[0] ?? 5;
                sCanh.a = sCanh.b = sCanh.c = v; sGoc.A = sGoc.B = sGoc.C = 60;
              }
              if (kieu === 'can') {
                const [P, Q] = ['A', 'B', 'C'].filter(r => r !== R);   // hai đỉnh đáy
                const p = P.toLowerCase(), q = Q.toLowerCase();       // hai cạnh bên đối diện đáy
                if (sCanh[p] != null && sCanh[q] == null) sCanh[q] = sCanh[p];
                if (sCanh[q] != null && sCanh[p] == null) sCanh[p] = sCanh[q];
                if (sGoc[P] != null && sGoc[Q] == null) sGoc[Q] = sGoc[P];
                if (sGoc[Q] != null && sGoc[P] == null) sGoc[P] = sGoc[Q];
                if (sGoc[R] != null && sGoc[P] == null) sGoc[P] = sGoc[Q] = (180 - sGoc[R]) / 2;
              }
              const toaDo = giaiTamGiac(sCanh, sGoc);
              ds.forEach(t => datDiem(t, toaDo[vaiTro[t]]));
            }
            // Ghi các số đo đã cho lên hình
            soDo.forEach(m => {
              if (m.laGoc) {
                const i = ds.indexOf(m.ten[0]);
                if (kieu === 'vuong' && i === dinh) return;
                net.push({ loai: 'goc', mau, a: lay(ds[(i + 1) % 3]), b: lay(ds[i]), c: lay(ds[(i + 2) % 3]), so: 1, chu: m.nhan });
              } else {
                net.push({ loai: 'nhanDoan', mau, a: lay(m.ten[0]), b: lay(m.ten[1]), chu: m.nhan });
              }
            });
            if (!coDu(ds)) {
              if (ds.some(t => t in diem)) throw new Error('một số đỉnh đã có tọa độ, hãy khai báo đủ cả 3 đỉnh');
              mauTamGiac(kieu, dinh).forEach((p, k) => datDiem(ds[k], p));
            }
            ve1('dagiac', { ds: ds.map(lay) });
            if (kieu === 'vuong') net.push({ loai: 'gocvuong', mau, b: lay(ds[dinh]), a: lay(ds[(dinh + 1) % 3]), c: lay(ds[(dinh + 2) % 3]) });
            if (kieu === 'can') {
              nhomBang++;
              const D = lay(ds[dinh]);
              [1, 2].forEach(k => net.push({ loai: 'gach', mau, a: D, b: lay(ds[(dinh + k) % 3]), so: nhomBang }));
            }
            if (kieu === 'deu') {
              nhomBang++;
              [[0, 1], [1, 2], [2, 0]].forEach(([u, v]) => net.push({ loai: 'gach', mau, a: lay(ds[u]), b: lay(ds[v]), so: nhomBang }));
            }
            break;
          }
          case 'tugiac': case 'hinhvuong': case 'hinhchunhat': case 'hinhbinhhanh': case 'hinhthoi': case 'hinhthang': case 'dagiac': {
            const ds = tachTen(tu[0] || '');
            if (lenh !== 'dagiac' && ds.length !== 4) throw new Error('cần 4 điểm, ví dụ: ' + lenh + ' ABCD');
            if (ds.length < 3) throw new Error('đa giác cần ít nhất 3 điểm');
            const soDoTG = lenh === 'dagiac' ? [] : layCacSoDo(tu);
            if (soDoTG.length && !coDu(ds)) {
              // A trên trái, B trên phải, C dưới phải, D dưới trái
              const lay1 = (ten) => { const m = soDoTG.find(x => x.ten.join('') === ten || x.ten.slice().reverse().join('') === ten); return m ? m.v : null; };
              const [nA, nB, nC, nD] = ds;
              const AB = lay1(nA + nB) ?? lay1(nC + nD), BC = lay1(nB + nC) ?? lay1(nA + nD);
              const gocA = (soDoTG.find(x => x.laGoc && x.ten[0] === nA) || {}).v;
              let P;
              if (lenh === 'hinhvuong') {
                const a = AB ?? BC; if (a == null) throw new Error('cho độ dài cạnh, ví dụ: hinhvuong ABCD AB=4');
                P = [{ x: 0, y: a }, { x: a, y: a }, { x: a, y: 0 }, { x: 0, y: 0 }];
              } else if (lenh === 'hinhchunhat') {
                if (AB == null || BC == null) throw new Error('cho hai cạnh, ví dụ: hinhchunhat ABCD AB=5 BC=3');
                P = [{ x: 0, y: BC }, { x: AB, y: BC }, { x: AB, y: 0 }, { x: 0, y: 0 }];
              } else if (lenh === 'hinhbinhhanh' || lenh === 'hinhthoi') {
                const ab = AB ?? BC, ad = lenh === 'hinhthoi' ? ab : BC;
                if (ab == null || ad == null || gocA == null) throw new Error(`cho đủ số đo, ví dụ: ${lenh} ABCD AB=5 AD=3 A=60`);
                const A0 = { x: 0, y: 0 }, B0 = { x: ab, y: 0 }, D0 = xoay({ x: ad, y: 0 }, -gocA);
                P = [A0, B0, cong(B0, D0), D0];
              } else {
                throw new Error('tứ giác này chưa hỗ trợ số đo; hãy khai báo tọa độ các đỉnh bằng lệnh diem');
              }
              ds.forEach((t, k) => datDiem(t, P[k]));
            }
            soDoTG.forEach(m => {
              if (m.laGoc) {
                const i = ds.indexOf(m.ten[0]);
                net.push({ loai: 'goc', mau, a: lay(ds[(i + 1) % 4]), b: lay(ds[i]), c: lay(ds[(i + 3) % 4]), so: 1, chu: m.nhan });
              } else net.push({ loai: 'nhanDoan', mau, a: lay(m.ten[0]), b: lay(m.ten[1]), chu: m.nhan });
            });
            if (!coDu(ds)) {
              if (lenh === 'dagiac') {
                if (ds.some(t => t in diem)) throw new Error('hãy khai báo tọa độ đủ các đỉnh');
                const n = ds.length;
                ds.forEach((t, k) => datDiem(t, { x: 2.5 + 2.5 * Math.cos(Math.PI / 2 + 2 * Math.PI * k / n), y: 2.5 + 2.5 * Math.sin(Math.PI / 2 + 2 * Math.PI * k / n) }));
              } else {
                if (ds.some(t => t in diem)) throw new Error('một số đỉnh đã có tọa độ, hãy khai báo đủ cả 4 đỉnh');
                MAU_TU_GIAC[lenh].forEach((p, k) => datDiem(ds[k], p));
              }
            }
            ve1('dagiac', { ds: ds.map(lay) });
            if (lenh === 'hinhvuong' || lenh === 'hinhchunhat') {
              const P = ds.map(lay);
              net.push({ loai: 'gocvuong', mau, b: P[3], a: P[0], c: P[2] });
            }
            if (lenh === 'hinhvuong' || lenh === 'hinhthoi') {
              nhomBang++;
              const P = ds.map(lay);
              [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([u, v]) => net.push({ loai: 'gach', mau, a: P[u], b: P[v], so: nhomBang }));
            }
            break;
          }
          case 'trungdiem': {
            // trungdiem M AB
            const M = tachTen(tu[0] || '')[0];
            const [A, B] = tachTen(tu[1] || '');
            datDiem(M, nhan(cong(lay(A), lay(B)), 0.5));
            nhomBang++;
            net.push({ loai: 'gach', mau, a: lay(A), b: lay(M), so: nhomBang });
            net.push({ loai: 'gach', mau, a: lay(M), b: lay(B), so: nhomBang });
            break;
          }
          case 'duongcao': {
            // duongcao AH BC
            const [A, H] = tachTen(tu[0] || '');
            const [B, C] = tachTen(tu[1] || '');
            if (!H || !C) throw new Error('viết dạng: duongcao AH BC');
            const pH = chanVuongGoc(lay(A), lay(B), lay(C));
            datDiem(H, pH);
            ve1('doan', { a: lay(A), b: pH });
            // Nếu chân đường cao nằm ngoài đoạn BC thì kéo dài BC bằng nét đứt
            const t = tichVoHuong(tru(pH, lay(B)), tru(lay(C), lay(B))) / (kc(lay(B), lay(C)) ** 2);
            if (t < 0) net.push({ loai: 'doan', mau, netDut: true, a: pH, b: lay(B) });
            if (t > 1) net.push({ loai: 'doan', mau, netDut: true, a: lay(C), b: pH });
            const ben = kc(pH, lay(B)) > 1e-6 ? lay(B) : lay(C);
            net.push({ loai: 'gocvuong', mau, b: pH, a: lay(A), c: ben });
            break;
          }
          case 'trungtuyen': {
            // trungtuyen AM BC
            const [A, M] = tachTen(tu[0] || '');
            const [B, C] = tachTen(tu[1] || '');
            if (!M || !C) throw new Error('viết dạng: trungtuyen AM BC');
            datDiem(M, nhan(cong(lay(B), lay(C)), 0.5));
            ve1('doan', { a: lay(A), b: lay(M) });
            nhomBang++;
            net.push({ loai: 'gach', mau, a: lay(B), b: lay(M), so: nhomBang });
            net.push({ loai: 'gach', mau, a: lay(M), b: lay(C), so: nhomBang });
            break;
          }
          case 'phangiac': {
            // phangiac AD BC
            const [A, D] = tachTen(tu[0] || '');
            const [B, C] = tachTen(tu[1] || '');
            if (!D || !C) throw new Error('viết dạng: phangiac AD BC');
            const ab = kc(lay(A), lay(B)), ac = kc(lay(A), lay(C));
            datDiem(D, cong(lay(B), nhan(tru(lay(C), lay(B)), ab / (ab + ac))));
            ve1('doan', { a: lay(A), b: lay(D) });
            nhomGoc++;
            net.push({ loai: 'goc', mau, a: lay(B), b: lay(A), c: lay(D), so: nhomGoc });
            net.push({ loai: 'goc', mau, a: lay(D), b: lay(A), c: lay(C), so: nhomGoc });
            break;
          }
          case 'giao': {
            // giao P AB CD
            const P = tachTen(tu[0] || '')[0];
            const [A, B] = tachTen(tu[1] || '');
            const [C, D] = tachTen(tu[2] || '');
            if (!B || !D) throw new Error('viết dạng: giao P AB CD');
            datDiem(P, giaoDiem(lay(A), lay(B), lay(C), lay(D)));
            break;
          }
          case 'duongtron': {
            // duongtron O 3 | duongtron O A | duongtron ngoaitiep ABC O | duongtron noitiep ABC I | duongtron duongkinh AB O
            if (thuong[0] === 'ngoaitiep' || thuong[0] === 'noitiep') {
              const ds = tachTen(tu[1] || '');
              if (ds.length !== 3) throw new Error(`viết dạng: duongtron ${thuong[0]} ABC O`);
              const [A, B, C] = ds.map(lay);
              const tenTam = tu[2] ? tachTen(tu[2])[0] : (thuong[0] === 'ngoaitiep' ? 'O' : 'I');
              if (thuong[0] === 'ngoaitiep') {
                const O = tamNgoaiTiep(A, B, C);
                datDiem(tenTam, O);
                ve1('tron', { tam: O, r: kc(O, A) });
              } else {
                const { tam, r } = tamNoiTiep(A, B, C);
                datDiem(tenTam, tam);
                ve1('tron', { tam, r });
              }
              break;
            }
            if (thuong[0] === 'duongkinh') {
              const [A, B] = tachTen(tu[1] || '');
              const tenTam = tu[2] ? tachTen(tu[2])[0] : 'O';
              const O = nhan(cong(lay(A), lay(B)), 0.5);
              datDiem(tenTam, O);
              ve1('tron', { tam: O, r: kc(O, lay(A)) });
              break;
            }
            const O = tachTen(tu[0] || '')[0];
            if (!(O in diem)) datDiem(O, { x: 0, y: 0 });
            if (!tu[1]) throw new Error('thiếu bán kính, ví dụ: duongtron O 3  hoặc  duongtron O A');
            const r = /^[A-Z]/.test(tu[1]) ? kc(lay(O), lay(tachTen(tu[1])[0])) : docSo(tu[1]);
            if (!(r > 0)) throw new Error('bán kính phải lớn hơn 0');
            ve1('tron', { tam: lay(O), r });
            break;
          }
          case 'goc': case 'gocvuong': {
            // goc ABC [so_cung]  |  gocvuong ABC
            // goc ABC=60 [BC=4]: dựng tia BC tạo với BA góc 60° (nếu chưa có C) và ghi số đo
            const dau = tu[0] || '';
            const mGoc = dau.match(/^((?:[A-Z][0-9]*'*){3})=(.+)$/);
            if (mGoc && lenh === 'goc') {
              const [tA, tB, tC] = tachTen(mGoc[1]);
              const sd = docSoDo(mGoc[2], true);
              if (!(tC in diem)) {
                const mDai = layCacSoDo(tu.slice(1)).find(x => !x.laGoc && x.ten.includes(tB) && x.ten.includes(tC));
                const BA = tru(lay(tA), lay(tB));
                const daiBC = mDai ? mDai.v : dai(BA);
                datDiem(tC, cong(lay(tB), nhan(donVi(xoay(BA, sd.v)), daiBC)));
                ve1('doan', { a: lay(tB), b: lay(tC) });
                if (mDai) net.push({ loai: 'nhanDoan', mau, a: lay(tB), b: lay(tC), chu: mDai.nhan });
              }
              net.push({ loai: 'goc', mau, a: lay(tA), b: lay(tB), c: lay(tC), so: 1, chu: sd.nhan });
              break;
            }
            const ds = tachTen(dau);
            if (ds.length !== 3) throw new Error(`viết dạng: ${lenh} ABC (đỉnh góc ở giữa)`);
            const [A, B, C] = ds.map(lay);
            if (lenh === 'gocvuong') net.push({ loai: 'gocvuong', mau, a: A, b: B, c: C });
            else net.push({ loai: 'goc', mau, a: A, b: B, c: C, so: tu[1] ? Math.max(1, Math.min(3, Math.round(docSo(tu[1])))) : 1 });
            break;
          }
          case 'bang': {
            // bang AB AC [DE ...]: đánh dấu các đoạn bằng nhau
            if (tu.length < 2) throw new Error('cần ít nhất 2 đoạn, ví dụ: bang AB AC');
            nhomBang++;
            tu.forEach(t => {
              const [A, B] = tachTen(t);
              net.push({ loai: 'gach', mau, a: lay(A), b: lay(B), so: nhomBang });
            });
            break;
          }
          case 'sodo': {
            // sodo AB  -> ghi độ dài tính được;  sodo goc ABC (hoặc sodo ABC) -> ghi số đo góc
            const ds0 = tu.filter(t => boDau(t).toLowerCase() !== 'goc');
            if (!ds0.length) throw new Error('viết dạng: sodo AB  hoặc  sodo goc ABC');
            const lamTron = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
            ds0.forEach(t => {
              const ds = tachTen(t);
              if (ds.length === 2) {
                net.push({ loai: 'nhanDoan', mau, a: lay(ds[0]), b: lay(ds[1]), chu: lamTron(kc(lay(ds[0]), lay(ds[1]))) });
              } else if (ds.length === 3) {
                const [A, B, C] = ds.map(lay);
                const u = tru(A, B), v = tru(C, B);
                const d = Math.acos(Math.max(-1, Math.min(1, tichVoHuong(u, v) / (dai(u) * dai(v))))) * 180 / Math.PI;
                net.push({ loai: 'goc', mau, a: A, b: B, c: C, so: 1, chu: lamTron(d) + '°' });
              } else throw new Error('sodo dùng cho đoạn (AB) hoặc góc (ABC)');
            });
            break;
          }
          case 'mau': {
            const ten = thuong[0];
            if (!MAU[ten]) throw new Error('màu có: ' + Object.keys(MAU).join(', '));
            mau = MAU[ten];
            break;
          }
          case 'truc': {
            coTruc = true;
            if (thuong.includes('luoi')) coLuoi = true;
            break;
          }
          case 'dothi': {
            // dothi y = x^2 - 2x [tu -1 den 3]
            let bt = s.replace(/^\S+\s*/, '');
            if (/^thi\b/i.test(boDau(bt))) bt = bt.replace(/^\S+\s*/, ''); // "do thi ..."
            let tuX = null, denX = null;
            const mk = boDau(bt).match(/\btu\s+(\S+)\s+den\s+(\S+)\s*$/i);
            if (mk) {
              tuX = docSo(mk[1]); denX = docSo(mk[2]);
              bt = bt.slice(0, mk.index);
            }
            doThi.push({ f: taoHam(bt), tuX, denX, mau, netDut, nhan: bt.trim() });
            coTruc = true;
            break;
          }
        }
      } catch (e) {
        loi.push(`Dòng ${soDong}: ${e.message}`);
      }
    });

    return veSVG({ diem, thuTuDiem, net, doThi, coTruc, coLuoi, loi });
  }

  // ---------------- Vẽ ra SVG ----------------
  function veSVG({ diem, thuTuDiem, net, doThi, coTruc, coLuoi, loi }) {
    const dsDiem = thuTuDiem.map(t => diem[t]);
    if (!dsDiem.length && !doThi.length && !net.length && !coTruc) {
      return { svg: '', loi };
    }

    // 1. Khung bao (tọa độ thật)
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    const om = (p) => { xMin = Math.min(xMin, p.x); xMax = Math.max(xMax, p.x); yMin = Math.min(yMin, p.y); yMax = Math.max(yMax, p.y); };
    dsDiem.forEach(om);
    net.filter(n => n.loai === 'tron').forEach(n => { om({ x: n.tam.x - n.r, y: n.tam.y - n.r }); om({ x: n.tam.x + n.r, y: n.tam.y + n.r }); });

    if (doThi.length) {
      let a = isFinite(xMin) ? Math.min(xMin, -1) : -5, b = isFinite(xMax) ? Math.max(xMax, 1) : 5;
      doThi.forEach(d => { if (d.tuX !== null) { a = Math.min(a, d.tuX); b = Math.max(b, d.denX); } });
      if (b - a < 2) { a -= 1; b += 1; }
      xMin = Math.min(xMin, a); xMax = Math.max(xMax, b);
      // Lấy mẫu để biết khoảng y
      const ys = [];
      doThi.forEach(d => {
        const a0 = d.tuX ?? xMin, b0 = d.denX ?? xMax;
        for (let k = 0; k <= 200; k++) {
          const y = d.f(a0 + (b0 - a0) * k / 200);
          if (isFinite(y)) ys.push(y);
        }
      });
      if (ys.length) {
        ys.sort((p, q) => p - q);
        let lo = ys[Math.floor(ys.length * 0.02)], hi = ys[Math.ceil(ys.length * 0.98) - 1];
        const rong = xMax - xMin;
        lo = Math.max(lo, -1.5 * rong); hi = Math.min(hi, 1.5 * rong);
        yMin = Math.min(yMin, lo); yMax = Math.max(yMax, hi);
      }
    }
    if (coTruc) { om({ x: 0, y: 0 }); }
    if (!isFinite(xMin)) { xMin = -5; xMax = 5; yMin = -5; yMax = 5; }
    if (xMax - xMin < 1) { xMin -= 1; xMax += 1; }
    if (yMax - yMin < 1) { yMin -= 1; yMax += 1; }
    const le = 0.08 * Math.max(xMax - xMin, yMax - yMin) + (coTruc ? 0.6 : 0.2);
    xMin -= le; xMax += le; yMin -= le; yMax += le;

    // 2. Tỉ lệ ra điểm ảnh (giữ đúng hình dạng)
    const RONG_TOI_DA = 460, CAO_TOI_DA = 380, DEM = 18;
    const k = Math.min(RONG_TOI_DA / (xMax - xMin), CAO_TOI_DA / (yMax - yMin));
    const W = Math.round((xMax - xMin) * k + 2 * DEM), H = Math.round((yMax - yMin) * k + 2 * DEM);
    const P = (p) => ({ x: DEM + (p.x - xMin) * k, y: DEM + (yMax - p.y) * k });
    const f2 = (v) => Math.round(v * 10) / 10;
    const dash = (n) => n.netDut ? ' stroke-dasharray="6 5"' : '';

    const lop = { truc: [], tron: [], net: [], trangTri: [], diem: [], chu: [] };

    // 3. Trục tọa độ
    if (coTruc) {
      const O = P({ x: 0, y: 0 });
      const buoc = Math.max(1, Math.ceil((xMax - xMin) / 14));
      if (coLuoi) {
        for (let x = Math.ceil(xMin); x <= xMax; x += 1) { const a = P({ x, y: 0 }); lop.truc.push(`<line x1="${f2(a.x)}" y1="${DEM}" x2="${f2(a.x)}" y2="${H - DEM}" stroke="#F1E4DA" stroke-width="1"/>`); }
        for (let y = Math.ceil(yMin); y <= yMax; y += 1) { const a = P({ x: 0, y }); lop.truc.push(`<line x1="${DEM}" y1="${f2(a.y)}" x2="${W - DEM}" y2="${f2(a.y)}" stroke="#F1E4DA" stroke-width="1"/>`); }
      }
      lop.truc.push(`<line x1="${DEM - 6}" y1="${f2(O.y)}" x2="${W - DEM + 6}" y2="${f2(O.y)}" stroke="#7A6358" stroke-width="1.3" marker-end="url(#mui-truc)"/>`);
      lop.truc.push(`<line x1="${f2(O.x)}" y1="${H - DEM + 6}" x2="${f2(O.x)}" y2="${DEM - 6}" stroke="#7A6358" stroke-width="1.3" marker-end="url(#mui-truc)"/>`);
      lop.truc.push(`<text x="${W - DEM + 2}" y="${f2(O.y) - 8}" class="vh-truc">x</text><text x="${f2(O.x) + 8}" y="${DEM}" class="vh-truc">y</text>`);
      lop.truc.push(`<text x="${f2(O.x) - 12}" y="${f2(O.y) + 15}" class="vh-so">O</text>`);
      for (let x = Math.ceil(xMin / buoc) * buoc; x <= xMax - 0.3; x += buoc) {
        if (x === 0) continue;
        const a = P({ x, y: 0 });
        lop.truc.push(`<line x1="${f2(a.x)}" y1="${f2(a.y - 3)}" x2="${f2(a.x)}" y2="${f2(a.y + 3)}" stroke="#7A6358"/><text x="${f2(a.x)}" y="${f2(a.y + 15)}" text-anchor="middle" class="vh-so">${x}</text>`);
      }
      for (let y = Math.ceil(yMin / buoc) * buoc; y <= yMax - 0.3; y += buoc) {
        if (y === 0) continue;
        const a = P({ x: 0, y });
        lop.truc.push(`<line x1="${f2(a.x - 3)}" y1="${f2(a.y)}" x2="${f2(a.x + 3)}" y2="${f2(a.y)}" stroke="#7A6358"/><text x="${f2(a.x - 7)}" y="${f2(a.y + 4)}" text-anchor="end" class="vh-so">${y}</text>`);
      }
    }

    // 4. Kéo dài đường thẳng / tia tới mép khung
    function catKhung(a, d, chiTia) {
      let t0 = chiTia ? 0 : -Infinity, t1 = Infinity;
      const kiem = (p, q) => {
        if (Math.abs(p) < 1e-12) return q >= 0;
        const r = q / p;
        if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
        else { if (r < t0) return false; if (r < t1) t1 = r; }
        return true;
      };
      if (kiem(-d.x, a.x - xMin) && kiem(d.x, xMax - a.x) && kiem(-d.y, a.y - yMin) && kiem(d.y, yMax - a.y)) {
        return [cong(a, nhan(d, t0)), cong(a, nhan(d, t1))];
      }
      return null;
    }

    const tamHinh = dsDiem.length ? nhan(dsDiem.reduce(cong, { x: 0, y: 0 }), 1 / dsDiem.length) : { x: 0, y: 0 };

    // 5. Các nét
    net.forEach(n => {
      const nen = `stroke="${n.mau}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"${dash(n)}`;
      if (n.loai === 'doan' || n.loai === 'vecto') {
        const a = P(n.a), b = P(n.b);
        lop.net.push(`<line x1="${f2(a.x)}" y1="${f2(a.y)}" x2="${f2(b.x)}" y2="${f2(b.y)}" ${nen}${n.loai === 'vecto' ? ` marker-end="url(#mui-${n.mau.slice(1)})"` : ''}/>`);
      } else if (n.loai === 'duongthang' || n.loai === 'tia') {
        const doan = catKhung(n.a, tru(n.b, n.a), n.loai === 'tia');
        if (doan) { const a = P(doan[0]), b = P(doan[1]); lop.net.push(`<line x1="${f2(a.x)}" y1="${f2(a.y)}" x2="${f2(b.x)}" y2="${f2(b.y)}" ${nen}/>`); }
      } else if (n.loai === 'dagiac') {
        lop.net.push(`<polygon points="${n.ds.map(p => { const q = P(p); return f2(q.x) + ',' + f2(q.y); }).join(' ')}" ${nen}/>`);
      } else if (n.loai === 'tron') {
        const c = P(n.tam);
        lop.tron.push(`<circle cx="${f2(c.x)}" cy="${f2(c.y)}" r="${f2(n.r * k)}" ${nen}/>`);
      } else if (n.loai === 'gocvuong') {
        const b = P(n.b), u = donVi(tru(P(n.a), b)), v = donVi(tru(P(n.c), b)), s = 10;
        const p1 = cong(b, nhan(u, s)), p2 = cong(cong(b, nhan(u, s)), nhan(v, s)), p3 = cong(b, nhan(v, s));
        lop.trangTri.push(`<path d="M${f2(p1.x)} ${f2(p1.y)} L${f2(p2.x)} ${f2(p2.y)} L${f2(p3.x)} ${f2(p3.y)}" stroke="${n.mau}" stroke-width="1.3" fill="none"/>`);
      } else if (n.loai === 'goc') {
        const b = P(n.b), u = donVi(tru(P(n.a), b)), v = donVi(tru(P(n.c), b));
        const quay = (u.x * v.y - u.y * v.x) > 0 ? 1 : 0;
        for (let m = 0; m < n.so; m++) {
          const r = 16 + m * 4, p1 = cong(b, nhan(u, r)), p2 = cong(b, nhan(v, r));
          lop.trangTri.push(`<path d="M${f2(p1.x)} ${f2(p1.y)} A${r} ${r} 0 0 ${quay} ${f2(p2.x)} ${f2(p2.y)}" stroke="${n.mau}" stroke-width="1.3" fill="none"/>`);
        }
        if (n.chu) {
          // Ghi số đo góc theo hướng phân giác
          let pg = donVi(cong(u, v));
          if (dai(cong(u, v)) < 1e-6) pg = { x: -u.y, y: u.x };
          const c = cong(b, nhan(pg, 34));
          lop.chu.push(`<text x="${f2(c.x)}" y="${f2(c.y + 4)}" text-anchor="middle" class="vh-do" fill="${n.mau}">${n.chu}</text>`);
        }
      } else if (n.loai === 'nhanDoan') {
        // Ghi độ dài cạnh: đặt chữ ở giữa đoạn, đẩy ra phía ngoài hình
        const a = P(n.a), b = P(n.b), g = nhan(cong(a, b), 0.5), d = donVi(tru(b, a));
        let pt = { x: -d.y, y: d.x };
        if (tichVoHuong(pt, tru(g, P(tamHinh))) < 0) pt = nhan(pt, -1);
        const c = cong(g, nhan(pt, 17));
        lop.chu.push(`<text x="${f2(c.x)}" y="${f2(c.y + 4)}" text-anchor="middle" class="vh-do" fill="${n.mau}">${n.chu}</text>`);
      } else if (n.loai === 'gach') {
        const a = P(n.a), b = P(n.b), g = nhan(cong(a, b), 0.5), d = donVi(tru(b, a)), pt = { x: -d.y, y: d.x };
        for (let m = 0; m < n.so; m++) {
          const tam = cong(g, nhan(d, (m - (n.so - 1) / 2) * 4));
          const p1 = cong(tam, nhan(pt, 5)), p2 = cong(tam, nhan(pt, -5));
          lop.trangTri.push(`<line x1="${f2(p1.x)}" y1="${f2(p1.y)}" x2="${f2(p2.x)}" y2="${f2(p2.y)}" stroke="${n.mau}" stroke-width="1.3"/>`);
        }
      }
    });

    // 6. Đồ thị
    doThi.forEach(d => {
      const a0 = d.tuX ?? xMin, b0 = d.denX ?? xMax;
      let duong = '', dangVe = false, truocY = null;
      for (let m = 0; m <= 400; m++) {
        const x = a0 + (b0 - a0) * m / 400, y = d.f(x);
        const trong = isFinite(y) && y >= yMin - (yMax - yMin) && y <= yMax + (yMax - yMin);
        const nhay = truocY !== null && Math.abs(y - truocY) > (yMax - yMin);
        if (!trong || nhay) { dangVe = false; truocY = isFinite(y) ? y : null; if (!trong) continue; }
        const p = P({ x, y });
        duong += (dangVe ? 'L' : 'M') + f2(p.x) + ' ' + f2(p.y) + ' ';
        dangVe = true; truocY = y;
      }
      lop.net.push(`<path d="${duong}" stroke="${d.mau}" stroke-width="2.2" fill="none"${d.netDut ? ' stroke-dasharray="6 5"' : ''}/>`);
    });

    // 7. Điểm và tên điểm (đẩy chữ ra xa trọng tâm hình)
    thuTuDiem.forEach(ten => {
      const p = P(diem[ten]);
      let h = tru(p, P(tamHinh));
      h = dai(h) < 1 ? { x: -0.7, y: -0.7 } : donVi(h);
      const c = cong(p, nhan(h, 13));
      lop.diem.push(`<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="3" fill="#2B1D16"/>`);
      lop.chu.push(`<text x="${f2(c.x)}" y="${f2(c.y + 5)}" text-anchor="middle" class="vh-ten">${ten.replace(/'/g, '’')}</text>`);
    });

    const mauMui = [...new Set(net.filter(n => n.loai === 'vecto').map(n => n.mau))];
    const defs = `<defs>
      <marker id="mui-truc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#7A6358"/></marker>
      ${mauMui.map(m => `<marker id="mui-${m.slice(1)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${m}"/></marker>`).join('')}
    </defs>`;
    const kieu = `<style>.vh-ten{font:italic 600 16px Georgia,'Times New Roman',serif;fill:#2B1D16}.vh-so{font:12px system-ui,sans-serif;fill:#7A6358}.vh-truc{font:italic 15px Georgia,serif;fill:#7A6358}.vh-do{font:600 13px system-ui,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round}</style>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto">${kieu}${defs}` +
      lop.truc.join('') + lop.tron.join('') + lop.net.join('') + lop.trangTri.join('') + lop.diem.join('') + lop.chu.join('') + '</svg>';
    return { svg, loi };
  }

  // ---------------- Hướng dẫn và ví dụ ----------------
  const HUONG_DAN = [
    ['diem A(1;2)', 'Điểm có tọa độ'],
    ['diem E tren AB', 'Điểm nằm trên đoạn AB (thêm số 0.5 = trung điểm)'],
    ['doan AB BC', 'Vẽ đoạn thẳng (viết liền ABCD = AB, BC, CD)'],
    ['netdut AB', 'Đoạn nét đứt (thêm chữ netdut cuối lệnh bất kỳ)'],
    ['duongthang AB / tia AB', 'Đường thẳng, tia qua A và B'],
    ['vecto AB', 'Vectơ có mũi tên'],
    ['tamgiac ABC', 'Tam giác (tự đặt điểm nếu chưa khai báo)'],
    ['tamgiac ABC vuong A', 'Tam giác vuông tại A (cũng có: can A, deu)'],
    ['tugiac ABCD', 'Tứ giác; cũng có hinhvuong, hinhchunhat, hinhbinhhanh, hinhthoi, hinhthang, dagiac'],
    ['trungdiem M AB', 'Trung điểm M của AB'],
    ['duongcao AH BC', 'Đường cao từ A, chân H trên BC'],
    ['trungtuyen AM BC', 'Trung tuyến từ A, M là trung điểm BC'],
    ['phangiac AD BC', 'Phân giác từ A, D nằm trên BC'],
    ['giao P AB CD', 'P là giao điểm của AB và CD'],
    ['duongtron O 3 / duongtron O A', 'Đường tròn tâm O bán kính 3 / đi qua A'],
    ['duongtron ngoaitiep ABC O', 'Đường tròn ngoại tiếp (noitiep ABC I: nội tiếp)'],
    ['duongtron duongkinh AB O', 'Đường tròn đường kính AB'],
    ['tamgiac ABC AB=5 AC=4 A=60', 'Tam giác theo số đo: cần 3 dữ kiện (3 cạnh; 2 cạnh + góc; 1 cạnh + 2 góc)'],
    ['tamgiac ABC vuong A AB=3 AC=4', 'Tam giác vuông theo số đo (cũng dùng được với can A, deu)'],
    ['hinhchunhat ABCD AB=5 BC=3', 'Tứ giác theo số đo (hinhvuong AB=4; hinhbinhhanh, hinhthoi thêm góc A=60)'],
    ['doan AB=5cm', 'Đoạn có độ dài cho trước (thêm huong=30 để xoay 30°)'],
    ['goc ABC=60 BC=4', 'Dựng tia BC tạo với BA góc 60° (có sẵn C thì chỉ ghi số đo)'],
    ['sodo AB / sodo goc ABC', 'Ghi độ dài hoặc số đo góc do máy tự tính'],
    ['goc ABC / goc ABC 2', 'Đánh dấu góc tại B (1, 2 hoặc 3 cung)'],
    ['gocvuong ABC', 'Ký hiệu góc vuông tại B'],
    ['bang AB AC', 'Gạch đánh dấu các đoạn bằng nhau'],
    ['mau do', 'Đổi màu cho các lệnh sau: den, do, xanh, cam, tim, luc, hong'],
    ['truc / truc luoi', 'Trục tọa độ Oxy (có lưới)'],
    ['dothi y = x^2 - 2x', 'Đồ thị hàm số (thêm "tu -1 den 3" để giới hạn x)']
  ];

  const VI_DU = {
    'Tam giác + đường cao': 'tamgiac ABC\nduongcao AH BC\ntrungdiem M BC\ndoan AM',
    'Tam giác vuông': 'tamgiac ABC vuong A\nduongcao AH BC\nmau xanh\ngoc ABC',
    'Đường tròn ngoại tiếp': 'tamgiac ABC\nduongtron ngoaitiep ABC O\nnetdut OA OB OC',
    'Hình vuông': 'hinhvuong ABCD\ndoan AC BD\ngiao O AC BD',
    'Tam giác theo số đo': 'tamgiac ABC AB=5cm AC=4cm A=60\nsodo BC',
    'Tam giác vuông 3-4-5': 'tamgiac ABC vuong A AB=3 AC=4\nduongcao AH BC\nsodo BC',
    'Dựng góc cho trước': 'doan OA=5\ngoc AOB=45 OB=5\nmau xanh\nnetdut AB\nsodo AB',
    'Đồ thị parabol': 'dothi y = x^2 - 5x + 6\ndiem A(2;0)\ndiem B(3;0)',
    'Đường thẳng và parabol': 'truc luoi\ndothi y = x^2\nmau do\ndothi y = x + 2'
  };

  return { ve, HUONG_DAN, VI_DU };
})();
