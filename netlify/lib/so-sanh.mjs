// =====================================================================
// HỌC TOÁN MỖI NGÀY · So sánh đáp án cuối (tầng 1, không cần AI)
// Ý tưởng: đổi LaTeX thành biểu thức tính được, rồi thay số ngẫu nhiên
// để kiểm tra hai biểu thức có bằng nhau không. Nhờ vậy 2√2 = √8,
// 5/6 = 10/12, (x-1)(x+1)+1 = x² đều được coi là đúng.
// =====================================================================

// ---------------- 1. Tách LaTeX thành các "từ" ----------------
function tachTu(s) {
  const tu = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      tu.push({ loai: 'so', gt: s.slice(i, j) });
      i = j; continue;
    }
    if (/[a-zA-Z]/.test(c)) { tu.push({ loai: 'bien', gt: c }); i++; continue; }
    if (c === '\\') {
      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      if (j === i + 1) j++; // lệnh 1 ký tự như \{ \%
      tu.push({ loai: 'lenh', gt: s.slice(i + 1, j) });
      i = j; continue;
    }
    tu.push({ loai: 'dau', gt: c });
    i++;
  }
  return tu;
}

const HAM = { sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan', cot: '1/Math.tan', ln: 'Math.log', log: 'Math.log10', exp: 'Math.exp' };

// ---------------- 2. Đổi LaTeX sang biểu thức JavaScript ----------------
export function latexSangJS(latex) {
  let s = String(latex)
    .replace(/\$/g, '')
    .replace(/\\(left|right)\s*\./g, '')
    .replace(/\\(left|right|displaystyle|mathrm|operatorname)/g, '')
    .replace(/\\(dfrac|tfrac)/g, '\\frac')
    .replace(/\\[,;:! ]|\\q?quad|~/g, ' ')
    .replace(/\{,\}/g, '.')
    .replace(/(\d),(?=\d)/g, '$1.');
  const tu = tachTu(s);
  let p = 0;
  const bien = new Set();
  const xem = () => tu[p];
  const an = (gt) => { const t = tu[p]; if (!t || t.gt !== gt) throw new Error(`thiếu "${gt}"`); p++; return t; };

  // Lấy một đối số của \frac, \sqrt: {…} hoặc 1 ký tự (\frac56)
  function doiSo() {
    const t = xem();
    if (!t) throw new Error('thiếu đối số');
    if (t.gt === '{') { p++; const e = bieuThuc(); an('}'); return '(' + e + ')'; }
    if (t.loai === 'so' && t.gt.length > 1) { const d = t.gt[0]; t.gt = t.gt.slice(1); return '(' + d + ')'; }
    return '(' + nguyenTo() + ')';
  }

  function batDauNguyenTo(t) {
    if (!t) return false;
    if (t.loai === 'so' || t.loai === 'bien') return true;
    if (t.gt === '(' || t.gt === '{') return true;
    if (t.loai === 'lenh' && (['frac', 'sqrt', 'pi', 'infty'].includes(t.gt) || HAM[t.gt])) return true;
    return false;
  }

  function nguyenTo() {
    const t = xem();
    if (!t) throw new Error('biểu thức bị thiếu');
    if (t.loai === 'so') { p++; return t.gt; }
    if (t.loai === 'bien') {
      p++;
      let ten = t.gt;
      if (xem() && xem().gt === '_') {           // x_1, x_{12}
        p++;
        const c = xem();
        if (c.gt === '{') { p++; let k = ''; while (xem() && xem().gt !== '}') { k += xem().gt; p++; } an('}'); ten += '_' + k; }
        else { ten += '_' + c.gt; p++; }
      }
      ten = ten.replace(/[^A-Za-z0-9_]/g, '');
      bien.add(ten);
      return ten;
    }
    if (t.gt === '(' || t.gt === '{' || t.gt === '[') {
      p++;
      const dong = { '(': ')', '{': '}', '[': ']' }[t.gt];
      const e = bieuThuc();
      an(dong);
      return '(' + e + ')';
    }
    if (t.loai === 'lenh') {
      p++;
      if (t.gt === 'frac') { const a = doiSo(); const b = doiSo(); return `(${a}/${b})`; }
      if (t.gt === 'sqrt') {
        if (xem() && xem().gt === '[') { p++; const n = bieuThuc(); an(']'); const a = doiSo(); return `Math.pow(${a},1/(${n}))`; }
        return `Math.sqrt(${doiSo()})`;
      }
      if (t.gt === 'pi') return 'Math.PI';
      if (t.gt === 'infty') return 'Infinity';
      if (HAM[t.gt]) {
        let mu = null;
        if (xem() && xem().gt === '^') { p++; mu = doiSo(); }
        const doi = luyThua();
        const g = `${HAM[t.gt]}(${doi})`;
        return mu ? `Math.pow(${g},${mu})` : g;
      }
      throw new Error(`chưa hiểu lệnh \\${t.gt}`);
    }
    throw new Error(`ký hiệu "${t.gt}" không đúng chỗ`);
  }

  function luyThua() {
    let co = nguyenTo();
    while (xem() && xem().gt === '^') { p++; const m = doiSo(); co = `Math.pow(${co},${m})`; }
    if (xem() && xem().loai === 'lenh' && xem().gt === '%') { p++; co = `(${co}/100)`; }
    return co;
  }

  function nhanTu() {
    const t = xem();
    if (t && (t.gt === '-' || t.gt === '+')) { p++; const f = nhanTu(); return t.gt === '-' ? `(-${f})` : f; }
    return luyThua();
  }

  function tich() {
    let kq = nhanTu();
    for (;;) {
      const t = xem();
      if (!t) break;
      if (t.gt === '*' || (t.loai === 'lenh' && (t.gt === 'cdot' || t.gt === 'times'))) { p++; kq = `${kq}*${nhanTu()}`; }
      else if (t.gt === '/' || t.gt === ':' || (t.loai === 'lenh' && t.gt === 'div')) { p++; kq = `${kq}/${nhanTu()}`; }
      else if (batDauNguyenTo(t)) { kq = `${kq}*${luyThua()}`; }       // nhân ngầm: 2x, 2\sqrt{2}
      else break;
    }
    return kq;
  }

  function bieuThuc() {
    let kq = tich();
    while (xem() && (xem().gt === '+' || xem().gt === '-')) { const d = xem().gt; p++; kq = `${kq}${d}${tich()}`; }
    return kq;
  }

  const js = bieuThuc();
  if (p < tu.length) throw new Error(`thừa ký hiệu "${tu[p].gt}"`);
  return { js, bien: [...bien] };
}

// ---------------- 3. Hai biểu thức có bằng nhau không ----------------
export function bangNhau(latexA, latexB) {
  const A = latexSangJS(latexA), B = latexSangJS(latexB);
  const bien = [...new Set([...A.bien, ...B.bien])];
  const fA = new Function(...bien, `"use strict"; return (${A.js});`);
  const fB = new Function(...bien, `"use strict"; return (${B.js});`);
  let hopLe = 0;
  for (let k = 0; k < 8; k++) {
    const gt = bien.map((_, j) => 0.37 + 0.53 * k + 0.29 * j + Math.random() * 0.1);
    const a = fA(...gt), b = fB(...gt);
    if (!isFinite(a) || !isFinite(b)) {
      if (isFinite(a) !== isFinite(b)) return false;
      continue;
    }
    if (Math.abs(a - b) > 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))) return false;
    hopLe++;
    if (!bien.length) break;
  }
  return hopLe > 0;
}

