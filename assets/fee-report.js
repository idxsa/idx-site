/* iDX — صفحة تقرير حاسبة رسوم اتحاد الملاك (يفتح من رابط بوت OSP) */
(function () {
  var AR = document.documentElement.lang === 'ar';
  var API = 'https://hscwuuqkizupczcvcacv.supabase.co/functions/v1/fees';
  var T = AR ? {
    loading: 'جارٍ تحميل التقرير…', sar: 'ريال', yr: 'ريال سنوياً', mo: 'ريال شهرياً تقريباً',
    unclaimed: 'هذا التقرير لم يُستلم بعد. أرسل رمز التقرير إلى بوت OSP على واتساب ليصلك الرابط.',
    notfound: 'التقرير غير موجود أو انتهت صلاحيته (30 يوماً). يمكنك إنشاء تقرير جديد من الحاسبة.',
    err: 'تعذّر تحميل التقرير. حاول مرة أخرى بعد قليل.', calc: 'افتح الحاسبة',
    ownerTitle: 'تقرير رسوم وحدتك', mgrTitle: 'تقرير رسوم وحدات الجمعية',
    code: 'رمز التقرير', date: 'تاريخ الإنشاء', valid: 'صالح حتى',
    share: 'نسبة الوحدة من العقار المشترك', budget: 'إجمالي ميزانية الجمعية', fee: 'رسوم وحدتك السنوية',
    monthly: 'ما يعادلها شهرياً', pay: 'طريقة السداد', each: 'قيمة الدفعة',
    payN: { 1: 'دفعة سنوية واحدة', 2: 'دفعتان، كل 6 أشهر', 4: '4 دفعات، كل 3 أشهر' },
    lines: 'نصيب وحدتك من بنود الميزانية', line: 'البند', amt: 'مبلغ البند', part: 'نصيب وحدتك', total: 'الإجمالي',
    units: 'عدد الوحدات', area: 'مجموع المساحات', rate: 'سعر المتر المربع', rateU: 'ريال للمتر سنوياً', m2: 'م²',
    unit: 'الوحدة', uarea: 'المساحة (م²)', ushare: 'النسبة', ufee: 'الرسوم السنوية', uinst: 'قيمة الدفعة',
    budgetLines: 'بنود الميزانية', xls: 'تحميل Excel', print: 'حفظ PDF أو طباعة',
    note: 'تقدير مبني على النسبة والميزانية المدخلة. الرسوم المعتمدة هي ما تقرّه الجمعية العامة وتصدره منصة ملاك.',
    csvName: 'رسوم-اتحاد-الملاك.csv'
  } : {
    loading: 'Loading your report…', sar: 'SAR', yr: 'SAR a year', mo: 'SAR a month, roughly',
    unclaimed: 'This report has not been claimed yet. Send the report code to the OSP bot on WhatsApp to get your link.',
    notfound: 'This report was not found or has expired (30 days). You can create a new one from the calculator.',
    err: 'We could not load the report. Please try again shortly.', calc: 'Open the calculator',
    ownerTitle: "Your unit's fee report", mgrTitle: 'Association fee report by unit',
    code: 'Report code', date: 'Created', valid: 'Valid until',
    share: 'Unit share of common property', budget: 'Total association budget', fee: 'Annual unit fee',
    monthly: 'Monthly equivalent', pay: 'Payment schedule', each: 'Per payment',
    payN: { 1: 'One annual payment', 2: 'Two payments, every 6 months', 4: 'Four payments, every 3 months' },
    lines: "Your unit's share of each budget line", line: 'Line', amt: 'Line amount', part: 'Your share', total: 'Total',
    units: 'Units', area: 'Total area', rate: 'Price per square metre', rateU: 'SAR per m² a year', m2: 'm²',
    unit: 'Unit', uarea: 'Area (m²)', ushare: 'Share', ufee: 'Annual fee', uinst: 'Per payment',
    budgetLines: 'Budget lines', xls: 'Download Excel', print: 'Save as PDF or print',
    note: 'An estimate based on the share and budget entered. The official fee is what your general assembly approves and the Mullak platform issues.',
    csvName: 'owners-association-fees.csv'
  };
  var box = document.getElementById('fr');
  var f = function (v, d) { d = d || 0; return Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = function (s) { return new Date(s).toLocaleDateString(AR ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }); };
  var calcUrl = AR ? '/tools/fees/' : '/en/tools/fees/';
  function fail(msg) { box.innerHTML = '<div class="fr-msg"><p>' + msg + '</p><a class="btn" href="' + calcUrl + '">' + T.calc + '</a></div>'; }
  var code = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
  if (!/^FC-[A-HJ-NP-Z2-9]{6}$/.test(code)) return fail(T.notfound);
  box.innerHTML = '<p class="fr-msg">' + T.loading + '</p>';
  fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'get', c: code }) })
    .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
    .then(function (x) {
      if (x.s === 403) return fail(T.unclaimed);
      if (x.s !== 200) return fail(x.s === 404 ? T.notfound : T.err);
      render(x.j);
    }, function () { fail(T.err); });

  function kv(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
  function render(r) {
    var s = r.summary, pay = Number(s.pay || 1), h = '';
    var meta = '<dl class="fr-meta">' + kv(T.code, '<span class="ltr">' + esc(r.code) + '</span>') + kv(T.date, day(r.created_at)) + kv(T.valid, day(r.expires_at)) + '</dl>';
    if (r.mode === 'owner') {
      h += '<h2>' + T.ownerTitle + '</h2>' + meta;
      h += '<div class="fr-hero"><span>' + T.fee + '</span><b>' + f(s.fee) + ' <small>' + T.sar + '</small></b></div>';
      h += '<dl class="fr-grid">' + kv(T.share, f(s.fee / s.total * 100, 4).replace(/0+$/, '').replace(/\.$/, '') + '%') + kv(T.budget, f(s.total) + ' ' + T.sar) +
        kv(T.monthly, f(s.monthly) + ' ' + T.sar) + kv(T.pay, T.payN[pay] + (pay > 1 ? ' — ' + f(s.per_payment) + ' ' + T.sar : '')) + '</dl>';
      h += '<h3>' + T.lines + '</h3><div class="fr-tw"><table class="fr-t"><thead><tr><th>' + T.line + '</th><th>' + T.amt + '</th><th>' + T.part + '</th></tr></thead><tbody>';
      (s.lines || []).forEach(function (l) { h += '<tr><td>' + esc(l.n) + '</td><td>' + f(l.a) + '</td><td>' + f(l.part, 2) + '</td></tr>'; });
      h += '</tbody><tfoot><tr><td>' + T.total + '</td><td>' + f(s.total) + '</td><td>' + f(s.fee, 2) + '</td></tr></tfoot></table></div>';
    } else {
      h += '<h2>' + T.mgrTitle + '</h2>' + meta;
      h += '<dl class="fr-grid">' + kv(T.units, f(s.count)) + kv(T.area, f(s.area, 2) + ' ' + T.m2) + kv(T.budget, f(s.total) + ' ' + T.sar) +
        kv(T.rate, f(s.rate, 2) + ' ' + T.rateU) + kv(T.pay, T.payN[pay]) + '</dl>';
      h += '<div class="fr-act"><button type="button" class="btn" id="fr-xls">' + T.xls + '</button></div>';
      h += '<div class="fr-tw"><table class="fr-t"><thead><tr><th>' + T.unit + '</th><th>' + T.uarea + '</th><th>' + T.ushare + '</th><th>' + T.ufee + '</th>' + (pay > 1 ? '<th>' + T.uinst + '</th>' : '') + '</tr></thead><tbody>';
      (s.rows || []).forEach(function (x) { h += '<tr><td>' + esc(x.u) + '</td><td>' + f(x.a, 2) + '</td><td>' + f(x.s, 4) + '%</td><td>' + f(x.fee, 2) + '</td>' + (pay > 1 ? '<td>' + f(x.fee / pay, 2) + '</td>' : '') + '</tr>'; });
      h += '</tbody><tfoot><tr><td>' + T.total + '</td><td>' + f(s.area, 2) + '</td><td>100%</td><td>' + f(s.total, 2) + '</td>' + (pay > 1 ? '<td></td>' : '') + '</tr></tfoot></table></div>';
      h += '<h3>' + T.budgetLines + '</h3><div class="fr-tw"><table class="fr-t"><tbody>';
      (s.lines || []).forEach(function (l) { h += '<tr><td>' + esc(l.n) + '</td><td>' + f(l.a) + '</td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '<p class="fr-note">' + T.note + '</p><div class="fr-act fr-noprint"><button type="button" class="btn ghost" id="fr-print">' + T.print + '</button></div>';
    box.innerHTML = h;
    document.getElementById('fr-print').addEventListener('click', function () { window.print(); });
    var x = document.getElementById('fr-xls');
    if (x) x.addEventListener('click', function () {
      var q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var head = [T.unit, T.uarea, T.ushare + ' %', T.ufee].concat(pay > 1 ? [T.uinst] : []);
      var body = s.rows.map(function (r) { return [r.u, Number(r.a).toFixed(2), Number(r.s).toFixed(4), Number(r.fee).toFixed(2)].concat(pay > 1 ? [(r.fee / pay).toFixed(2)] : []); });
      var txt = '﻿' + [head].concat(body).map(function (r) { return r.map(q).join(','); }).join('\r\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
      a.download = T.csvName; document.body.appendChild(a); a.click(); a.remove();
    });
  }
})();
