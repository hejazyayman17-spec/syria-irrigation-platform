/* GCSAR.Input — validation of user input (dates, dated readings, field parameters) and HTML escaping. No DOM. */
(function (root) {
  'use strict';
  const G = root.GCSAR = root.GCSAR || {};

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const pad = n => String(n).padStart(2, '0');
  function ymd(y, m, d) {
    const x = new Date(Date.UTC(+y, +m - 1, +d));
    return x.getUTCFullYear() === +y && x.getUTCMonth() === +m - 1 && x.getUTCDate() === +d ? `${y}-${pad(+m)}-${pad(+d)}` : null;
  }
  /** 'YYYY-MM-DD' (or YYYY/MM/DD, optional time) or day-first 'DD/MM/YYYY' → 'YYYY-MM-DD', else null. Never month-first. */
  function isoDate(s) {
    s = String(s ?? '').trim();
    let m = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T ][\d:.]+Z?)?$/);
    if (m) return ymd(m[1], m[2], m[3]);
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    return m ? ymd(m[3], m[2], m[1]) : null;
  }
  /** one "date, amount" line; the amount must be zero or positive. Returns {date, value} or null. */
  function datedLine(l) {
    const m = String(l).trim().match(/^([\d\/.\-]+)\s*[,;\t ]\s*(\d+(?:[.,]\d+)?|\.\d+)\s*(?:mm|مم)?\s*[,;]?$/i);
    const date = m && isoDate(m[1]);
    return date ? { date, value: +m[2].replace(',', '.') } : null;
  }
  /** every non-empty line is either read or reported in bad[] — nothing is dropped silently */
  function datedLines(text) {
    const rows = [], bad = [];
    String(text ?? '').split(/\n/).forEach((l, i) => {
      if (!l.trim()) return;
      const r = datedLine(l);
      if (r) rows.push(r); else bad.push({ line: i + 1, text: l.trim() });
    });
    return { rows, bad };
  }

  /** problems of a field definition that would make the balance silently wrong ([] = usable) */
  function fieldErrors(f) {
    const out = [], c = f.crop, s = f.soil, ok = Number.isFinite;
    const need = (v, name, test) => { if (!ok(v) || !test(v)) out.push(name); };
    need(c.kcIni, 'Kc ini', v => v > 0); need(c.kcMid, 'Kc mid', v => v > 0); need(c.kcEnd, 'Kc end', v => v > 0);
    if (!c.kcLocal) need(c.h, 'ارتفاع المحصول h', v => v > 0);
    need(c.zrMin, 'عمق الجذور الأدنى', v => v > 0);
    need(c.zrMax, 'عمق الجذور الأقصى', v => v > 0 && !(v < c.zrMin));
    need(c.p, 'p (بين 0 و1)', v => v > 0 && v < 1);
    need(c.tbase, 'Tbase', () => true);
    const st = Array.isArray(c.stageDays) ? c.stageDays : c.gdd ? [c.gdd.iniEnd, c.gdd.devEnd, c.gdd.midEnd, c.gdd.lateEnd] : [];
    const growing = !Array.isArray(c.stageDays);   // GDD limits are cumulative; stage lengths are not
    if (st.length !== 4 || !st.every((v, i) => ok(v) && v > 0 && (!growing || i === 0 || v > st[i - 1]))) out.push('حدود الأطوار');
    need(s.thetaWP, 'نقطة الذبول θWP', v => v > 0 && v < 1);
    need(s.thetaFC, 'السعة الحقلية θFC (أكبر من θWP)', v => v > s.thetaWP && v < 1);
    need(s.cn, 'رقم المنحنى CN', v => v > 0 && v <= 100);
    need(f.irrigation.efficiency, 'كفاءة الري Ea (بين 0.3 و1)', v => v >= 0.3 && v <= 1);
    return out;
  }

  G.Input = { esc, isoDate, datedLine, datedLines, fieldErrors };
})(typeof window !== 'undefined' ? window : globalThis);