// ---------------- 4. Tách đáp án thành các giá trị ----------------
// "x = 2 hoặc x = 3" -> [{bien:'x', gt:'2'}, {bien:'x', gt:'3'}]
// "S=\{2;3\}" -> [{gt:'2'}, {gt:'3'}];  "A = x^2" -> [{bien:'A', gt:'x^2'}]
export function tachDapAn(latex) {
  let s = String(latex).replace(/\$/g, ' ');
  // Chỉ lấy phần sau mũi tên suy ra / tương đương cuối cùng
  const muiTen = s.split(/\\(?:Leftrightarrow|Rightarrow|iff|implies|Longleftrightarrow|Longrightarrow)/);
  s = muiTen[muiTen.length - 1];
  s = s
    .replace(/\\text\{([^}]*)\}/g, (_, chu) => /hoặc|hoac|và|va\b|or|and/i.test(chu) ? ' | ' : ' ')
    .replace(/\s(hoặc|hoac|và|va)\s/gi, ' | ')
    .replace(/\\begin\{(cases|array)\}(\{[^}]*\})?|\\end\{(cases|array)\}/g, ' ')
    .replace(/\\\\/g, ' | ')
    .replace(/\\(lor|vee|land|wedge)/g, ' | ')
    .replace(/\\left|\\right/g, '')
    // (x;y) = (3;2)  ->  x=3 | y=2
    .replace(/\(\s*([A-Za-z](?:\s*[;,]\s*[A-Za-z])+)\s*\)\s*=\s*\(([^()]*)\)/g, (_, ten, gt) => {
      const ngan = ten.includes(';') ? ';' : ',';          // (x;y)=(3;2) hoặc (x,y)=(3,2)
      const t = ten.split(ngan).map(x => x.trim());
      const g = gt.split(ngan).map(x => x.trim());
      return t.length === g.length ? t.map((x, i) => `${x}=${g[i]}`).join(' | ') : _;
    })
    .replace(/[SsTt]\s*=\s*\\\{([^]*?)\\\}/g, '$1')    // S={2;3}
    .replace(/\\\{|\\\}/g, ' ')
    .replace(/;/g, ' | ')
    .replace(/\\approx/g, '=')
    .replace(/\\[,;:! ]|\\q?quad|~/g, ' ')
    .replace(/(\d),(?=\d)/g, '$1.')
    .replace(/,/g, ' | ');
  return s.split('|')
    .map(x => x.trim().replace(/^\.|\.$/g, '').trim())
    .filter(x => x && !/^\(?(loại|loai|thỏa mãn|thoa man|tm)\)?$/i.test(x))
    .map(manh => {
      if (!manh.includes('=')) return { bien: null, gt: manh };
      const phan = manh.split('=');
      const trai = phan[0].trim(), phai = phan[phan.length - 1].trim();
      const m = trai.match(/^([A-Za-z])(?:_\{?[0-9,]*\}?)?$/);
      return { bien: m ? m[1] : null, gt: phai };
    })
    .filter(x => x.gt !== '');
}

