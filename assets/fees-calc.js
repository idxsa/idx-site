/* iDX — حاسبة رسوم اتحاد الملاك. كل الحساب داخل المتصفح، ولا تُرسل أي بيانات. */
(function () {
  var AR = document.documentElement.lang === 'ar';
  var T = AR ? {
    def: 'افتراضي', edited: 'مُدخل', del: 'حذف البند', name: 'اسم البند', amount: 'المبلغ السنوي',
    newLine: 'بند جديد', sar: 'ريال', perYear: 'ريال سنوياً', perMonth: 'ريال شهرياً تقريباً',
    enterShare: 'أدخل نسبة وحدتك لتظهر رسومها.', badShare: 'أدخل نسبة بين 0 و100.',
    inst: { 1: 'دفعة سنوية واحدة', 2: 'دفعتان: كل 6 أشهر', 4: '4 دفعات: كل 3 أشهر' },
    each: 'قيمة كل دفعة', sqm: 'سعر المتر المربع', perSqm: 'ريال للمتر سنوياً',
    round: 'إذا أخذت النسبة من الصك فهي مقرّبة لرقمين عشريين، وقد يختلف الرقم الفعلي بنحو ± ',
    unit: 'الوحدة', area: 'المساحة (م²)', share: 'النسبة', annual: 'الرسوم السنوية', inst1: 'قيمة الدفعة',
    total: 'الإجمالي', units: 'عدد الوحدات', totalArea: 'مجموع المساحات', noRows: 'الصق جدول الوحدات لتظهر النتيجة.',
    skipped: 'سطور لم نتمكن من قراءتها: ', dup: 'أرقام وحدات مكررة: ', zero: 'مساحات صفرية أو سالبة: ',
    csvName: 'رسوم-اتحاد-الملاك.csv', budgetZero: 'أضف بنود الميزانية أولاً.',
    more: '… و{n} وحدة أخرى في التقرير الكامل', wait: 'جارٍ تجهيز التقرير…',
    rate: 'طلبات كثيرة من جهازك. حاول بعد ساعة.', fail: 'تعذّر تجهيز التقرير. حاول مرة أخرى.'
  } : {
    def: 'Default', edited: 'Yours', del: 'Remove line', name: 'Line name', amount: 'Annual amount',
    newLine: 'New line', sar: 'SAR', perYear: 'SAR a year', perMonth: 'SAR a month, roughly',
    enterShare: 'Enter your unit share to see its fees.', badShare: 'Enter a share between 0 and 100.',
    inst: { 1: 'One annual payment', 2: 'Two payments, every 6 months', 4: 'Four payments, every 3 months' },
    each: 'Each payment', sqm: 'Price per square metre', perSqm: 'SAR per m² a year',
    round: 'If your share comes from the title deed, it is rounded to two decimals, so the real figure may differ by about ± ',
    unit: 'Unit', area: 'Area (m²)', share: 'Share', annual: 'Annual fee', inst1: 'Per payment',
    total: 'Total', units: 'Units', totalArea: 'Total area', noRows: 'Paste your unit list to see the result.',
    skipped: 'Lines we could not read: ', dup: 'Duplicate unit numbers: ', zero: 'Zero or negative areas: ',
    csvName: 'owners-association-fees.csv', budgetZero: 'Add budget lines first.',
    more: '… and {n} more units in the full report', wait: 'Preparing your report…',
    rate: 'Too many requests from your device. Try again in an hour.', fail: 'We could not prepare the report. Please try again.'
  };
  var DEFAULTS = AR ? [
    ['عقد النظافة', 85000], ['كهرباء المناطق المشتركة', 70000], ['الصيانة العامة', 60000],
    ['رسوم إدارة الاتحاد', 48000], ['عقد صيانة المصاعد', 24000], ['صيانة أنظمة السلامة', 12000],
    ['صيانة الحدائق', 10000], ['فواتير المياه', 8000], ['المراجع الخارجي', 6000]
  ] : [
    ['Cleaning contract', 85000], ['Common-area electricity', 70000], ['General maintenance', 60000],
    ['Association management fee', 48000], ['Elevator maintenance contract', 24000], ['Fire and safety systems', 12000],
    ['Landscaping', 10000], ['Water bills', 8000], ['External auditor', 6000]
  ];
  var WA = '966563838599';
  var $ = function (id) { return document.getElementById(id); };
  var lines = DEFAULTS.map(function (d) { return { n: d[0], a: d[1], e: false }; });

  function num(v) {
    if (v == null) return NaN;
    v = String(v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/٫/g, '.').replace(/[٬,\s%]/g, '').trim();
    if (v === '') return NaN;
    return Number(v);
  }
  function fmt(v, d) {
    d = d || 0;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function budget() { return lines.reduce(function (s, x) { var a = num(x.a); return s + (isFinite(a) && a > 0 ? a : 0); }, 0); }
  function parts() { return Number($('fc-pay').value) || 1; }

  /* بنود الميزانية */
  function tag(el, e) { el.textContent = e ? T.edited : T.def; el.className = 'fc-tag' + (e ? ' on' : ''); }
  function drawLines() {
    var box = $('fc-lines'); box.innerHTML = '';
    lines.forEach(function (x, i) {
      var r = document.createElement('div'); r.className = 'fc-line';
      r.innerHTML = '<input class="fc-in" type="text" aria-label="' + T.name + '"><span class="fc-tag"></span>' +
        '<input class="fc-in fc-num" type="text" inputmode="decimal" aria-label="' + T.amount + '">' +
        '<button type="button" class="fc-del" aria-label="' + T.del + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>';
      var ins = r.querySelectorAll('input'), t = r.querySelector('.fc-tag');
      ins[0].value = x.n; ins[1].value = x.a === '' ? '' : fmt(num(x.a));
      tag(t, x.e);
      ins[0].addEventListener('input', function () { x.n = ins[0].value; x.e = true; tag(t, true); update(); });
      ins[1].addEventListener('input', function () { x.a = ins[1].value; x.e = true; tag(t, true); update(); });
      ins[1].addEventListener('blur', function () { var a = num(x.a); if (isFinite(a)) ins[1].value = fmt(a); });
      r.querySelector('.fc-del').addEventListener('click', function () { lines.splice(i, 1); drawLines(); update(); });
      box.appendChild(r);
    });
  }

  /* وضع المالك */
  var ownerOk = false;
  var resSeen = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { resSeen = e[0].isIntersecting; mini(lastMini); }).observe($('fc-owner-res'));
  var lastMini = '';
  function mini(v) { lastMini = v; var m = $('fc-mini'); m.hidden = !v || resSeen || !$('fc-mgr').hidden; if (v) $('fc-mini-v').textContent = v; }
  function owner() {
    mini(''); ownerOk = false;
    var b = budget(), s = num($('fc-share').value), area = $('fc-area') ? num($('fc-area').value) : NaN, out = $('fc-owner-out'), err = $('fc-share-err');
    err.textContent = '';
    if (!(b > 0)) { out.innerHTML = '<p class="fc-empty">' + T.budgetZero + '</p>'; ownerOk = false; return; }
    if (!isFinite(s)) { out.innerHTML = '<p class="fc-empty">' + T.enterShare + '</p>'; ownerOk = false; return; }
    if (s <= 0 || s > 100) { err.textContent = T.badShare; out.innerHTML = '<p class="fc-empty">' + T.enterShare + '</p>'; ownerOk = false; return; }
    var fee = b * s / 100;
    var h = '<div class="fc-big">' + fmt(fee) + ' <small>' + T.perYear + '</small></div>';
    var dec = (String($('fc-share').value).split(/[.٫]/)[1] || '').length;
    if (dec <= 2) h += '<p class="fc-note">' + T.round + fmt(b * 0.00005) + ' ' + T.sar + '.</p>';
    out.innerHTML = h;
    mini(fmt(fee) + ' ' + T.sar);
    ownerOk = true;
  }

  /* وضع المدير */
  var rows = [];
  function parseUnits(txt) {
    var ok = [], bad = [], seen = {}, dups = [], zeros = [];
    txt.split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim(); if (!l) return;
      var cells = l.split(/\t|;|,(?=\s*[\d٠-٩])|\s{2,}/).map(function (c) { return c.trim(); }).filter(Boolean);
      if (cells.length < 2) { var m = l.match(/^(.*\S)\s+([\d٠-٩.,٫]+)$/); if (m) cells = [m[1], m[2]]; }
      if (cells.length < 2) { bad.push(l); return; }
      var a = num(cells[cells.length - 1]), u = cells.slice(0, -1).join(' ');
      if (!isFinite(a)) { if (ok.length === 0 && bad.length === 0) return; bad.push(l); return; }
      if (a <= 0) { zeros.push(u); return; }
      if (seen[u]) dups.push(u); seen[u] = 1;
      ok.push({ u: u, a: a });
    });
    return { ok: ok, bad: bad, dups: dups, zeros: zeros };
  }
  function manager() {
    var p = parseUnits($('fc-units').value), b = budget(), n = parts(), out = $('fc-mgr-out'), warn = $('fc-mgr-warn');
    var w = [];
    if (p.bad.length) w.push(T.skipped + p.bad.slice(0, 5).join(' | ') + (p.bad.length > 5 ? ' …' : ''));
    if (p.dups.length) w.push(T.dup + p.dups.join('، '));
    if (p.zeros.length) w.push(T.zero + p.zeros.join('، '));
    warn.innerHTML = w.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
    warn.hidden = !w.length;
    rows = [];
    if (!(b > 0)) { out.innerHTML = '<p class="fc-empty">' + T.budgetZero + '</p>'; return; }
    if (!p.ok.length) { out.innerHTML = '<p class="fc-empty">' + T.noRows + '</p>'; return; }
    var ta = p.ok.reduce(function (s, r) { return s + r.a; }, 0);
    /* توزيع بالهللة مع تصحيح التقريب حتى يساوي المجموع الميزانية بالضبط */
    var cents = Math.round(b * 100), alloc = p.ok.map(function (r) { var x = cents * r.a / ta; return { r: r, f: Math.floor(x), rem: x - Math.floor(x) }; });
    var left = cents - alloc.reduce(function (s, x) { return s + x.f; }, 0);
    alloc.slice().sort(function (x, y) { return y.rem - x.rem; }).slice(0, left).forEach(function (x) { x.f += 1; });
    rows = alloc.map(function (x) { return { u: x.r.u, a: x.r.a, s: x.r.a / ta * 100, fee: x.f / 100 }; });
    var h = '<dl class="fc-dl fc-sum"><div><dt>' + T.units + '</dt><dd>' + rows.length + '</dd></div>' +
      '<div><dt>' + T.totalArea + '</dt><dd>' + fmt(ta, 2) + (AR ? ' م²' : ' m²') + '</dd></div>' +
      '<div><dt>' + T.sqm + '</dt><dd>' + fmt(b / ta, 2) + ' ' + T.perSqm + '</dd></div></dl>' +
      '<div class="fc-tw"><table class="fc-t"><thead><tr><th>' + T.unit + '</th><th>' + T.area + '</th><th>' + T.share + '</th><th>' + T.annual + '</th>' +
      (n > 1 ? '<th>' + T.inst1 + '</th>' : '') + '</tr></thead><tbody>';
    rows.slice(0, PREVIEW).forEach(function (r) {
      h += '<tr><td>' + esc(r.u) + '</td><td>' + fmt(r.a, 2) + '</td><td>' + fmt(r.s, 4) + '%</td><td>' + fmt(r.fee, 2) + '</td>' +
        (n > 1 ? '<td>' + fmt(r.fee / n, 2) + '</td>' : '') + '</tr>';
    });
    var tf = rows.reduce(function (s, r) { return s + r.fee; }, 0);
    if (rows.length > PREVIEW) h += '<tr class="fc-more"><td colspan="' + (n > 1 ? 5 : 4) + '">' + T.more.replace('{n}', rows.length - PREVIEW) + '</td></tr>';
    h += '</tbody><tfoot><tr><td>' + T.total + '</td><td>' + fmt(ta, 2) + '</td><td>100%</td><td>' + fmt(tf, 2) + '</td>' + (n > 1 ? '<td></td>' : '') + '</tr></tfoot></table></div>';
    out.innerHTML = h;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var API = 'https://hscwuuqkizupczcvcacv.supabase.co/functions/v1/fees', PREVIEW = 5, busy = false;
  function report() {
    var err = $('fc-report-err'), mgr = !$('fc-mgr').hidden, body;
    err.textContent = '';
    if (busy) return;
    var ls = lines.map(function (x) { return { n: x.n, a: num(x.a) }; }).filter(function (x) { return x.a > 0; });
    if (!ls.length) { err.textContent = T.budgetZero; return; }
    if (mgr) {
      var p = parseUnits($('fc-units').value);
      if (!p.ok.length) { err.textContent = T.noRows; return; }
      body = { action: 'create', mode: 'mgr', lang: AR ? 'ar' : 'en', pay: parts(), lines: ls, units: p.ok.map(function (r) { return { u: r.u, a: r.a }; }) };
    } else {
      if (!ownerOk) { err.textContent = T.enterShare; $('fc-share').focus(); return; }
      body = { action: 'create', mode: 'owner', lang: AR ? 'ar' : 'en', pay: parts(), lines: ls, share: num($('fc-share').value) };
    }
    busy = true; var btn = $('fc-report'), label = btn.textContent; btn.textContent = T.wait;
    var w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s !== 200 || !x.j.wa) throw new Error(x.s === 429 ? 'rate' : 'x');
        $('fc-code').textContent = x.j.code; $('fc-sent').hidden = false; $('fc-sent-link').href = x.j.wa;
        if (w) w.location = x.j.wa; else location.href = x.j.wa;
      })
      .catch(function (e) { if (w) w.close(); err.textContent = e.message === 'rate' ? T.rate : T.fail; })
      .then(function () { busy = false; btn.textContent = label; });
  }
  function update() { $('fc-total').textContent = fmt(budget()) + ' ' + T.sar; owner(); if (!$('fc-mgr').hidden) manager(); }
  function mode(m) {
    var o = m === 'owner';
    $('fc-owner').hidden = !o; $('fc-mgr').hidden = o;
    $('fc-owner-res').hidden = !o; $('fc-mgr-res').hidden = o; $('fc-mgr-table').hidden = o;
    $('fc-lock-owner').hidden = !o; $('fc-lock-mgr').hidden = o; $('fc-sent').hidden = true; $('fc-report-err').textContent = '';
    $('fc-tab-owner').setAttribute('aria-selected', o); $('fc-tab-mgr').setAttribute('aria-selected', !o);
    update();
  }

  $('fc-tab-owner').addEventListener('click', function () { mode('owner'); });
  $('fc-tab-mgr').addEventListener('click', function () { mode('mgr'); });
  $('fc-add').addEventListener('click', function () {
    lines.push({ n: T.newLine, a: '', e: true }); drawLines(); update();
    var ins = $('fc-lines').querySelectorAll('.fc-line:last-child input'); ins[0].focus(); ins[0].select();
  });
  $('fc-reset').addEventListener('click', function () { lines = DEFAULTS.map(function (d) { return { n: d[0], a: d[1], e: false }; }); drawLines(); update(); });
  $('fc-share').addEventListener('input', function () { var e = $('fc-share-ex'); if (e) e.hidden = true; owner(); });
  $('fc-share').addEventListener('focus', function () { if ($('fc-share-ex') && !$('fc-share-ex').hidden) $('fc-share').select(); });
  $('fc-pay').addEventListener('change', update);
  $('fc-units').addEventListener('input', manager);
  $('fc-sample').addEventListener('click', function () {
    var s = [], b = ['A', 'B', 'C', 'D'], ar = [118.5, 96, 142.25, 104.8, 131.6, 88.4];
    for (var i = 0; i < 96; i++) s.push(b[i % 4] + '-' + (Math.floor(i / 24) + 1) + String(i % 24 + 1).padStart(2, '0') + '\t' + ar[i % 6]);
    $('fc-units').value = s.join('\n'); manager();
  });
  $('fc-report').addEventListener('click', report);
  drawLines(); mode('owner');
})();
