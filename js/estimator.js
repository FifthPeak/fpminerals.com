/* FP Minerals royalty revenue estimator.
   Average new horizontal well per Texas area (public RRC data), priced on EIA's
   published monthly outlook or the visitor's own flat prices. All math runs in the browser. */
(function () {
  'use strict';
  var root = document.getElementById('calc'); if (!root || !document.getElementById('estChart')) return;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = null, area = null, NM = 360;
  var st = { acreMode: 'net', roy: 0.1875, royLbl: '3/16', pm: 'outlook', oilChg: 0, gasChg: 0, month: 1 };
  var shown = { m: 0, c: 0 }, curBase = null, curScen = null, drawn = null;

  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function money2(n) { return n < 100 ? '$' + n.toFixed(2) : money(n); }
  function moneyK(n) { return n >= 1000 ? '$' + (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : '$' + Math.round(n); }
  function num(el, lo, hi, dflt) { var v = parseFloat(String(el.value).replace(/[$,]/g, '')); if (!isFinite(v)) v = dflt; return Math.max(lo, Math.min(hi, v)); }
  function parseFrac(s) {
    s = String(s || '').trim().replace(/\s+/g, '');
    if (!s) return NaN;
    if (/%$/.test(s)) return parseFloat(s) / 100;
    var m = s.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); if (m) return +m[1] / +m[2];
    var v = parseFloat(s); return v > 1 ? v / 100 : v;
  }
  function fracLbl(r) {
    var map = { '0.125': '1/8', '0.1875': '3/16', '0.2': '1/5', '0.25': '1/4' };
    return map[String(r)] || (+(r * 100).toFixed(2) + '%');
  }

  /* slider position (0..1000) <-> month, square-root scale so the busy early years get room */
  function posToMonth(p) { return Math.max(1, Math.min(NM, Math.round(1 + (NM - 1) * Math.pow(p / 1000, 2)))); }
  function monthToPos(m) { return Math.round(1000 * Math.sqrt((m - 1) / (NM - 1))); }
  function xOf(m, W) { return W * Math.sqrt((m - 1) / (NM - 1)); }

  /* ---------- inputs ---------- */
  function nri() {
    var net;
    if (st.acreMode === 'net') net = num($('#estNet'), 0, 640, 0);
    else { var f = parseFrac($('#estFrac').value); net = num($('#estGross'), 0, 100000, 0) * (isFinite(f) ? Math.max(0, Math.min(1, f)) : 0); net = Math.min(640, net); }
    var roy = st.roy === 'custom' ? num($('#estRoyCustom'), 0, 50, 0) / 100 : st.roy;
    var heirs = +$('#estHeirs').value;
    return { net: net, roy: roy, heirs: heirs, nri: net / 640 * roy / heirs };
  }

  /* ---------- prices ---------- */
  function priceArrays() {
    var P = D.prices, oil = [], gas = [];
    for (var k = 0; k < NM; k++) {
      if (st.pm === 'flat') { oil.push(num($('#estOilP'), 0, 250, 70)); gas.push(num($('#estGasP'), 0, 20, 3)); }
      else { oil.push(k < P.wti.length ? P.wti[k] : P.tailWti); gas.push(k < P.hh.length ? P.hh[k] : P.tailHh); }
    }
    return { oil: oil, gas: gas };
  }

  /* monthly royalty dollars for this owner */
  function stream(n, pr, oilMul, gasMul) {
    var a = area, out = new Float64Array(NM), T = D.taxes, keep = (1 - T.adValorem);
    for (var k = 0; k < NM; k++) {
      var oilPx = Math.max(0, pr.oil[k] * oilMul + a.oilDiff);
      var gasPx = Math.max(0, pr.gas[k] * gasMul * a.gasPct);
      var v = a.oil[k] * oilPx * (1 - T.oilSev) + a.gas[k] * gasPx * (1 - T.gasSev);
      out[k] = v * keep * n;
    }
    return out;
  }
  function cum(arr, m) { var s = 0; for (var k = 0; k < m; k++) s += arr[k]; return s; }

  /* ---------- chart ---------- */
  var svg = $('#estChart'), W = 360, H = 210, PL = 44, PR = 10, PT = 14, PB = 30;
  var gw = W - PL - PR, gh = H - PT - PB, gGrid, gAxis, pBaseArea, pBase, pArea, pLine, gMark, mLine, mDot, mTip, mTipT, mTipBg, ymax = 1;
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function initChart() {
    var defs = el('defs', {}, svg), lg = el('linearGradient', { id: 'estFill', x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': '#314D4A', 'stop-opacity': .32 }, lg); el('stop', { offset: 1, 'stop-color': '#314D4A', 'stop-opacity': .02 }, lg);
    gGrid = el('g', { class: 'ec-grid' }, svg); gAxis = el('g', { class: 'ec-axis' }, svg);
    var g = el('g', { transform: 'translate(' + PL + ' ' + PT + ')' }, svg);
    pBaseArea = el('path', { class: 'ec-barea' }, g);
    pArea = el('path', { class: 'ec-area', fill: 'url(#estFill)' }, g);
    pBase = el('path', { class: 'ec-base' }, g);
    pLine = el('path', { class: 'ec-line' }, g);
    gMark = el('g', { class: 'ec-mark' }, g);
    mLine = el('line', { y1: 0, y2: gh }, gMark); mDot = el('circle', { r: 5.5 }, gMark);
    mTip = el('g', { class: 'ec-tip' }, gMark); mTipBg = el('rect', { rx: 3, height: 20, y: -30 }, mTip); mTipT = el('text', { y: -16, 'text-anchor': 'middle' }, mTip);
    // drag on chart
    var drag = false;
    function at(e) { var r = svg.getBoundingClientRect(), x = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W - PL; var p = Math.max(0, Math.min(1, x / gw)); setMonth(posToMonth(p * 1000), true); }
    svg.addEventListener('pointerdown', function (e) { drag = true; svg.setPointerCapture && svg.setPointerCapture(e.pointerId); at(e); });
    svg.addEventListener('pointermove', function (e) { if (drag) at(e); });
    svg.addEventListener('pointerup', function () { drag = false; }); svg.addEventListener('pointercancel', function () { drag = false; });
  }
  function niceMax(v) { if (v <= 0) return 10; var st = v / 4, p = Math.pow(10, Math.floor(Math.log10(st))), f = st / p, steps = [1, 2, 2.5, 5, 10]; for (var i = 0; i < steps.length; i++) if (f <= steps[i]) return 4 * steps[i] * p; return 40 * p; }
  function axes() {
    gGrid.innerHTML = ''; gAxis.innerHTML = '';
    for (var i = 0; i <= 4; i++) {
      var y = PT + gh - gh * i / 4;
      el('line', { x1: PL, x2: PL + gw, y1: y, y2: y }, gGrid);
      var t = el('text', { x: PL - 6, y: y + 3.5, 'text-anchor': 'end' }, gAxis); t.textContent = moneyK(ymax * i / 4);
    }
    [[1, 'Mo 1'], [13, 'Yr 1'], [37, '3'], [61, '5'], [121, '10'], [241, '20'], [360, '30 yrs']].forEach(function (tk) {
      var x = PL + xOf(tk[0], gw), t = el('text', { x: x, y: H - 10, 'text-anchor': tk[0] === 1 ? 'start' : tk[0] === 360 ? 'end' : 'middle' }, gAxis); t.textContent = tk[1];
      el('line', { x1: x, x2: x, y1: PT + gh, y2: PT + gh + 4 }, gAxis);
    });
  }
  function pathFor(arr) {
    var d = '', step = 1;
    for (var m = 1; m <= NM; m += step) {
      var x = xOf(m, gw), y = gh - Math.min(1.02, arr[m - 1] / ymax) * gh;
      d += (m === 1 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
      step = m < 24 ? 1 : m < 120 ? 3 : 6;
      if (m + step > NM && m !== NM) step = NM - m;
    }
    return d;
  }
  function draw(base, scen, animate) {
    var peak = 0; for (var k = 0; k < NM; k++) peak = Math.max(peak, base[k], scen[k]);
    var newMax = niceMax(peak * 1.05);
    var from = drawn, to = { b: base, s: scen, y: newMax };
    function paint(b, s, y) {
      ymax = y; axes();
      var ls = pathFor(s), lb = pathFor(b);
      pLine.setAttribute('d', ls); pArea.setAttribute('d', ls + 'L' + gw + ',' + gh + 'L0,' + gh + 'Z');
      pBase.setAttribute('d', lb);
      var diff = st.oilChg !== 0 || st.gasChg !== 0;
      pBase.style.display = diff ? '' : 'none'; $('#estLegend').classList.toggle('on', diff);
      marker();
    }
    if (!animate || RM || !from) { paint(base, scen, newMax); drawn = to; return; }
    var t0 = performance.now(), dur = 650;
    var fb = from.b, fs = from.s, fy = from.y, mixB = new Float64Array(NM), mixS = new Float64Array(NM);
    (function tick(now) {
      var t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      for (var k = 0; k < NM; k++) { mixB[k] = fb[k] + (base[k] - fb[k]) * e; mixS[k] = fs[k] + (scen[k] - fs[k]) * e; }
      drawn = { b: mixB, s: mixS, y: fy + (newMax - fy) * e };
      paint(mixB, mixS, drawn.y);
      if (t < 1) requestAnimationFrame(tick); else drawn = to;
    })(t0);
  }
  function marker() {
    if (!curScen) return;
    var m = st.month, x = xOf(m, gw), v = (drawn ? drawn.s : curScen)[m - 1], y = gh - Math.min(1.02, v / ymax) * gh;
    mLine.setAttribute('x1', x); mLine.setAttribute('x2', x); mDot.setAttribute('cx', x); mDot.setAttribute('cy', y);
    mTipT.textContent = money(curScen[m - 1]) + '/mo';
    var tw = mTipT.textContent.length * 6.4 + 12, tx = Math.max(tw / 2 - PL + 2, Math.min(gw - tw / 2 + PR - 2, x));
    var ty = y < 36 ? y + 44 : y;
    mTip.setAttribute('transform', 'translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ')');
    mTipBg.setAttribute('x', -tw / 2); mTipBg.setAttribute('width', tw);
  }

  /* ---------- results ---------- */
  function tweenNums(to) {
    var from = { m: shown.m, c: shown.c };
    function put() { $('#estRMonth').textContent = money(shown.m); $('#estRCum').textContent = money(shown.c); }
    if (RM || !window.gsap) { shown.m = to.m; shown.c = to.c; put(); return; }
    window.gsap.to(shown, { m: to.m, c: to.c, duration: .55, ease: 'power3.out', overwrite: true, onUpdate: put });
  }
  function deltaTxt(a, b) {
    if (Math.abs(a - b) < 0.5) return '';
    var d = a - b, pct = b > 0 ? Math.round(d / b * 100) : 0;
    return (d < 0 ? '−' : '+') + money(Math.abs(d)) + ' (' + (pct > 0 ? '+' : '') + pct + '%) vs. before';
  }
  function whenTxt(m) {
    var y = Math.floor((m - 1) / 12), mo = (m - 1) % 12 + 1;
    var d = new Date(D.startYear, D.startMonth - 1 + m - 1, 1);
    var cal = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
    return (m <= 12 ? 'Month ' + m : 'Year ' + (y + 1) + ', month ' + mo) + ' <span>(' + cal + ' if it started next month)</span>';
  }
  function results() {
    var m = st.month;
    tweenNums({ m: curScen[m - 1], c: cum(curScen, m) });
    var diff = st.oilChg !== 0 || st.gasChg !== 0;
    $('#estRMonthD').textContent = diff ? deltaTxt(curScen[m - 1], curBase[m - 1]) : '';
    $('#estRCumD').textContent = diff ? deltaTxt(cum(curScen, m), cum(curBase, m)) : '';
    $('#estWhen').innerHTML = whenTxt(m);
    var y1 = cum(curScen, 12), y5 = cum(curScen, 60), all = cum(curScen, NM);
    $('#estSum').innerHTML = '<li><span>First year</span><b>' + money(y1) + '</b></li><li><span>First 5 years</span><b>' + money(y5) + '</b></li><li><span>All 30 years</span><b>' + money(all) + '</b></li>';
    marker();
  }

  /* ---------- recompute ---------- */
  function recompute(animate) {
    if (!D || !area) return;
    var n = nri();
    $('#estNriVal').textContent = n.nri > 0 ? (n.nri < 0.0001 ? n.nri.toExponential(2) : n.nri.toFixed(n.nri < 0.01 ? 6 : 5)) : '0';
    var roy = st.roy === 'custom' ? (+(n.roy * 100).toFixed(2) + '%') : st.royLbl;
    $('#estNriHow').textContent = (+n.net.toFixed(2)) + ' acres ÷ 640 × ' + roy + (n.heirs > 1 ? ' ÷ ' + n.heirs + ' heirs' : '');
    var pr = priceArrays();
    curBase = stream(n.nri, pr, 1, 1);
    curScen = stream(n.nri, pr, 1 + st.oilChg / 100, 1 + st.gasChg / 100);
    draw(curBase, curScen, animate);
    results();
  }

  function setMonth(m, fromChart) {
    st.month = m;
    if (fromChart) $('#estMonth').value = monthToPos(m);
    results();
  }

  /* ---------- wiring ---------- */
  function radio(group, btn) { $$('button', group).forEach(function (b) { b.classList.toggle('on', b === btn); b.setAttribute('aria-checked', b === btn ? 'true' : 'false'); }); }
  function pickArea(id, animate) {
    area = D.areas.filter(function (a) { return a.id === id; })[0] || D.areas[0];
    $$('#estAreas button').forEach(function (b) { var on = b.dataset.id === area.id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    $('#estAreaNote').textContent = area.blurb;
    recompute(animate);
  }
  function howText() {
    var P = D.prices;
    $('#estHowBody').innerHTML =
      '<p><b>The well.</b> For each area we took horizontal wells that started producing in 2023 or later, from the Texas Railroad Commission’s public production and completion records, scaled each one to a two-mile lateral, and used the middle-of-the-pack (median) well month by month. The first month is usually a partial month, so it starts lower. Past what’s been reported so far, we extend the curve with a standard decline. Your area: ' + area.wells + ' wells, first production ' + area.range + '.</p>' +
      '<p><b>Your share.</b> A two-mile well usually sits in a unit of about 640 acres. Your share is your net acres ÷ 640 × your royalty, split evenly among heirs.</p>' +
      '<p><b>Prices.</b> “Today’s outlook” uses the U.S. Energy Information Administration’s monthly forecast for oil (WTI) and natural gas (Henry Hub), published ' + P.asOfLong + ', then holds the last year’s average flat. We take ' + (area.oilDiff < 0 ? '$' + Math.abs(area.oilDiff) + ' a barrel off oil' : 'oil at the posted price') + ' for local pricing and count gas at ' + Math.round(area.gasPct * 100) + '% of Henry Hub (that includes the liquids that come out of it). Texas severance tax (4.6% oil, 7.5% gas) and about ' + Math.round(D.taxes.adValorem * 100) + '% for county property tax come off the top.</p>' +
      '<p><b>Real life varies.</b> Your well could be better or worse than average, start later, or share the unit differently. That’s what a phone call is for.</p>';
  }
  function wire() {
    var wrap = $('#estAreas');
    D.areas.forEach(function (a) { var b = document.createElement('button'); b.type = 'button'; b.dataset.id = a.id; b.setAttribute('role', 'radio'); b.textContent = a.name; b.addEventListener('click', function () { pickArea(a.id, true); howText(); }); wrap.appendChild(b); });
    $('#estAcreMode').addEventListener('click', function () {
      st.acreMode = st.acreMode === 'net' ? 'gross' : 'net';
      $('#estAcresNet').hidden = st.acreMode !== 'net'; $('#estAcresGross').hidden = st.acreMode === 'net';
      this.textContent = st.acreMode === 'net' ? 'I know my gross acres and fraction instead' : 'I know my net acres instead';
      recompute(true);
    });
    ['#estNet', '#estGross', '#estFrac', '#estRoyCustom', '#estOilP', '#estGasP'].forEach(function (s) { $(s).addEventListener('input', function () { recompute(true); }); });
    var heirs = $('#estHeirs');
    function heirsOut() { $('#estHeirsOut').textContent = heirs.value === '1' ? 'Just me' : heirs.value + ' people'; }
    heirs.addEventListener('input', function () { heirsOut(); recompute(true); });
    $('#estHeirsMinus').addEventListener('click', function () { heirs.value = Math.max(1, +heirs.value - 1); heirsOut(); recompute(true); });
    $('#estHeirsPlus').addEventListener('click', function () { heirs.value = Math.min(12, +heirs.value + 1); heirsOut(); recompute(true); });
    heirsOut();
    $$('#estRoy button').forEach(function (b) {
      b.addEventListener('click', function () {
        radio($('#estRoy'), b);
        if (b.dataset.r === 'custom') { st.roy = 'custom'; $('#estRoyCustomWrap').hidden = false; }
        else { st.roy = +b.dataset.r; st.royLbl = b.textContent; $('#estRoyCustomWrap').hidden = true; }
        recompute(true);
      });
    });
    $$('.seg button').forEach(function (b) {
      b.addEventListener('click', function () { radio(b.parentNode, b); st.pm = b.dataset.pm; $('#estFlat').hidden = st.pm !== 'flat'; asOf(); recompute(true); });
    });
    function chgOut() {
      var o = st.oilChg, g = st.gasChg;
      $('#estOilChgOut').textContent = (o > 0 ? '+' : o < 0 ? '−' : '') + Math.abs(o) + '%';
      $('#estGasChgOut').textContent = (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g) + '%';
      $$('#estScen button').forEach(function (b) { b.classList.toggle('on', +b.dataset.o === o && +b.dataset.g === g); });
    }
    $$('#estScen button').forEach(function (b) {
      b.addEventListener('click', function () { st.oilChg = +b.dataset.o; st.gasChg = +b.dataset.g; $('#estOilChg').value = st.oilChg; $('#estGasChg').value = st.gasChg; chgOut(); recompute(true); });
    });
    $('#estOilChg').addEventListener('input', function () { st.oilChg = +this.value; chgOut(); recompute(true); });
    $('#estGasChg').addEventListener('input', function () { st.gasChg = +this.value; chgOut(); recompute(true); });
    var ms = $('#estMonth'); ms.max = 1000; ms.min = 0; ms.value = 0;
    ms.addEventListener('input', function () { setMonth(posToMonth(+ms.value)); });
    // default flat prices = first year of the outlook, rounded
    var P = D.prices, o12 = 0, g12 = 0; for (var k = 0; k < 12; k++) { o12 += P.wti[k]; g12 += P.hh[k]; }
    $('#estOilP').value = Math.round(o12 / 12); $('#estGasP').value = (g12 / 12).toFixed(2);
  }
  function asOf() {
    var P = D.prices;
    $('#estAsOf').innerHTML = st.pm === 'outlook'
      ? 'Prices as of ' + P.asOfLong + ': oil starts near <b>$' + Math.round(P.wti[0]) + '</b> a barrel and gas near <b>$' + P.hh[0].toFixed(2) + '</b>, following the government’s monthly outlook (EIA).'
      : 'Your prices hold flat for the life of the well. Today’s outlook starts near $' + Math.round(P.wti[0]) + ' oil and $' + P.hh[0].toFixed(2) + ' gas.';
  }

  function start(data) {
    D = data; NM = D.months || 360;
    initChart(); wire(); asOf();
    pickArea(D.defaultArea || D.areas[0].id, false); howText();
  }
  var url = root.getAttribute('data-src') || 'data/revenue-curves.json';
  fetch(url, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(start).catch(function () {
    root.innerHTML = '<p class="est-plain">The estimator didn’t load. Give us a call at <a href="tel:+12144949819">214-494-9819</a> and we’ll walk through it with you.</p>';
  });
})();
