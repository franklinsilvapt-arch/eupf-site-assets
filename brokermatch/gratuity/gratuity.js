/* UAE gratuity calculator - brokermatch.ae/gratuity-calculator-uae (EN) and /ar/gratuity-calculator-uae (AR).
   Uses the form (#bm-gq-form) and results card (#bm-gq-results) that are in the Webflow embeds and adds the
   "unused annual leave" field, its result rows and its question in the glossary.
   Gratuity: Federal Decree-Law 33/2021, article 51 (21 days of basic pay a year up to 5 years, 30 after that,
   capped at 2 years of basic salary). Unused leave: article 29 of the same law and article 19 of Cabinet
   Resolution 1/2022 (paid on the basic salary, whatever the length of service). */
(function () {
  'use strict';
  var AR = /^ar/i.test(document.documentElement.lang || '') || /^\/ar(\/|$)/.test(location.pathname);
  var T = AR ? {
    leave: 'أيام الإجازة السنوية غير المستخدمة (اختياري)', hint: 'الأيام المستحقة التي لم تستخدمها حتى آخر يوم عمل.',
    faq: '<h3>هل أحصل على مقابل الإجازة السنوية غير المستخدمة؟</h3><p>نعم. تُدفع لك الإجازة المستحقة التي لم تستخدمها إضافةً إلى المكافأة عند ترك العمل، ويُحسب بدلها على أساس الراتب الأساسي: الراتب الأساسي &divide; 30 &times; عدد الأيام غير المستخدمة. فإذا كان راتبك الأساسي 10,000 درهم ولديك 15 يومًا غير مستخدم، يبلغ البدل 5,000 درهم. ويُستحق هذا البدل حتى إذا قلّت مدة خدمتك عن سنة. وترد القاعدة في <a class="blue-link" href="https://u.ae/en/information-and-services/jobs/employment-in-the-private-sector/types-of-leaves-and-entitlements-in-the-private-sector/annual-leave" target="_blank" rel="noopener">قسم الإجازة السنوية في البوابة الرسمية لحكومة الإمارات</a>. أدخل عدد أيامك في الحاسبة لإضافتها إلى النتيجة.</p>',
    rLeave: 'بدل الإجازة غير المستخدمة', rSum: 'المكافأة وبدل الإجازة معًا',
    fill: 'يرجى إدخال راتبك الأساسي وكلا التاريخين.', order: 'يجب أن يكون آخر يوم عمل بعد تاريخ بدء العمل.',
    short: function (s) { return 'مدة الخدمة هي ' + s + '. لا تُستحق المكافأة إلا بعد سنة واحدة على الأقل من الخدمة المتواصلة.'; },
    shortLeave: ' أما بدل الإجازة غير المستخدمة فيُستحق في كل الأحوال.',
    cap: 'تم تحديد الإجمالي بحد أقصى يعادل راتب سنتين أساسيًا كما يقضي القانون.',
    ok: 'تقدير للموظفين بدوام كامل في القطاع الخاص. لا تُحتسب أيام الإجازة غير المدفوعة ضمن مدة الخدمة.'
  } : {
    leave: 'Unused annual leave days (optional)', hint: 'Days of leave you have earned and not taken by your last working day.',
    faq: '<h3>Do I get paid for unused annual leave?</h3><p>Yes. Leave you have earned and not taken is paid on top of the gratuity when you leave the job, and it is calculated on your basic salary: basic salary &divide; 30 &times; unused days. With a basic salary of AED 10,000 and 15 unused days, that is AED 5,000. It is due even if you worked for less than one year. The rule is in the <a class="blue-link" href="https://u.ae/en/information-and-services/jobs/employment-in-the-private-sector/types-of-leaves-and-entitlements-in-the-private-sector/annual-leave" target="_blank" rel="noopener">annual leave section of the UAE government portal</a>. Enter your days in the calculator to add them to the result.</p>',
    rLeave: 'Unused leave pay', rSum: 'Gratuity plus unused leave',
    fill: 'Please fill in your basic salary and both dates.', order: 'The last working day must be after the start date.',
    short: function (s) { return 'Service period is ' + s + '. Gratuity is only due after at least 1 year of continuous service.'; },
    shortLeave: ' Unused leave is still paid.',
    cap: 'The total was capped at two years of basic salary, as required by law.',
    ok: 'Estimate for full-time private-sector employees. Unpaid leave days are excluded from service time.'
  };
  function q(i) { return document.getElementById(i); }
  function fmt(n) { n = Math.round(n).toLocaleString('en-US'); return AR ? n + ' درهم' : 'AED ' + n; }
  function num(v) { return parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /* service time by anniversaries, so 1 Jan 2020 to 1 Jan 2025 is exactly 5 years */
  function service(start, end, unpaid) {
    var sd = new Date(start), ed = new Date(end).getTime() - unpaid * 864e5, yy = 0, mm = 0;
    function ann(y, m) { return Date.UTC(sd.getUTCFullYear() + y, sd.getUTCMonth() + m, sd.getUTCDate()); }
    while (ann(yy + 1, 0) <= ed) yy++;
    while (mm < 11 && ann(yy, mm + 1) <= ed) mm++;
    return { days: Math.round((ed - sd.getTime()) / 864e5), yy: yy, mm: mm, years: yy + (ed - ann(yy, 0)) / (ann(yy + 1, 0) - ann(yy, 0)) };
  }
  function compute(o) {
    var s = service(o.start, o.end, o.unpaid || 0), daily = o.basic / 30, due = s.years >= 1;
    var g1 = due ? daily * 21 * Math.min(s.years, 5) : 0, g2 = due ? daily * 30 * Math.max(s.years - 5, 0) : 0, cap = o.basic * 24;
    var capped = g1 + g2 > cap, total = capped ? cap : g1 + g2, leave = daily * (o.leave || 0);
    return { s: s, daily: daily, due: due, g1: g1, g2: g2, cap: cap, capped: capped, total: total, leave: leave, sum: total + leave };
  }
  window.BM_GRATUITY = compute;

  function period(s) {
    var y = s.yy, m = s.mm;
    if (!AR) {
      var ey = y ? y + (y === 1 ? ' year' : ' years') : '', em = m ? m + (m === 1 ? ' month' : ' months') : '';
      return ey && em ? ey + ', ' + em : ey || em || 'less than 1 month';
    }
    var a = y === 1 ? 'سنة واحدة' : y === 2 ? 'سنتان' : y >= 3 && y <= 10 ? y + ' سنوات' : y + ' سنة';
    var b = m === 1 ? 'شهر واحد' : m === 2 ? 'شهران' : m >= 3 && m <= 10 ? m + ' أشهر' : m + ' شهرًا';
    return y ? a + (m ? ' و' + b : '') : m ? b : 'أقل من شهر';
  }

  function init() {
    var form = q('bm-gq-form');
    if (!form || !q('gq-btn') || !q('gq-unpaid') || !q('gq-g2') || q('gq-leave')) return;
    /* the results embed still has the first version of this script: a copy of the form drops its listeners */
    form.parentNode.replaceChild(form.cloneNode(true), form);
    var btn = q('gq-btn'), unpaid = q('gq-unpaid');
    /* the unit (AED, days) sits at the bottom of the box since the site's input styles changed */
    [].forEach.call(document.querySelectorAll('#bm-gq-form .gq-rel .input-text-position'), function (e) { e.style.alignItems = 'center'; });

    var src = unpaid.closest('.gq-field'), f = src.cloneNode(true), i = f.querySelector('input'), l = f.querySelector('label');
    i.id = 'gq-leave'; i.value = '0'; l.setAttribute('for', 'gq-leave'); l.textContent = T.leave;
    var h = document.createElement('div'); h.className = 'gq-hint'; h.textContent = T.hint; f.appendChild(h);
    src.parentNode.insertBefore(f, src.nextSibling);

    var after = q('gq-cap-row');
    [['gq-leave-row', 'gq-leave-v', T.rLeave], ['gq-sum-row', 'gq-sum-v', T.rSum]].forEach(function (r) {
      var row = after.cloneNode(true); row.id = r[0]; row.style.display = 'none';
      row.querySelector('.gq-row-l').textContent = r[2]; row.querySelector('.gq-row-v').id = r[1];
      after.parentNode.insertBefore(row, after.nextSibling); after = row;
    });

    var today = new Date(), past = new Date(); past.setFullYear(past.getFullYear() - 5);
    q('gq-end').value = iso(today); q('gq-start').value = iso(past);
    q('gq-basic').addEventListener('blur', function () { var v = num(this.value); if (v) this.value = v.toLocaleString('en-US'); });

    /* question on unused leave, before "Who is not covered by this calculation?" */
    var items = document.querySelectorAll('#bm-gq-faq .f-item');
    if (items[4]) { var item = document.createElement('div'); item.className = 'f-item'; item.innerHTML = T.faq; items[4].parentNode.insertBefore(item, items[4]); }

    var done = false;
    function row(id, on) { q(id).style.display = on ? 'flex' : 'none'; }
    function show(m, e) { var el = q('gq-msg'); el.textContent = m; el.className = 'gq-msg' + (e ? ' gq-err' : ''); }
    function reset() {
      ['gq-total', 'gq-svc', 'gq-daily', 'gq-g1', 'gq-g2'].forEach(function (x) { q(x).textContent = '-'; });
      ['gq-cap-row', 'gq-leave-row', 'gq-sum-row'].forEach(function (x) { row(x, false); });
    }
    function calc(ev) {
      if (ev) ev.preventDefault();
      done = true;
      var o = { basic: num(q('gq-basic').value), start: q('gq-start').value, end: q('gq-end').value, unpaid: num(unpaid.value), leave: num(i.value) };
      if (!o.basic || !o.start || !o.end) { reset(); show(T.fill, true); return; }
      var r = compute(o);
      if (r.s.days <= 0) { reset(); show(T.order, true); return; }
      if (!r.due) reset();
      else {
        q('gq-total').textContent = fmt(r.total); q('gq-g1').textContent = fmt(r.g1); q('gq-g2').textContent = r.g2 > 0 ? fmt(r.g2) : '-';
        row('gq-cap-row', r.capped); q('gq-cap').textContent = fmt(r.cap);
      }
      q('gq-svc').textContent = period(r.s); q('gq-daily').textContent = fmt(r.daily);
      row('gq-leave-row', o.leave > 0); q('gq-leave-v').textContent = fmt(r.leave);
      row('gq-sum-row', o.leave > 0 && r.due); q('gq-sum-v').textContent = fmt(r.sum);
      show(r.due ? (r.capped ? T.cap : T.ok) : T.short(period(r.s)) + (o.leave > 0 ? T.shortLeave : ''), !r.due);
      if (ev) { var c = q('bm-gq-results'); window.scrollTo({ top: c.getBoundingClientRect().top + window.pageYOffset - 110, behavior: 'smooth' }); }
    }
    btn.addEventListener('click', calc);
    ['gq-basic', 'gq-start', 'gq-end', 'gq-unpaid', 'gq-leave'].forEach(function (x) { q(x).addEventListener('input', function () { if (done) calc(); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
