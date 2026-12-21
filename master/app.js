/* מערכת מעקב בגרויות – פנימיית מבואות ים (ממשק) */
(function () {
  'use strict';
  var CFG = window.APP_CONFIG;
  var E = window.Engine;
  var L = E.CHANCE_LABEL;
  /* בתוך פורטל בוגרת (iframe מאותו אתר): הנתונים והשינויים נשמרים באזור המוגן של הפורטל, משותפים לרכז ולצוות יב.
     secure/master/<שכבה> = נתוני המאסטר (JSON) · secure/master/store/<שכבה> = סימולציות, הערות ותוכניות התערבות */
  var P = (function () { try { return window.parent !== window && window.parent.secureDb ? window.parent : null; } catch (e) { return null; } })();
  /* צפייה בלבד: משתמש בתצוגה, או מנהלת מרכז הלמידה (masterRO בפורטל, 21.12.2026) */
  var RO = !!(P && ((P.ME && P.ME.mode === 'view') || (P.masterRO && P.masterRO())));
  var REMOTE = {}, LAST_SENT = {};
  var ONLY = (location.search.match(/[?&]only=([a-z]+)/) || [])[1];
  if (P) document.documentElement.classList.add('in-portal');
  if (ONLY) CFG.grades = CFG.grades.filter(function (g) { return g.key === ONLY; });
  var S = { grade: null, data: null, store: null, view: 'dash', rows: [], f: { q: '', cls: '', light: '' }, gridMode: 'full', modalId: null, planOpenOnly: true };

  // ---------- כלים ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n, d) { if (n == null || isNaN(n)) return '–'; return (Math.round(n * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toString(); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function today() { var d = new Date(); return d.toISOString().slice(0, 10); }
  function heDate(s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function storeKey() { return 'bagrut-pnimiya:v1:' + S.grade.key; }
  function loadStore() {
    var st = null;
    if (P) st = REMOTE[S.grade.key] ? JSON.parse(JSON.stringify(REMOTE[S.grade.key])) : null;
    else try { st = JSON.parse(localStorage.getItem(storeKey()) || 'null'); } catch (e) { st = null; }
    S.store = st && typeof st === 'object' ? st : {};
    S.store.edits = S.store.edits || {}; S.store.notes = S.store.notes || {};
  }
  var SAVE_T = null, RO_WARN = false;
  function saveStore() {
    if (P) {
      if (RO) { if (!RO_WARN) { RO_WARN = true; alert('יש לך הרשאת צפייה בלבד, ולכן השינויים לא נשמרים.'); } return; }
      var key = S.grade.key, txt = JSON.stringify(S.store); REMOTE[key] = JSON.parse(txt); LAST_SENT[key] = txt;
      clearTimeout(SAVE_T); SAVE_T = setTimeout(function () {
        P.secureDb().then(function (x) { return x.dbm.set(x.dbm.ref(x.rdb, 'portal/bogeret/secure/master/store/' + key), txt); })
          .catch(function () { alert('השמירה בפורטל נכשלה. בדקו חיבור לאינטרנט ונסו שוב.'); });
      }, 600);
      return;
    }
    try { localStorage.setItem(storeKey(), JSON.stringify(S.store)); } catch (e) { alert('לא הצלחתי לשמור בדפדפן. כדאי לשמור גיבוי.'); }
  }
  function chanceChip(c) {
    var cls = c === 'eligible' || c === 'good_chance' || c === 'has_chance' ? 'c-ok' : (c === 'moderate_chance' || c === 'slight_chance' && false ? 'c-warn' : (c === 'slight_chance' ? 'c-warn' : 'c-na'));
    if (c === 'moderate_chance') cls = 'c-warn';
    if (c === 'slight_chance') cls = 'c-bad';
    return '<span class="chip ' + cls + '">' + esc(L[c] || '–') + '</span>';
  }
  function excChip(c) { var cls = c === 'has_chance' ? 'c-ok' : (c === 'slight_chance' ? 'c-warn' : 'c-na'); return '<span class="chip ' + cls + '">' + esc(L[c] || '–') + '</span>'; }
  function yes(b, y, n) { return '<span class="chip ' + (b ? 'c-ok' : 'c-na') + '">' + (b ? (y || 'כן') : (n || 'לא')) + '</span>'; }
  function lightDot(l) { var t = { green: 'ירוק – במסלול', yellow: 'צהוב – לשים לב', red: 'אדום – בסיכון' }[l]; return '<span class="light l-' + l + '" title="' + t + '" aria-label="' + t + '"></span>'; }
  var STATUS = { passed: ['עבר', 'c-ok'], failed: ['נכשל', 'c-bad'], pending: ['בתהליך', 'c-na'], notStarted: ['טרם נבחן', 'c-na'], removed: ['הוסר', 'c-na'] };
  function stChip(s) { var x = STATUS[s.status] || ['', 'c-na']; var cls = x[1]; if (s.status === 'pending' && s.req != null && s.req > 65) cls = s.req > 100 ? 'c-bad' : 'c-warn'; return '<span class="chip ' + cls + '">' + x[0] + '</span>'; }
  function simTag(r) { return r.edited ? ' <span class="chip c-sim" title="יש סימולציה לחניך זה">סימולציה</span>' : ''; }

  // ---------- נתונים ----------
  function compute() {
    var d = S.data;
    S.rows = (d.roster || []).map(function (r) {
      var st = r.master_id && d.students[r.master_id];
      if (!st) return { id: 'nm:' + r.roster_name, name: r.roster_name, missing: true, cls: '', light: 'yellow', subjects: {}, slots: [] };
      var c = E.computeStudent(d, st, S.store.edits[st.id]);
      c.name = r.roster_name; c.masterName = st.name;
      return c;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, 'he'); });
  }
  function filtered() {
    var f = S.f, q = f.q.trim();
    return S.rows.filter(function (r) {
      if (q && r.name.indexOf(q) < 0) return false;
      if (f.cls && String(r.cls) !== f.cls) return false;
      if (f.light && r.light !== f.light) return false;
      return true;
    });
  }
  function filtersHtml(extra) {
    var classes = Array.from(new Set(S.rows.map(function (r) { return r.cls; }).filter(function (x) { return x !== '' && x != null; }))).sort(function (a, b) { return a - b; });
    return '<div class="filters">' +
      '<input type="search" id="fq" placeholder="חיפוש שם..." value="' + esc(S.f.q) + '">' +
      '<select id="fcls"><option value="">כל הכיתות</option>' + classes.map(function (c) { return '<option value="' + c + '"' + (String(c) === S.f.cls ? ' selected' : '') + '>כיתה ' + c + '</option>'; }).join('') + '</select>' +
      '<select id="flight"><option value="">כל הרמזורים</option>' + [['green', 'ירוק'], ['yellow', 'צהוב'], ['red', 'אדום']].map(function (x) { return '<option value="' + x[0] + '"' + (S.f.light === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<span class="muted small" id="fcount"></span>' + (extra || '') + '</div>';
  }
  function bindFilters() {
    var re = function () { render(); var el = $('fq'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } };
    if ($('fq')) $('fq').oninput = function (e) { S.f.q = e.target.value; re(); };
    if ($('fcls')) $('fcls').onchange = function (e) { S.f.cls = e.target.value; render(); };
    if ($('flight')) $('flight').onchange = function (e) { S.f.light = e.target.value; render(); };
  }

  // ---------- ניווט ----------
  var TABS = [['dash', 'דשבורד'], ['grid', 'גיליון מיפוי'], ['bagrut', 'זכאות לבגרות'], ['exc', 'מצטיינים'], ['acad', 'תעודה אקדמית'], ['hitech', 'הייטק'], ['recs', 'המלצות מקצועיות'], ['plans', 'תוכניות התערבות'], ['compare', 'השוואה למאסטר']];
  function renderTabs() {
    $('tabs').innerHTML = TABS.map(function (t) { return '<button data-v="' + t[0] + '" class="' + (S.view === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
    Array.prototype.forEach.call($('tabs').querySelectorAll('button'), function (b) { b.onclick = function () { S.view = b.dataset.v; try { localStorage.setItem('bagrut-pnimiya:view', S.view); } catch (e) {} renderTabs(); render(); window.scrollTo(0, 0); }; });
  }
  function renderBanner() {
    var n = S.rows.filter(function (r) { return r.edited; }).length;
    var b = $('simBanner');
    if (!n) { b.hidden = true; return; }
    b.hidden = false;
    b.innerHTML = 'מצב סימולציה: ל-' + n + ' חניכים יש שינויים שלא מגיעים מהמאסטר. <button class="btn small sim" id="resetAll">חזרה לנתוני המאסטר לכולם</button>';
    $('resetAll').onclick = function () { if (confirm('למחוק את כל הסימולציות ולחזור לנתוני המאסטר? ההערות ותוכניות ההתערבות יישארו.')) { S.store.edits = {}; saveStore(); refresh(); } };
  }
  function render() {
    var v = $('view');
    if (!S.data) { v.innerHTML = '<div class="card empty">' + esc(S.grade.pendingNote || 'אין עדיין נתונים לשכבה הזו.') + '</div>'; return; }
    ({ dash: renderDash, grid: renderGrid, bagrut: renderBagrut, exc: renderExc, acad: renderAcad, hitech: renderHitech, recs: renderRecs, plans: renderPlans, compare: renderCompare }[S.view] || renderDash)(v);
    Array.prototype.forEach.call(v.querySelectorAll('[data-st]'), function (el) { el.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); openStudent(el.dataset.st, el.dataset.code); }; });
    if ($('fcount')) $('fcount').textContent = filtered().length + ' חניכים';
  }
  function refresh() { compute(); renderBanner(); render(); if (S.modalId) openStudent(S.modalId, null, true); }

  // ---------- דשבורד ----------
  function barRow(label, ours, grade, max, unit) {
    unit = unit || '';
    var w = function (x) { return Math.max(0, Math.min(100, x / max * 100)); };
    return '<div class="bar-row"><div class="lbl">' + esc(label) + '</div>' +
      '<div class="bar-line" title="הפנימייה: ' + fmt(ours, 1) + unit + '"><span class="bar-tag">פנימייה</span><div class="bar-track"><div class="bar-fill" style="width:' + w(ours) + '%;background:var(--ours)"></div></div><span class="bar-val">' + fmt(ours, 1) + unit + '</span></div>' +
      (grade != null ? '<div class="bar-line" title="השכבה כולה: ' + fmt(grade, 1) + unit + '"><span class="bar-tag">שכבה</span><div class="bar-track"><div class="bar-fill" style="width:' + w(grade) + '%;background:var(--grade)"></div></div><span class="bar-val">' + fmt(grade, 1) + unit + '</span></div>' : '') +
      '</div>';
  }
  function renderDash(v) {
    var rows = S.rows.filter(function (r) { return !r.missing; });
    var n = rows.length, gs = S.data.grade_stats;
    var cnt = function (f) { return rows.filter(f).length; };
    var green = cnt(function (r) { return r.light === 'green'; }), yellow = cnt(function (r) { return r.light === 'yellow'; }), red = cnt(function (r) { return r.light === 'red'; });
    var good = cnt(function (r) { return r.chance === 'good_chance' || r.chance === 'eligible'; });
    var acad = cnt(function (r) { return r.academic; });
    var excAny = cnt(function (r) { return r.exc === 'has_chance' || r.exc === 'slight_chance'; });
    var tots = rows.filter(function (r) { return r.total != null; });
    var avg = tots.reduce(function (a, r) { return a + r.total; }, 0) / (tots.length || 1);
    var gAvg = gs && gs.total_n ? gs.total_sum / gs.total_n : null;
    var gGood = gs ? pct(gs.graduation.good_chance || 0, gs.n) : null;
    var gAcad = gs ? pct(gs.academic, gs.n) : null;
    var gExc = gs ? pct((gs.excellency.has_chance || 0) + (gs.excellency.slight_chance || 0), gs.n) : null;
    var missing = S.rows.filter(function (r) { return r.missing; });

    var h = '<div class="kpis">' +
      kpi(n, 'חניכים במעקב', missing.length ? missing.length + ' לא נמצאו במאסטר' : '') +
      kpi('<span class="light l-green"></span> ' + green, 'ירוק – במסלול', pct(green, n) + '%') +
      kpi('<span class="light l-yellow"></span> ' + yellow, 'צהוב – לשים לב', pct(yellow, n) + '%') +
      kpi('<span class="light l-red"></span> ' + red, 'אדום – בסיכון', pct(red, n) + '%') +
      kpi(fmt(avg, 1), 'ממוצע כללי (פנימייה)', gAvg != null ? 'שכבה: ' + fmt(gAvg, 1) : '') +
      kpi(pct(good, n) + '%', 'סיכוי טוב לבגרות', gGood != null ? 'שכבה: ' + gGood + '%' : '') +
      kpi(acad, 'עומדים בתעודה אקדמית', pct(acad, n) + '%' + (gAcad != null ? ' · שכבה: ' + gAcad + '%' : '')) +
      kpi(excAny, 'בדרך למצטיינים', pct(excAny, n) + '%' + (gExc != null ? ' · שכבה: ' + gExc + '%' : '')) +
      '</div>';

    // השוואה לשכבה
    h += '<div class="two"><div class="card"><h2>הפנימייה מול השכבה כולה</h2>' +
      '<div class="legend"><span><i class="sw" style="background:var(--ours)"></i>פנימייה (' + n + ')</span><span><i class="sw" style="background:var(--grade)"></i>השכבה כולה במאסטר (' + (gs ? gs.n : '–') + ')</span></div><div class="bars">' +
      barRow('סיכוי טוב לבגרות', pct(good, n), gGood, 100, '%') +
      barRow('ממוצע כללי', avg, gAvg, 100) +
      barRow('תעודה אקדמית', pct(acad, n), gAcad, 100, '%') +
      barRow('בדרך למצטיינים', pct(excAny, n), gExc, 100, '%') +
      '</div></div>';

    // דורשים תשומת לב
    var attention = rows.filter(function (r) { return r.light === 'red'; }).concat(rows.filter(function (r) { return r.light === 'yellow'; }));
    h += '<div class="card"><h2>דורשים תשומת לב</h2><div class="scroll" style="max-height:420px"><table class="t"><thead><tr><th></th><th>חניך/ה</th><th>כיתה</th><th>מה מדאיג</th><th>תוכנית</th></tr></thead><tbody>' +
      (attention.length ? attention.map(function (r) {
        var plan = (S.store.notes[r.id] && S.store.notes[r.id].plan || []).filter(function (p) { return p.status !== 'done'; }).length;
        return '<tr><td>' + lightDot(r.light) + '</td><td class="name" data-st="' + r.id + '">' + esc(r.name) + simTag(r) + '</td><td>' + esc(r.cls) + '</td><td class="small">' + esc(reasons(r).join(' · ')) + '</td><td>' + (plan ? '<span class="chip c-ok">' + plan + ' פעולות</span>' : '<span class="chip c-bad">אין</span>') + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="empty">אין חניכים בסיכון</td></tr>') +
      '</tbody></table></div></div></div>';

    // לפי מקצוע
    var subj = {};
    rows.forEach(function (r) {
      Object.values(r.subjects).forEach(function (s) {
        if (!s.participated || s.units == null) return;
        var x = subj[s.code] = subj[s.code] || { code: s.code, name: s.name, n: 0, ws: 0, wsn: 0, passed: 0, failed: 0, risk: 0 };
        x.n++; if (s.ws != null) { x.ws += s.ws; x.wsn++; }
        if (s.status === 'passed') x.passed++; else if (s.status === 'failed') x.failed++; else if (s.req != null && s.req > 65) x.risk++;
      });
    });
    var sl = Object.values(subj).sort(function (a, b) { return (b.failed + b.risk) - (a.failed + a.risk) || b.n - a.n; });
    h += '<div class="two"><div class="card"><h2>מצב לפי מקצוע</h2><div class="legend"><span><i class="sw" style="background:var(--ours)"></i>ממוצע פנימייה</span><span><i class="sw" style="background:var(--grade)"></i>ממוצע שכבה</span></div><div class="scroll"><table class="t"><thead><tr><th>מקצוע</th><th>חניכים</th><th>ממוצע (פנימייה מול שכבה)</th><th>עברו</th><th>בסיכון</th><th>נכשלו</th></tr></thead><tbody>' +
      sl.map(function (x) {
        var g = gs && gs.subjects[x.code]; var gws = g && g.ws_n ? g.ws_sum / g.ws_n : null; var ows = x.wsn ? x.ws / x.wsn : null;
        return '<tr><td><b>' + esc(x.name) + '</b></td><td>' + x.n + '</td><td style="min-width:170px">' +
          '<div class="bar-line" title="פנימייה: ' + fmt(ows, 1) + '"><div class="bar-track"><div class="bar-fill" style="width:' + (ows || 0) + '%;background:var(--ours)"></div></div><span class="bar-val">' + fmt(ows, 1) + '</span></div>' +
          (gws != null ? '<div class="bar-line" title="שכבה: ' + fmt(gws, 1) + '"><div class="bar-track"><div class="bar-fill" style="width:' + gws + '%;background:var(--grade)"></div></div><span class="bar-val">' + fmt(gws, 1) + '</span></div>' : '') +
          '</td><td>' + x.passed + '</td><td>' + (x.risk ? '<span class="chip c-warn">' + x.risk + '</span>' : '0') + '</td><td>' + (x.failed ? '<span class="chip c-bad">' + x.failed + '</span>' : '0') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">"בסיכון" = עוד לא הושלם, וכדי לעבור צריך יותר מ-65 בשאלונים שנשארו.</p></div>';

    // לפי כיתה
    var cl = {};
    rows.forEach(function (r) {
      var x = cl[r.cls] = cl[r.cls] || { cls: r.cls, n: 0, sum: 0, sn: 0, green: 0, yellow: 0, red: 0 };
      x.n++; if (r.total != null) { x.sum += r.total; x.sn++; } x[r.light]++;
    });
    h += '<div class="card"><h2>מצב לפי כיתה</h2><div class="legend"><span><i class="light l-green"></i>ירוק</span><span><i class="light l-yellow"></i>צהוב</span><span><i class="light l-red"></i>אדום</span></div><div class="scroll"><table class="t"><thead><tr><th>כיתה</th><th>חניכים</th><th>ממוצע</th><th>ממוצע כל הכיתה</th><th>רמזור</th></tr></thead><tbody>' +
      Object.values(cl).sort(function (a, b) { return a.cls - b.cls; }).map(function (x) {
        var g = gs && gs.classes[String(x.cls)];
        return '<tr><td><b>' + esc(x.cls) + '</b></td><td>' + x.n + '</td><td>' + fmt(x.sn ? x.sum / x.sn : null, 1) + '</td><td class="muted">' + (g && g.total_n ? fmt(g.total_sum / g.total_n, 1) + ' (' + g.n + ')' : '–') + '</td><td><div class="stack" title="ירוק ' + x.green + ' · צהוב ' + x.yellow + ' · אדום ' + x.red + '">' +
          (x.green ? '<div style="flex:' + x.green + ';background:#2e9e5b"></div>' : '') + (x.yellow ? '<div style="flex:' + x.yellow + ';background:#f2b705"></div>' : '') + (x.red ? '<div style="flex:' + x.red + ';background:#d93025"></div>' : '') +
          '</div><span class="small muted">' + x.green + ' / ' + x.yellow + ' / ' + x.red + '</span></td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
    v.innerHTML = h;
  }
  function kpi(v, k, d) { return '<div class="kpi"><div class="v">' + v + '</div><div class="k">' + esc(k) + '</div>' + (d ? '<div class="d">' + esc(d) + '</div>' : '') + '</div>'; }
  function reasons(r) {
    var out = [];
    if (r.missing) return ['לא נמצא במאסטר'];
    if (r.chance === 'moderate_chance' || r.chance === 'slight_chance') out.push('תחזית: ' + L[r.chance]);
    r.slots.forEach(function (s) {
      if (s.status === 'failed') out.push(s.name + ' – נכשל');
      else if (s.status === 'pending' && s.req != null && s.req > 65) out.push(s.name + ' – צריך ' + (s.req > 100 ? 'יותר מ-100' : s.req));
    });
    if (!r.electives.length) out.push('אין מקצוע מוגבר 5 יח"ל');
    if (r.potential < E.MIN_UNITS) out.push('רק ' + r.potential + ' יח"ל צפויות');
    return out;
  }

  // ---------- גיליון מיפוי ----------
  function subjectOrder() {
    var d = S.data, seen = {}, order = [];
    S.rows.forEach(function (r) { Object.values(r.subjects).forEach(function (s) { if (s.participated) seen[s.code] = true; }); });
    (d.master.required_subjects_slots || []).forEach(function (slot) { slot.forEach(function (c) { if (seen[c] && order.indexOf(c) < 0) order.push(c); }); });
    var rest = Object.keys(seen).filter(function (c) { return order.indexOf(c) < 0; });
    var name = function (c) { return d.code_to_subject[c].name; };
    rest.filter(function (c) { return !d.code_to_subject[c].is_internal; }).sort(function (a, b) { return name(a).localeCompare(name(b), 'he'); }).forEach(function (c) { order.push(c); });
    rest.filter(function (c) { return d.code_to_subject[c].is_internal; }).forEach(function (c) { order.push(c); });
    return order;
  }
  function renderGrid(v) {
    var rows = filtered(), order = subjectOrder(), d = S.data;
    var qcols = {};
    order.forEach(function (c) {
      var set = {};
      S.rows.forEach(function (r) { var s = r.subjects[c]; if (s && s.participated) (s.used || []).concat(s.missing || []).forEach(function (q) { set[q] = 1; }); });
      qcols[c] = Object.keys(set).sort();
    });
    var full = S.gridMode === 'full';
    var extra = '<button class="btn ghost small" id="gm">' + (full ? 'תצוגה מקוצרת (רק מקצועות)' : 'תצוגה מלאה (כל השאלונים)') + '</button>';
    var h = filtersHtml(extra) +
      '<div class="legend"><span><i class="sw" style="background:#e8f6ee"></i>עבר (55+)</span><span><i class="sw" style="background:#fde8e6"></i>נכשל (מתחת ל-55)</span><span><i class="sw" style="background:#f1f2f4"></i>טרם נבחן</span><span><i class="sw" style="background:var(--sim-bg);border:2px dashed var(--sim)"></i>ציון צפוי / סימולציה</span><span class="muted">לחיצה על תא פותחת את כרטיס החניך לעריכה</span></div>';
    h += '<div class="grid-wrap"><table class="grid"><thead><tr class="r1"><th class="sticky" rowspan="2">חניך/ה</th><th rowspan="2">כיתה</th><th rowspan="2">רמזור</th><th rowspan="2">ממוצע</th><th rowspan="2">יח"ל</th>';
    order.forEach(function (c) { var span = full ? qcols[c].length + 1 : 1; h += '<th class="sub-sep" colspan="' + span + '" title="' + esc(d.code_to_subject[c].name) + '">' + esc(d.code_to_subject[c].name) + '</th>'; });
    h += '</tr><tr class="r2">';
    order.forEach(function (c) { h += '<th class="sub-sep">יח"ל/ציון</th>'; if (full) qcols[c].forEach(function (q) { h += '<th>' + q + '</th>'; }); });
    h += '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr><td class="sticky" data-st="' + r.id + '" title="' + esc(r.name) + '">' + esc(r.name) + (r.edited ? ' ✎' : '') + '</td><td>' + esc(r.cls) + '</td><td>' + lightDot(r.light) + '</td><td>' + fmt(r.total, 1) + '</td><td>' + (r.missing ? '' : r.passedUnits + '/' + r.potential) + '</td>';
      order.forEach(function (c) {
        var s = r.subjects[c];
        if (!s || !s.participated) { h += '<td class="sum sub-sep s-todo" data-st="' + r.id + '" data-code="' + c + '">' + (s && s.removed ? 'הוסר' : '') + '</td>'; if (full) qcols[c].forEach(function () { h += '<td></td>'; }); return; }
        var cls = s.status === 'passed' ? 's-pass' : (s.status === 'failed' ? 's-fail' : '');
        var txt = s.units != null ? (s.units + ' | ' + (s.ws != null ? fmt(s.ws, 0) : '–')) : (s.status === 'passed' ? '✓' : '…');
        var tip = s.name + ' · ' + (STATUS[s.status] || [''])[0] + (s.req != null ? ' · צריך ' + s.req + ' בשאר השאלונים' : '');
        h += '<td class="sum sub-sep ' + cls + (s.edited ? ' s-sim' : '') + '" data-st="' + r.id + '" data-code="' + c + '" title="' + esc(tip) + '">' + txt + '</td>';
        if (full) qcols[c].forEach(function (q) {
          var inG = (s.used || []).indexOf(q) >= 0 || (s.missing || []).indexOf(q) >= 0;
          if (!inG) { h += '<td></td>'; return; }
          var sc = r.scores[q];
          if (!sc) { h += '<td class="q s-todo" data-st="' + r.id + '" data-code="' + c + '" title="טרם נבחן">טרם</td>'; return; }
          var k = sc.score >= E.PASS ? 's-pass' : 's-fail';
          if (sc.src === 'expected') k = 's-exp s-sim'; else if (sc.src === 'edit') k += ' s-sim';
          var unused = (s.used || []).indexOf(q) < 0;
          h += '<td class="q ' + k + '" data-st="' + r.id + '" data-code="' + c + '" title="' + esc(q + ': ' + sc.score + (sc.src === 'expected' ? ' (צפוי)' : '') + (unused ? ' – לא נכלל בחישוב' : '')) + '">' + sc.score + '</td>';
        });
      });
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    v.innerHTML = h; bindFilters();
    $('gm').onclick = function () { S.gridMode = full ? 'short' : 'full'; render(); };
  }

  // ---------- מסלולי זכאות ----------
  function trackTable(head, rows, rowFn, note) {
    return (note ? '<div class="note-box small">' + note + '</div>' : '') + filtersHtml() + '<div class="scroll"><table class="t"><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map(rowFn).join('') : '<tr><td colspan="' + head.length + '" class="empty">אין חניכים להצגה</td></tr>') + '</tbody></table></div>';
  }
  var CH_ORDER = { slight_chance: 0, moderate_chance: 1, good_chance: 2, eligible: 3 };
  function renderBagrut(v) {
    var rows = filtered().filter(function (r) { return !r.missing; }).sort(function (a, b) { return (CH_ORDER[a.chance] - CH_ORDER[b.chance]) || ({ red: 0, yellow: 1, green: 2 }[a.light] - { red: 0, yellow: 1, green: 2 }[b.light]); });
    var slotHead = (S.data.master.required_subjects_slots || []).map(function (slot) { var c = slot.find(function (x) { return S.data.code_to_subject[x]; }); return esc(S.data.code_to_subject[c] ? S.data.code_to_subject[c].name.replace(' כללי', '') : c); });
    v.innerHTML = trackTable(['', 'חניך/ה', 'כיתה', 'תחזית'].concat(slotHead).concat(['מוגבר 5 יח"ל', 'יח"ל (עברו/צפוי)', 'ממוצע', 'מה חסר']), rows, function (r) {
      return '<tr><td>' + lightDot(r.light) + '</td><td class="name" data-st="' + r.id + '">' + esc(r.name) + simTag(r) + '</td><td>' + esc(r.cls) + '</td><td>' + chanceChip(r.chance) + '</td>' +
        r.slots.map(function (s) { return '<td data-st="' + r.id + '" data-code="' + s.code + '" style="cursor:pointer" title="' + esc(s.name + (s.req != null ? ' · צריך ' + s.req : '')) + '">' + stChip(s) + (s.status === 'pending' && s.req != null ? ' <span class="small muted">' + (s.req > 100 ? '100+' : s.req) + '</span>' : '') + '</td>'; }).join('') +
        '<td>' + (r.electives.length ? r.electives.map(function (s) { return stChip(s).replace(/>[^<]+</, '>' + esc(s.name) + '<'); }).join(' ') : '<span class="chip c-bad">אין</span>') + '</td>' +
        '<td>' + r.passedUnits + ' / ' + r.potential + (r.potential < E.MIN_UNITS ? ' <span class="chip c-bad">מתחת ל-21</span>' : '') + '</td><td>' + fmt(r.total, 1) + '</td><td class="small">' + esc(reasons(r).join(' · ')) + '</td></tr>';
    }, 'תנאי הזכאות: ציון 55 לפחות בכל מקצועות החובה, לפחות 21 יחידות לימוד ומקצוע מוגבר אחד ברמת 5 יח"ל. התחזית לחניך בלי סימולציה מגיעה מהמאסטר כמו שהיא. לחניך עם סימולציה היא מחושבת אצלנו. המספר הקטן ליד "בתהליך" הוא הציון שצריך בשאלונים שנשארו כדי לעבור.');
    bindFilters();
  }
  function renderExc(v) {
    var rows = filtered().filter(function (r) { return !r.missing; }).sort(function (a, b) { return (b.total || 0) - (a.total || 0); });
    v.innerHTML = trackTable(['חניך/ה', 'כיתה', 'סטטוס', 'ממוצע', 'חסר עד 90', 'אנגלית', 'מתמטיקה', 'מה חסר'], rows, function (r) {
      var miss = [];
      if (r.eng < 5) miss.push('אנגלית 5 יח"ל');
      if (r.math < r.minMath) miss.push('מתמטיקה ' + r.minMath + '+ יח"ל');
      if ((r.total || 0) < 90) miss.push('ממוצע 90');
      return '<tr><td class="name" data-st="' + r.id + '">' + esc(r.name) + simTag(r) + '</td><td>' + esc(r.cls) + '</td><td>' + excChip(r.exc) + '</td><td>' + fmt(r.total, 1) + '</td><td>' + ((r.total || 0) >= 90 ? '✓' : fmt(90 - (r.total || 0), 1)) + '</td><td>' + yes(r.eng >= 5, r.eng + ' יח"ל', (r.eng || 0) + ' יח"ל') + '</td><td>' + yes(r.math >= r.minMath, r.math + ' יח"ל', (r.math || 0) + ' יח"ל') + '</td><td class="small">' + esc(miss.join(' · ') || 'עומד/ת בכל התנאים') + '</td></tr>';
    }, 'תנאים למצטיינים (כפי שהמאסטר מחשב): אנגלית 5 יח"ל, מתמטיקה ' + (S.data.master.min_excellency_math_study_units || 4) + ' יח"ל ומעלה, וממוצע משוקלל 90 ומעלה. ממוצע 85 עד 90 נחשב "סיכוי נמוך".');
    bindFilters();
  }
  function renderAcad(v) {
    var rows = filtered().filter(function (r) { return !r.missing; }).sort(function (a, b) { return (a.academic - b.academic) || a.name.localeCompare(b.name, 'he'); });
    v.innerHTML = trackTable(['חניך/ה', 'כיתה', 'תעודה אקדמית', 'אנגלית', 'מתמטיקה', 'ממוצע', 'מה חסר'], rows, function (r) {
      return '<tr><td class="name" data-st="' + r.id + '">' + esc(r.name) + simTag(r) + '</td><td>' + esc(r.cls) + '</td><td>' + yes(r.academic, 'עומד/ת', 'לא עומד/ת') + '</td><td>' + (r.eng || 0) + ' יח"ל</td><td>' + (r.math || 0) + ' יח"ל</td><td>' + fmt(r.total, 1) + '</td><td class="small">' + (r.academic ? '' : 'אנגלית ברמת 4 יח"ל לפחות') + '</td></tr>';
    }, 'במאסטר, התנאי שמבדיל בין החניכים הוא אנגלית ברמת 4 יח"ל ומעלה. החישוב שלנו יוצא זהה למאסטר אצל כל 70 החניכים.');
    bindFilters();
  }
  function renderHitech(v) {
    var rows = filtered().filter(function (r) { return !r.missing; }).sort(function (a, b) { return (b.hitech - a.hitech) || (b.math + b.eng) - (a.math + a.eng); });
    v.innerHTML = trackTable(['חניך/ה', 'כיתה', 'הייטק', 'מתמטיקה 5', 'אנגלית 5', 'מדעים/מחשבים 5', 'מה חסר'], rows, function (r) {
      var miss = []; if (r.math < 5) miss.push('מתמטיקה 5'); if (r.eng < 5) miss.push('אנגלית 5'); if (!r.sci5.length) miss.push('מקצוע מדעי/טכנולוגי 5 יח"ל');
      return '<tr><td class="name" data-st="' + r.id + '">' + esc(r.name) + simTag(r) + '</td><td>' + esc(r.cls) + '</td><td>' + yes(r.hitech, 'עומד/ת', 'לא') + '</td><td>' + yes(r.math >= 5, (r.math || 0) + '') + '</td><td>' + yes(r.eng >= 5, (r.eng || 0) + '') + '</td><td>' + (r.sci5.length ? r.sci5.map(function (s) { return esc(s.name); }).join(', ') : '–') + '</td><td class="small">' + esc(miss.join(' · ')) + '</td></tr>';
    }, 'במאסטר אף חניך בשכבה לא מסומן כרגע כזכאי להייטק. בסימולציה נבדקים מתמטיקה 5 יח"ל, אנגלית 5 יח"ל ומקצוע מדעי או מחשבים ברמת 5 יח"ל. <b>אם יש לכם הגדרה מדויקת יותר מהמשרד, אפשר לעדכן.</b>');
    bindFilters();
  }

  // ---------- תוכניות התערבות ----------
  function renderPlans(v) {
    var items = [];
    S.rows.forEach(function (r) { (S.store.notes[r.id] && S.store.notes[r.id].plan || []).forEach(function (p, i) { items.push({ r: r, p: p, i: i }); }); });
    var shown = items.filter(function (x) { return !S.planOpenOnly || x.p.status !== 'done'; }).sort(function (a, b) { return (a.p.until || '9999').localeCompare(b.p.until || '9999'); });
    var noPlan = S.rows.filter(function (r) { return r.light === 'red' && !(S.store.notes[r.id] && (S.store.notes[r.id].plan || []).some(function (p) { return p.status !== 'done'; })); });
    var h = '<div class="filters"><label><input type="checkbox" id="openOnly"' + (S.planOpenOnly ? ' checked' : '') + '> רק פעולות פתוחות</label><span class="muted small">' + shown.length + ' פעולות. להוספה: פותחים כרטיס חניך ⟵ "תוכנית התערבות"</span></div>';
    if (noPlan.length) h += '<div class="note-box">חניכים ברמזור אדום בלי תוכנית פתוחה: ' + noPlan.map(function (r) { return '<a href="#" data-st="' + r.id + '">' + esc(r.name) + '</a>'; }).join(' · ') + '</div>';
    var STAT = { open: 'פתוח', progress: 'בטיפול', done: 'בוצע' };
    h += '<div class="scroll"><table class="t"><thead><tr><th>חניך/ה</th><th>מה עושים</th><th>מקצוע</th><th>אחראי/ת</th><th>עד מתי</th><th>סטטוס</th></tr></thead><tbody>' +
      (shown.length ? shown.map(function (x) {
        var od = x.p.until && x.p.until < today() && x.p.status !== 'done';
        return '<tr><td class="name" data-st="' + x.r.id + '">' + esc(x.r.name) + '</td><td>' + esc(x.p.what) + '</td><td>' + esc(x.p.subject || '') + '</td><td>' + esc(x.p.who) + '</td><td class="' + (od ? 'overdue' : '') + '">' + heDate(x.p.until) + (od ? ' (עבר)' : '') + '</td><td><span class="chip ' + (x.p.status === 'done' ? 'c-ok' : x.p.status === 'progress' ? 'c-warn' : 'c-na') + '">' + STAT[x.p.status || 'open'] + '</span></td></tr>';
      }).join('') : '<tr><td colspan="6" class="empty">עוד אין פעולות. פותחים כרטיס חניך ומוסיפים תוכנית התערבות.</td></tr>') + '</tbody></table></div>';
    v.innerHTML = h;
    $('openOnly').onchange = function (e) { S.planOpenOnly = e.target.checked; render(); };
  }

  // ---------- המלצות מקצועיות ----------
  var ROLES = {
    coord: 'רכז הפנימייה + מחנך/ת',
    lcMgr: 'חני מירו – מנהלת מרכז הלמידה',
    lcCoord: 'רכזת מרכז הלמידה',
    kabas: 'רוני רובין – קב"ס',
    counsel: 'יועצת השכבה'
  };
  var REC_TYPES = [
    ['talk', 'שיחות ניעור / תיאום ציפיות'],
    ['group', 'קבוצות למידה במרכז הלמידה'],
    ['resit', 'מועד נוסף / שיפור ציון'],
    ['level', 'הגבהת רמה'],
    ['exc', 'מסלול מצוינות'],
    ['units', 'השלמת יחידות ומגמה']
  ];
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function qLabel(code, q) {
    var sub = S.data.code_to_subject[code]; if (!sub) return q;
    var a = null; Object.values(sub.hash_to_questionnaire_group || {}).some(function (g) { a = g.code_to_assignment && g.code_to_assignment[q]; return !!a; });
    return q + (a && a.exam_type ? ' (' + a.exam_type + ')' : '');
  }
  function buildRecs() {
    var out = [];
    var push = function (r, type, key, pri, why, what, subject, who, days) {
      out.push({ id: type + ':' + key + ':' + r.id, r: r, type: type, pri: pri, why: why, what: what, subject: subject || '', who: who, until: addDays(days || 14) });
    };
    S.rows.forEach(function (r) {
      if (r.missing) return;
      var subs = Object.values(r.subjects).filter(function (s) { return s.participated && s.units != null; });
      var failed = subs.filter(function (s) { return s.status === 'failed'; });
      var risky = subs.filter(function (s) { return s.status === 'pending' && s.req != null && s.req > 65; });
      var practice = subs.filter(function (s) { return s.status === 'pending' && s.req != null && s.req >= 60; });
      var slotFail = r.slots.filter(function (s) { return s.status === 'failed'; });
      var weak = r.chance === 'moderate_chance' || r.chance === 'slight_chance';
      // 1. שיחת ניעור / תיאום ציפיות
      if (weak || slotFail.length || failed.length + risky.length >= 2) {
        var why = [];
        if (weak) why.push('תחזית לבגרות: ' + L[r.chance]);
        if (failed.length) why.push('נכשל/ה ב: ' + failed.map(function (s) { return s.name; }).join(', '));
        if (risky.length) why.push('צריך ציון גבוה ב: ' + risky.map(function (s) { return s.name + ' (' + (s.req > 100 ? '100+' : s.req) + ')'; }).join(', '));
        var high = r.chance === 'slight_chance' || slotFail.length > 0;
        push(r, 'talk', 'x', high ? 1 : 2, why.join(' · '),
          'שיחת ניעור ותיאום ציפיות: מה המצב, מה צריך כדי להגיע לבגרות, ומה החניך/ה מתחייב/ת לעשות', '', ROLES.coord, high ? 7 : 14);
      }
      // 2. קבוצות למידה (מקובצות בהמשך לפי מקצוע)
      practice.concat(failed).forEach(function (s) {
        var need = s.status === 'failed' ? 'נכשל/ה – ציון ' + fmt(s.ws, 0) : 'צריך ' + (s.req > 100 ? 'יותר מ-100' : s.req) + ' בשאלונים שנשארו';
        var level = s.status === 'failed' || s.req > 80 ? 'strong' : 'practice';
        var next = (s.missing || []).map(function (q) { return qLabel(s.code, q); }).join(', ');
        out.push({ id: 'group:' + s.code + ':' + r.id, r: r, type: 'group', pri: level === 'strong' ? 1 : 2, code: s.code, units: s.units, level: level,
          why: need + (next ? ' · שאלונים פתוחים: ' + next : ''), what: 'שיבוץ לקבוצת ' + (level === 'strong' ? 'חיזוק' : 'תרגול') + ' ב' + s.name + ' (' + s.units + ' יח"ל) במרכז הלמידה',
          subject: s.name, who: ROLES.lcMgr, until: addDays(10) });
      });
      // 3. מועד נוסף / שיפור
      failed.forEach(function (s) {
        push(r, 'resit', s.code, s.isRequired ? 1 : 2, s.name + ': ציון משוקלל ' + fmt(s.ws, 0) + ' (צריך 55)',
          'רישום למועד נוסף / שיפור ציון ב' + s.name + ' ובדיקה איזה שאלון הכי כדאי לשפר', s.name, ROLES.lcCoord, 14);
      });
      // 4. הגבהת רמה
      var en = r.subjects['016'], ma = r.subjects['035'];
      if (!r.academic && en && en.participated && r.eng && r.eng < 4 && (en.ws || 0) >= 75)
        push(r, 'level', 'eng', 2, 'אנגלית ' + r.eng + ' יח"ל עם ציון ' + fmt(en.ws, 0) + '. עם 4 יח"ל אנגלית מקבלים תעודה אקדמית',
          'לבדוק מעבר לאנגלית 4 יח"ל (תעודה אקדמית)', 'אנגלית', ROLES.counsel, 21);
      if (ma && ma.participated && r.math && r.math < 4 && (ma.ws || 0) >= 90)
        push(r, 'level', 'math', 3, 'מתמטיקה ' + r.math + ' יח"ל עם ציון ' + fmt(ma.ws, 0),
          'לבדוק מעבר למתמטיקה 4 יח"ל', 'מתמטיקה', ROLES.counsel, 21);
      // 5. מצוינות
      if ((r.total || 0) >= 85 && (r.exc !== 'has_chance' || r.total < 92)) {
        var gap = [];
        if (r.eng < 5) gap.push('אנגלית 5 יח"ל');
        if (r.math < r.minMath) gap.push('מתמטיקה ' + r.minMath + ' יח"ל');
        if (r.total < 90) gap.push('עוד ' + fmt(90 - r.total, 1) + ' נקודות בממוצע');
        if (gap.length) push(r, 'exc', 'x', 3, 'ממוצע ' + fmt(r.total, 1) + ' · חסר: ' + gap.join(', '),
          'קבוצת מצוינות: תוכנית לשיפור ציונים' + (r.eng < 5 || r.math < r.minMath ? ' ובדיקת הגבהת רמה' : ''), '', ROLES.lcMgr, 21);
      }
      // 6. השלמת יחידות / מגמה
      if (!r.electives.length || r.potential < E.MIN_UNITS) {
        var u = [];
        if (!r.electives.length) u.push('אין מקצוע מוגבר של 5 יח"ל');
        if (r.potential < E.MIN_UNITS) u.push('צפויות רק ' + r.potential + ' יח"ל (צריך 21)');
        push(r, 'units', 'x', 1, u.join(' · '), 'בדיקה מול היועצת: שיבוץ למגמה / השלמת יחידות כדי להגיע לזכאות', '', ROLES.counsel, 10);
      }
    });
    return out;
  }
  function inPlan(rec) { var n = S.store.notes[rec.r.id]; return !!(n && (n.plan || []).some(function (p) { return p.rec === rec.id; })); }
  function addRec(rec) {
    if (inPlan(rec)) return false;
    getNotes(rec.r.id).plan.push({ what: rec.what, subject: rec.subject, who: rec.who, until: rec.until, status: 'open', rec: rec.id });
    return true;
  }
  function renderRecs(v) {
    var all = buildRecs();
    var ids = {}; filtered().forEach(function (r) { ids[r.id] = 1; });
    var recs = all.filter(function (x) { return ids[x.r.id]; });
    S.recType = S.recType || 'talk';
    var PRI = { 1: ['דחוף', 'c-bad'], 2: ['חשוב', 'c-warn'], 3: ['כדאי', 'c-na'] };
    var count = function (t) { return recs.filter(function (x) { return x.type === t; }).length; };
    var h = filtersHtml() +
      '<div class="note-box">ההמלצות נבנות אוטומטית מהציונים במאסטר. הן הצעה לשיקול דעת, לא החלטה. לחיצה על "לתוכנית" מוסיפה פעולה לתוכנית ההתערבות של החניך/ה, ושם אפשר לשנות אחראי ותאריך.</div>' +
      '<div class="rec-types">' + REC_TYPES.map(function (t) {
        return '<button class="rec-type' + (S.recType === t[0] ? ' on' : '') + '" data-rt="' + t[0] + '">' + t[1] + ' <b>' + count(t[0]) + '</b></button>';
      }).join('') + '</div>';
    var list = recs.filter(function (x) { return x.type === S.recType; });
    var btn = function (x) { return inPlan(x) ? '<span class="in-plan"><span class="chip c-ok">✓ בתוכנית</span><button class="undo" data-undo="' + esc(x.id) + '" title="הוצאה מתוכנית ההתערבות והחזרה להמלצות">ביטול</button></span>' : '<button class="btn small" data-add="' + esc(x.id) + '">+ לתוכנית</button>'; };
    if (S.recType === 'group') {
      var groups = {};
      list.forEach(function (x) { var k = x.code + '|' + x.units; (groups[k] = groups[k] || { code: x.code, name: x.subject, units: x.units, items: [] }).items.push(x); });
      Object.values(groups).forEach(function (g) { g.items.sort(function (a, b) { return a.pri - b.pri || a.r.name.localeCompare(b.r.name, 'he'); }); g.strong = g.items.filter(function (x) { return x.level === 'strong'; }).length; });
      var gl = Object.values(groups).sort(function (a, b) { return b.items.length - a.items.length || b.strong - a.strong; });
      h += '<p class="muted small">כל קבוצה = מקצוע + רמת יח"ל. ליד כל חניך/ה מסומן אם צריך <b>חיזוק</b> (נכשל/ה או צריך/ה יותר מ-80 בשאלונים שנשארו) או <b>תרגול</b> (צריך/ה 60–80). אחראית: ' + esc(ROLES.lcMgr) + ' (בניית הקבוצה), ' + esc(ROLES.lcCoord) + ' (שיבוץ ונוכחות).</p>';
      h += gl.length ? '<div class="rec-groups">' + gl.map(function (g, gi) {
        var left = g.items.filter(function (x) { return !inPlan(x); }).length;
        return '<div class="card rec-group"><div class="rec-gh"><h2>' + esc(g.name) + ' ' + g.units + ' יח"ל</h2><span class="chip c-na">' + g.items.length + ' חניכים</span></div>' +
          '<ul class="rec-list">' + g.items.map(function (x) { return '<li><span><a href="#" class="rname" data-st="' + x.r.id + '" data-code="' + x.code + '">' + esc(x.r.name) + '</a> <span class="muted small">כיתה ' + esc(x.r.cls) + '</span> <span class="chip ' + (x.level === 'strong' ? 'c-bad' : 'c-warn') + '">' + (x.level === 'strong' ? 'חיזוק' : 'תרגול') + '</span><br><span class="small">' + esc(x.why) + '</span></span>' + btn(x) + '</li>'; }).join('') + '</ul>' +
          (left ? '<button class="btn ghost small" data-addg="' + gi + '">+ הוספת כל הקבוצה לתוכניות (' + left + ')</button>' : '<span class="chip c-ok">כל הקבוצה בתוכנית</span>') + '</div>';
      }).join('') + '</div>' : '<div class="card empty">אין כרגע חניכים שצריכים קבוצת למידה.</div>';
      S._groups = gl;
    } else {
      list.sort(function (a, b) { return a.pri - b.pri || a.r.name.localeCompare(b.r.name, 'he'); });
      var who = list.length ? list[0].who : '';
      h += '<div class="card"><h2>' + esc((REC_TYPES.find(function (t) { return t[0] === S.recType; }) || [])[1]) + '</h2>' +
        (list.length ? '<p class="muted small">אחראי/ת מוצע/ת: ' + esc(who) + '. תאריך יעד מוצע: דחוף – שבוע, חשוב – שבועיים, כדאי – 3 שבועות.</p>' +
          '<div class="scroll"><table class="t rec-t"><thead><tr><th>עדיפות</th><th>חניך/ה</th><th>כיתה</th><th>למה</th><th>מה מומלץ</th><th></th></tr></thead><tbody>' +
          list.map(function (x) {
            return '<tr><td><span class="chip ' + PRI[x.pri][1] + '">' + PRI[x.pri][0] + '</span></td><td class="name" data-st="' + x.r.id + '">' + esc(x.r.name) + '</td><td>' + esc(x.r.cls) + '</td><td class="small">' + esc(x.why) + '</td><td class="small">' + esc(x.what) + '</td><td>' + btn(x) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          (list.some(function (x) { return !inPlan(x); }) ? '<button class="btn ghost small" id="addAllRecs" style="margin-top:10px">+ הוספת כל הרשימה לתוכניות</button>' : '')
          : '<div class="empty">אין המלצות מהסוג הזה כרגע.</div>') + '</div>';
    }
    v.innerHTML = h;
    bindFilters();
    var byId = {}; recs.forEach(function (x) { byId[x.id] = x; });
    var done = function (n) { saveStore(); render(); if (n) toast(n === 1 ? 'נוספה פעולה לתוכנית ההתערבות' : 'נוספו ' + n + ' פעולות לתוכניות ההתערבות'); };
    Array.prototype.forEach.call(v.querySelectorAll('[data-rt]'), function (b) { b.onclick = function () { S.recType = b.dataset.rt; render(); }; });
    Array.prototype.forEach.call(v.querySelectorAll('[data-add]'), function (b) { b.onclick = function () { done(addRec(byId[b.dataset.add]) ? 1 : 0); }; });
    Array.prototype.forEach.call(v.querySelectorAll('[data-undo]'), function (b) { b.onclick = function () { var x = byId[b.dataset.undo]; var n = S.store.notes[x.r.id]; n.plan = n.plan.filter(function (p) { return p.rec !== x.id; }); saveStore(); render(); toast(x.r.name + ' הוחזר/ה להמלצות'); }; });
    Array.prototype.forEach.call(v.querySelectorAll('[data-addg]'), function (b) { b.onclick = function () { var n = 0; S._groups[+b.dataset.addg].items.forEach(function (x) { if (addRec(x)) n++; }); done(n); }; });
    if ($('addAllRecs')) $('addAllRecs').onclick = function () { if (!confirm('להוסיף ' + list.filter(function (x) { return !inPlan(x); }).length + ' פעולות לתוכניות ההתערבות?')) return; var n = 0; list.forEach(function (x) { if (addRec(x)) n++; }); done(n); };
  }
  function toast(msg) {
    var t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  // ---------- השוואה למאסטר ----------
  function renderCompare(v) {
    var d = S.data, all = [];
    S.rows.forEach(function (r) { if (r.missing) return; var g = E.compareWithMaster(d, d.students[r.id]); if (g.length) all.push({ r: r, g: g }); });
    var rep = d.sync_report || {};
    var h = '<div class="card"><h2>בדיקת התאמה למאסטר</h2><p>המערכת מחשבת בעצמה כל חניך לפי הכללים, בלי סימולציות, ומשווה את התוצאה למאסטר. נבדקים: ציון משוקלל, ציון נדרש למעבר, עבר/לא עבר, ממוצע כללי, יחידות, תחזית זכאות, מצטיינים, תעודה אקדמית והייטק.</p>' +
      '<div class="kpis">' + kpi(S.rows.filter(function (r) { return !r.missing; }).length - all.length, 'חניכים בלי שום פער', '') + kpi(all.length, 'חניכים עם פער', '') + '</div>';
    if (all.length) {
      h += '<div class="scroll"><table class="t"><thead><tr><th>חניך/ה</th><th>מה שונה</th><th>אצלנו</th><th>במאסטר</th></tr></thead><tbody>' +
        all.map(function (x) { return x.g.map(function (g, i) { return '<tr>' + (i === 0 ? '<td class="name" rowspan="' + x.g.length + '" data-st="' + x.r.id + '">' + esc(x.r.name) + '</td>' : '') + '<td>' + esc(g.what) + '</td><td>' + esc(g.ours) + '</td><td>' + esc(g.theirs) + '</td></tr>'; }).join(''); }).join('') + '</tbody></table></div>';
      h += '<p class="muted small">חשוב: המערכת תמיד מציגה את התוצאה של המאסטר לחניך שאין לו סימולציה. הפערים כאן מראים רק איפה החישוב העצמאי שלנו שונה. זה רלוונטי כשעושים סימולציה.</p>';
    }
    h += '</div><div class="card"><h2>עדכון מהמאסטר</h2><p>עדכון אחרון: <b>' + esc(heDate(d.fetched_at)) + ' ' + esc((d.fetched_at || '').slice(11, 16)) + '</b>. ' +
      'זוהו ' + (rep.matched != null ? rep.matched : '–') + ' חניכים.</p>' +
      (rep.unmatched && rep.unmatched.length ? '<p class="c-bad chip">לא זוהו: ' + esc(rep.unmatched.join(', ')) + '</p>' : '') +
      (rep.new_pins && rep.new_pins.length ? '<p>זוהו לראשונה: ' + esc(rep.new_pins.join(', ')) + '</p>' : '') +
      (rep.missing_in_master && rep.missing_in_master.length ? '<p class="chip c-warn">כבר לא מופיעים במאסטר: ' + esc(rep.missing_in_master.join(', ')) + '</p>' : '') +
      '</div>';
    v.innerHTML = h;
  }

  // ---------- כרטיס חניך ----------
  function getEd(id) { var e = S.store.edits[id] = S.store.edits[id] || { scores: {}, groups: {} }; e.scores = e.scores || {}; e.groups = e.groups || {}; return e; }
  function cleanEd(id) { var e = S.store.edits[id]; if (e && !Object.keys(e.scores).length && !Object.keys(e.groups).length) delete S.store.edits[id]; }
  function getNotes(id) { var n = S.store.notes[id] = S.store.notes[id] || { text: '', plan: [] }; n.plan = n.plan || []; return n; }

  function openStudent(id, focusCode, keepScroll) {
    var r = S.rows.find(function (x) { return x.id === id; });
    if (!r) return;
    S.modalId = id;
    var m = $('modal'), body = $('modalBody');
    var scrollY = keepScroll ? m.scrollTop : 0;
    if (r.missing) { body.innerHTML = '<div class="st-head"><h2>' + esc(r.name) + '</h2></div><div class="note-box">החניך/ה לא נמצא/ה במאסטר.</div>' + notesHtml(r); m.hidden = false; bindNotes(r); return; }
    var d = S.data, st = d.students[id], ed = S.store.edits[id] || { scores: {}, groups: {} };
    var h = '<div class="st-head"><h2>' + lightDot(r.light) + ' ' + esc(r.name) + '</h2><div class="muted small">כיתה ' + esc(r.cls) + ' · במאסטר: ' + esc(r.masterName) + '</div></div>' +
      '<div class="st-stats">' + chanceChip(r.chance) + ' <span class="chip c-na">ממוצע ' + fmt(r.total, 2) + '</span> <span class="chip c-na">יח"ל: ' + r.passedUnits + ' עברו / ' + r.potential + ' צפויות</span> ' +
      '<span class="chip c-na">מצטיינים: ' + esc(L[r.exc]) + '</span> ' + yes(r.academic, 'תעודה אקדמית ✓', 'בלי תעודה אקדמית') + ' ' + yes(r.hitech, 'הייטק ✓', 'בלי הייטק') + '</div>';
    if (r.edited) {
      var base = E.computeStudent(d, st, null);
      h += '<div class="note-box" style="background:var(--sim-bg);color:var(--sim)"><b>סימולציה פעילה.</b> לפני השינויים: ' + esc(L[base.chance]) + ', ממוצע ' + fmt(base.total, 2) + ', ' + base.passedUnits + '/' + base.potential + ' יח"ל. ' +
        '<button class="btn small sim" id="resetSt">חזרה לנתוני המאסטר</button></div>';
    } else h += '<p class="muted small">כאן אפשר לשנות ציון, להוסיף ציון צפוי, לשנות רמת יחידות או להוסיף מקצוע/מגמה. הכל נשמר אוטומטית ומשפיע מיד על הזכאות. הנתונים המקוריים של המאסטר לא משתנים.</p>';
    var rs = reasons(r); if (rs.length) h += '<div class="note-box small"><b>מה דורש תשומת לב:</b> ' + esc(rs.join(' · ')) + '</div>';

    // מקצועות
    h += '<h3 style="color:var(--orange)">מקצועות וציונים</h3>';
    var codes = Object.keys(r.subjects);
    r.slots.forEach(function (s) { if (codes.indexOf(s.code) < 0 && s.status === 'notStarted') codes.push(s.code); });
    var reqOrder = [].concat.apply([], d.master.required_subjects_slots || []);
    codes.sort(function (a, b) {
      var sa = d.code_to_subject[a], sb = d.code_to_subject[b];
      var ka = sa.is_internal ? 3 : (reqOrder.indexOf(a) >= 0 ? 0 : 1), kb = sb.is_internal ? 3 : (reqOrder.indexOf(b) >= 0 ? 0 : 1);
      return ka - kb || (reqOrder.indexOf(a) - reqOrder.indexOf(b)) || sa.name.localeCompare(sb.name, 'he');
    });
    codes.forEach(function (c) { h += subjectHtml(r, c, ed); });
    var avail = Object.keys(d.code_to_subject).filter(function (c) { return codes.indexOf(c) < 0 || (r.subjects[c] && r.subjects[c].removed); });
    h += '<div class="row" style="margin:8px 0 16px"><select id="addSubj"><option value="">+ הוספת מקצוע / מגמה...</option>' +
      avail.map(function (c) { return '<option value="' + c + '">' + esc(d.code_to_subject[c].name) + '</option>'; }).join('') + '</select></div>';
    h += notesHtml(r);
    body.innerHTML = h; m.hidden = false; m.scrollTop = scrollY;
    if (focusCode) { var el = body.querySelector('[data-subj="' + focusCode + '"]'); if (el) { el.classList.add('focus'); el.scrollIntoView({ block: 'center' }); } }
    bindStudent(r); bindNotes(r);
  }
  function subjectHtml(r, c, ed) {
    var d = S.data, sub = d.code_to_subject[c], s = r.subjects[c];
    var groups = sub.hash_to_questionnaire_group;
    var cur = s && s.participated ? s.hash : '';
    var opts = '<option value="">' + (s && s.removed ? 'הוסר' : 'טרם נבחר מסלול') + '</option>' + Object.keys(groups).map(function (hh) {
      var g = groups[hh]; return '<option value="' + hh + '"' + (hh === cur ? ' selected' : '') + '>' + (g.study_units != null ? g.study_units + ' יח"ל · ' : '') + esc(g.name) + '</option>';
    }).join('') + (sub.is_required ? '' : '<option value="none"' + (s && s.removed ? ' selected' : '') + '>הסרת המקצוע</option>');
    var grpEdited = ed.groups && ed.groups[c] !== undefined;
    var h = '<div class="subj" data-subj="' + c + '"><div class="subj-h"><b>' + esc(sub.name) + '</b>' + (sub.is_required ? '<span class="chip c-na">חובה</span>' : sub.is_internal ? '<span class="chip c-na">פנימי</span>' : '<span class="chip c-na">בחירה</span>') +
      '<select data-grp="' + c + '" title="רמה / מסלול">' + opts + '</select>' + (grpEdited ? '<button class="reset small" data-rgrp="' + c + '" style="border:0;background:none;color:var(--sim);text-decoration:underline;cursor:pointer">החזרת המסלול המקורי</button>' : '') +
      (s && s.participated ? stChip(s) + (s.ws != null ? ' <span class="chip c-na">ציון משוקלל ' + fmt(s.ws, 1) + '</span>' : '') + (s.req != null ? ' <span class="chip ' + (s.req > 65 ? 'c-warn' : 'c-na') + '">צריך ' + (s.req > 100 ? 'יותר מ-100 (לא אפשרי)' : s.req) + ' בשאר כדי לעבור</span>' : '') + (s.rex != null && s.rex <= 100 ? ' <span class="chip c-na small">ל-90: ' + s.rex + '</span>' : '') : '') +
      '</div>';
    if (s && s.participated) {
      var g = groups[s.hash];
      var qs = Object.keys(g.code_to_assignment);
      h += '<div class="qs">' + qs.map(function (q) {
        var a = g.code_to_assignment[q], sc = r.scores[q], ms = S.data.students[r.id].code_to_score[q];
        var isEd = ed.scores && Object.prototype.hasOwnProperty.call(ed.scores, q);
        var inUse = (s.used || []).indexOf(q) >= 0, isMiss = (s.missing || []).indexOf(q) >= 0;
        var tag = inUse ? '' : (isMiss ? 'חסר' : (sc ? 'לא נכלל' : 'חלופה'));
        return '<div class="qbox' + (isMiss ? ' miss' : '') + (isEd ? ' edit' : '') + '"><div class="qh"><b>' + q + '</b><span>' + Math.round(a.weight * 100) + '% · ' + esc(a.exam_type) + (a.requirement_type && a.requirement_type !== 'חובה' ? ' · ' + esc(a.requirement_type) : '') + '</span></div>' +
          '<div class="qi"><input type="number" min="0" max="100" inputmode="numeric" data-q="' + q + '" value="' + (sc ? sc.score : '') + '" placeholder="טרם" aria-label="ציון ' + q + '">' +
          '<label class="small"><input type="checkbox" data-exp="' + q + '"' + (sc && sc.src === 'expected' ? ' checked' : '') + '> צפוי</label>' +
          (tag ? '<span class="small muted">' + tag + '</span>' : '') +
          (isEd ? '<button class="reset" data-rq="' + q + '">' + (ms ? 'מקור: ' + ms.score : 'מחיקה') + '</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  }
  function bindStudent(r) {
    var body = $('modalBody'), id = r.id;
    if ($('resetSt')) $('resetSt').onclick = function () { if (confirm('לבטל את כל הסימולציה של ' + r.name + '?')) { delete S.store.edits[id]; saveStore(); refresh(); } };
    Array.prototype.forEach.call(body.querySelectorAll('input[data-q]'), function (inp) {
      inp.onchange = function () {
        var q = inp.dataset.q, val = inp.value.trim(), e = getEd(id);
        var exp = body.querySelector('input[data-exp="' + q + '"]').checked;
        var ms = S.data.students[id].code_to_score[q];
        if (val === '') { if (ms) e.scores[q] = { score: null }; else delete e.scores[q]; }
        else {
          var n = Math.max(0, Math.min(100, Math.round(+val)));
          if (ms && ms.score === n && !exp) delete e.scores[q]; else e.scores[q] = { score: n, expected: exp };
        }
        cleanEd(id); saveStore(); refresh();
      };
      inp.onkeydown = function (ev) { if (ev.key === 'Enter') inp.blur(); };
    });
    Array.prototype.forEach.call(body.querySelectorAll('input[data-exp]'), function (cb) {
      cb.onchange = function () {
        var q = cb.dataset.exp, e = getEd(id), inp = body.querySelector('input[data-q="' + q + '"]');
        if (inp.value.trim() === '') { if (cb.checked) { inp.focus(); } return; }
        e.scores[q] = { score: Math.round(+inp.value), expected: cb.checked };
        var ms = S.data.students[id].code_to_score[q]; if (ms && ms.score === e.scores[q].score && !cb.checked) delete e.scores[q];
        cleanEd(id); saveStore(); refresh();
      };
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-rq]'), function (b) { b.onclick = function () { var e = getEd(id); delete e.scores[b.dataset.rq]; cleanEd(id); saveStore(); refresh(); }; });
    Array.prototype.forEach.call(body.querySelectorAll('select[data-grp]'), function (sel) {
      sel.onchange = function () {
        var c = sel.dataset.grp, e = getEd(id), st = S.data.students[id], ev = st.code_to_subject_evaluations[c], base = ev ? ev.selected_evaluation : null;
        var val = sel.value || null;
        if (val === base) delete e.groups[c]; else e.groups[c] = val;
        cleanEd(id); saveStore(); refresh();
      };
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-rgrp]'), function (b) { b.onclick = function () { var e = getEd(id); delete e.groups[b.dataset.rgrp]; cleanEd(id); saveStore(); refresh(); }; });
    if ($('addSubj')) $('addSubj').onchange = function (ev) {
      var c = ev.target.value; if (!c) return;
      var g = S.data.code_to_subject[c].hash_to_questionnaire_group, hs = Object.keys(g);
      hs.sort(function (a, b) { return (g[b].study_units || 0) - (g[a].study_units || 0); });
      var e = getEd(id); e.groups[c] = hs[0]; saveStore(); refresh();
      setTimeout(function () { var el = $('modalBody').querySelector('[data-subj="' + c + '"]'); if (el) { el.classList.add('focus'); el.scrollIntoView({ block: 'center' }); } }, 30);
    };
  }

  // ---------- הערות ותוכנית ----------
  function notesHtml(r) {
    var n = S.store.notes[r.id] || { text: '', plan: [] };
    var subjOpts = function (sel) { return '<option value=""></option>' + Object.values(r.subjects || {}).filter(function (s) { return s.participated && !s.isInternal; }).map(function (s) { return '<option' + (s.name === sel ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '<option' + (sel === 'כללי' ? ' selected' : '') + '>כללי</option>'; };
    return '<h3 style="color:var(--orange)">הערות</h3><textarea id="stNotes" placeholder="הערות על החניך/ה...">' + esc(n.text || '') + '</textarea>' +
      '<h3 style="color:var(--orange)">תוכנית התערבות</h3><div class="scroll"><table class="t plan-table"><thead><tr><th>מה עושים</th><th>מקצוע</th><th>אחראי/ת</th><th>עד מתי</th><th>סטטוס</th><th></th></tr></thead><tbody>' +
      (n.plan || []).map(function (p, i) {
        return '<tr><td><input data-pi="' + i + '" data-pf="what" value="' + esc(p.what) + '"></td><td><select data-pi="' + i + '" data-pf="subject">' + subjOpts(p.subject) + '</select></td><td><input data-pi="' + i + '" data-pf="who" value="' + esc(p.who) + '"></td><td><input type="date" data-pi="' + i + '" data-pf="until" value="' + esc(p.until) + '"></td><td><select data-pi="' + i + '" data-pf="status"><option value="open"' + (p.status === 'open' || !p.status ? ' selected' : '') + '>פתוח</option><option value="progress"' + (p.status === 'progress' ? ' selected' : '') + '>בטיפול</option><option value="done"' + (p.status === 'done' ? ' selected' : '') + '>בוצע</option></select></td><td><button class="btn ghost small" data-pdel="' + i + '" aria-label="מחיקה">✕</button></td></tr>';
      }).join('') + '</tbody></table></div><button class="btn small" id="addPlan" style="margin-top:8px">+ הוספת פעולה</button>';
  }
  function bindNotes(r) {
    var id = r.id, body = $('modalBody');
    $('stNotes').onchange = function (e) { getNotes(id).text = e.target.value; saveStore(); };
    Array.prototype.forEach.call(body.querySelectorAll('[data-pf]'), function (el) {
      el.onchange = function () { var p = getNotes(id).plan[+el.dataset.pi]; p[el.dataset.pf] = el.value; saveStore(); if (S.view === 'plans' || S.view === 'dash') render(); };
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-pdel]'), function (b) { b.onclick = function () { if (!confirm('למחוק את הפעולה?')) return; getNotes(id).plan.splice(+b.dataset.pdel, 1); saveStore(); openStudent(id, null, true); render(); }; });
    $('addPlan').onclick = function () { getNotes(id).plan.push({ what: '', who: '', until: '', status: 'open', subject: '' }); saveStore(); openStudent(id, null, true); var ins = body.querySelectorAll('[data-pf="what"]'); if (ins.length) ins[ins.length - 1].focus(); };
  }
  function closeModal() { $('modal').hidden = true; S.modalId = null; render(); }

  // ---------- גיבוי ----------
  function backup() {
    var blob = new Blob([JSON.stringify({ app: 'bagrut-pnimiya', grade: S.grade.key, saved_at: new Date().toISOString(), store: S.store }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'גיבוי-מעקב-בגרויות-' + S.grade.label + '-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
  }
  function restore(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var j = JSON.parse(fr.result);
        if (j.app !== 'bagrut-pnimiya' || !j.store) throw new Error('bad');
        if (j.grade !== S.grade.key && !confirm('הגיבוי שייך לשכבה אחרת. לטעון בכל זאת?')) return;
        if (!confirm('הגיבוי יחליף את ההערות, התוכניות והסימולציות הנוכחיות. להמשיך?')) return;
        S.store = j.store; S.store.edits = S.store.edits || {}; S.store.notes = S.store.notes || {}; saveStore(); refresh();
        alert('הגיבוי נטען.');
      } catch (e) { alert('הקובץ לא נראה כמו גיבוי של המערכת.'); }
    };
    fr.readAsText(file);
  }

  // ---------- התחלה ----------
  function setGrade(key) {
    S.grade = CFG.grades.find(function (g) { return g.key === key; }) || CFG.grades[0];
    try { localStorage.setItem('bagrut-pnimiya:grade', S.grade.key); } catch (e) {}
    S.data = (window.MASTER_DATA || {})[S.grade.key] || null;
    loadStore();
    $('syncInfo').textContent = (RO ? 'צפייה בלבד · ' : '') + 'שכבת ' + S.grade.label + ' · ' + (S.data ? 'עודכן מהמאסטר: ' + heDate(S.data.fetched_at) + ' ' + (S.data.fetched_at || '').slice(11, 16) : 'אין עדיין נתונים');
    S.rows = []; if (S.data) compute();
    renderTabs(); renderBanner(); render();
  }
  function loadGradeScripts(done) {
    if (P) return loadFromPortal(done);
    var left = CFG.grades.length;
    CFG.grades.forEach(function (g) {
      var s = document.createElement('script'); s.src = 'data/' + g.key + '.js?v=' + Date.now();
      s.onload = s.onerror = function () { if (--left === 0) done(); };
      document.head.appendChild(s);
    });
  }
  /* טעינה מהפורטל: נתוני המאסטר פעם אחת, והשינויים בהאזנה חיה (כשמישהו אחר בצוות משנה — זה מתעדכן גם כאן) */
  function loadFromPortal(done) {
    P.secureDb().then(function (x) {
      var left = CFG.grades.length * 2, fin = function () { if (--left === 0) done(); };
      CFG.grades.forEach(function (g) {
        x.dbm.get(x.dbm.ref(x.rdb, 'portal/bogeret/secure/master/' + g.key)).then(function (sn) {
          try { var v = sn.val(); if (v) { window.MASTER_DATA = window.MASTER_DATA || {}; window.MASTER_DATA[g.key] = JSON.parse(v); } } catch (e) {}
          fin();
        }).catch(fin);
        var first = true;
        x.dbm.onValue(x.dbm.ref(x.rdb, 'portal/bogeret/secure/master/store/' + g.key), function (sn) {
          var txt = sn.val() || 'null';
          try { REMOTE[g.key] = JSON.parse(txt); } catch (e) { REMOTE[g.key] = null; }
          if (first) { first = false; fin(); return; }
          if (txt === LAST_SENT[g.key]) return;
          if (S.grade && S.grade.key === g.key && S.data) { loadStore(); refresh(); }
        }, function () { if (first) { first = false; fin(); } });
      });
    }).catch(function () { done(); });
  }
  function init() {
    try { S.view = localStorage.getItem('bagrut-pnimiya:view') || 'dash'; } catch (e) {}
    $('gradeSel').innerHTML = CFG.grades.map(function (g) { return '<option value="' + g.key + '">' + g.label + '</option>'; }).join('');
    var gk = CFG.grades[0].key; try { gk = localStorage.getItem('bagrut-pnimiya:grade') || gk; } catch (e) {}
    if (!CFG.grades.some(function (g) { return g.key === gk; })) gk = CFG.grades[0].key;
    $('gradeSel').value = gk;
    $('gradeSel').onchange = function (e) { setGrade(e.target.value); };
    $('btnBackup').onclick = backup;
    $('fileRestore').onchange = function (e) { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; };
    $('modalX').onclick = closeModal;
    $('modal').onclick = function (e) { if (e.target === $('modal')) closeModal(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });
    loadGradeScripts(function () { setGrade(gk); });
  }
  init();
})();