// ---------------- 5. So đáp án cuối của học sinh với đáp án chuẩn ----------------
// Trả về { khop: true | false | null, ly_do }  (null = máy không tự quyết được)
export function soSanhDapAn(dapAnChuan, buocCuoi) {
  try {
    const chuan = tachDapAn(dapAnChuan);
    const hs = tachDapAn(buocCuoi || '');
    if (!chuan.length) return { khop: null, ly_do: 'Đáp án chuẩn trống' };
    if (!hs.length) return { khop: false, ly_do: 'Bước cuối chưa có kết quả' };
    if (hs.length !== chuan.length) {
      return { khop: false, ly_do: `Đáp án chuẩn có ${chuan.length} giá trị, bài làm có ${hs.length}` };
    }
    const daDung = new Set();
    for (const c of chuan) {
      const k = hs.findIndex((h, i) => !daDung.has(i) &&
        (!c.bien || !h.bien || c.bien.toLowerCase() === h.bien.toLowerCase()) &&
        (() => { try { return bangNhau(c.gt, h.gt); } catch (_) { return false; } })());
      if (k < 0) return { khop: false, ly_do: `Không thấy giá trị ${c.bien ? c.bien + ' = ' : ''}${c.gt} trong bước cuối` };
      daDung.add(k);
    }
    return { khop: true, ly_do: 'Đáp án cuối khớp đáp án chuẩn' };
  } catch (e) {
    return { khop: null, ly_do: 'Máy chưa đọc được đáp án: ' + e.message };
  }
}
