/* FP Minerals homepage: motion, map, calculator, forms (Netlify Forms). */
(function () {
  'use strict';
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var RM = reduced || !hasGsap;           // static mode
  if (RM) doc.classList.add('rm');
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  // Touch UI is decided by input, not viewport width, so a Fold or tablet
  // open at 900px+ still gets native scroll and unpinned sections.
  // A touch laptop with a mouse keeps the desktop pin: any-pointer:fine.
  function computeTouchUI() {
    var hoverNone = window.matchMedia('(hover: none)').matches;
    var isCoarse = window.matchMedia('(pointer: coarse)').matches;
    var hasFine = window.matchMedia('(any-pointer: fine)').matches;
    var hasTouch = ('ontouchstart' in window) || ((navigator.maxTouchPoints || 0) > 0);
    return hoverNone || isCoarse || (hasTouch && !hasFine);
  }
  var touchUI = computeTouchUI();
  if (touchUI) doc.classList.add('touch-ui');
  var lenis = null;

  /* Old production hashes from the April 2026 site */
  var HASH_ALIAS = { offer: 'lookup', approach: 'how', methodology: 'how', team: 'who', contact: 'valuation' };
  function applyHashAlias() {
    var id = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (!HASH_ALIAS[id]) return;
    var next = HASH_ALIAS[id];
    var url = location.pathname + location.search + '#' + next;
    if (history.replaceState) history.replaceState(null, '', url);
    else location.hash = next;
  }
  function scrollToHash() {
    applyHashAlias();
    var h = location.hash;
    if (!h || h.length < 2) return;
    var dest = h === '#lookup' ? $('#top') : $(h);
    if (!dest) return;
    var y = dest.getBoundingClientRect().top + (window.pageYOffset || 0) - (dest.id === 'top' ? 0 : 40);
    if (y < 0) y = 0;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    try { window.scrollTo(0, y); } catch (e) {}
    if (h === '#lookup' && $('#offercode')) setTimeout(function () { $('#offercode').focus({ preventScroll: true }); }, 200);
  }
  applyHashAlias();
  window.addEventListener('hashchange', function () { applyHashAlias(); });

  /* ---------- helpers ---------- */
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function moneyC(n) { return n >= 10000 ? '$' + (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K' : money(n); }
  function tween(obj, to, dur, onUpdate) {
    if (RM) { for (var k in to) obj[k] = to[k]; onUpdate(); return; }
    gsap.to(obj, Object.assign({ duration: dur, ease: 'power3.out', overwrite: true, onUpdate: onUpdate }, to));
  }

  /* ---------- forms (Netlify Forms, posted in the background) ---------- */
  function sendForm(form) {
    var body = new URLSearchParams(new FormData(form)).toString();
    return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
      .then(function (r) { if (!r.ok) throw new Error('bad status ' + r.status); });
  }

  /* valuation request form */
  (function () {
    var form = $('#valForm'), msg = $('#formMsg');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var btn = $('button[type=submit]', form);
      btn.classList.add('loading'); btn.disabled = true;
      var show = function (t, ok) {
        btn.classList.remove('loading'); btn.disabled = !!ok;
        msg.textContent = t; msg.style.display = 'block';
        if (!RM) gsap.fromTo(msg, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' });
      };
      sendForm(form).then(function () {
        form.reset();
        show('Thank you. We’ve got your request and we’ll be in touch within one business day. Need us sooner? Call 214-494-9819.', true);
      }).catch(function () {
        show('Something went wrong sending that. Please call us at 214-494-9819 or email hello@fpminerals.com.', false);
      });
    });
  })();

  /* hero offer-code form */
  (function () {
    var form = $('#lookup'), input = $('#offercode'), field = $('#codeField'), msg = $('#lookupMsg'), btn = $('#findBtn');
    if (!form) return;
    input.addEventListener('input', function () {
      input.value = input.value.toUpperCase().replace(/[^A-Z0-9\-]/g, '');
      field.classList.toggle('ok', input.value.replace(/-/g, '').length >= 6);
    });
    function say(t) {
      msg.innerHTML = '<div></div>'; msg.firstChild.textContent = t;
      requestAnimationFrame(function () { msg.classList.add('open'); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.replace(/-/g, '');
      msg.classList.remove('open');
      if (v.length < 4) {
        field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
        setTimeout(function () { say('Enter the code printed on your letter. No letter? Call 214-494-9819.'); }, 60);
        return;
      }
      btn.classList.add('loading'); btn.disabled = true;
      sendForm(form).then(function () {
        btn.classList.remove('loading');
        say('Got it. We’ll be in touch about your offer within one business day. Need us sooner? Call 214-494-9819.');
      }).catch(function () {
        btn.classList.remove('loading'); btn.disabled = false;
        say('Something went wrong sending that. Please call us at 214-494-9819.');
      });
    });
  })();

  /* ---------- FAQ accordion ---------- */
  (function () {
    var qs = $$('.q');
    function toggle(q, open) {
      var qa = q.parentNode;
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      qa.classList.toggle('open', open);
    }
    qs.forEach(function (q, i) {
      q.setAttribute('aria-controls', 'a' + i);
      q.nextElementSibling.id = 'a' + i;
      q.addEventListener('click', function () {
        var willOpen = q.getAttribute('aria-expanded') !== 'true';
        qs.forEach(function (o) { if (o !== q) toggle(o, false); });
        toggle(q, willOpen);
        if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, 800);
      });
    });
    if (qs[0]) toggle(qs[0], true);
  })();

  /* ---------- calculator ---------- */
  var calc = (function () {
    var monthly = $('#monthly'), heirs = $('#heirs'), decline = $('#decline');
    if (!monthly) return {};
    var bars = $('#bars'), state = { y1: 0, y5: 0, each: 0 }, shown = false;
    for (var i = 0; i < 5; i++) { var b = document.createElement('div'); b.className = 'bar'; b.innerHTML = '<span></span>'; bars.appendChild(b); }
    var barEls = $$('.bar', bars);
    function vals() {
      var m = Math.max(0, Math.min(1e6, parseFloat(monthly.value) || 0));
      var h = +heirs.value, d = +decline.value / 100;
      var yrs = [], tot = 0;
      for (var i = 0; i < 5; i++) { var y = m * 12 * Math.pow(1 - d, i); yrs.push(y); tot += y; }
      return { m: m, h: h, d: d, yrs: yrs, tot: tot };
    }
    function paintNums() {
      $('#rYear1').textContent = money(state.y1);
      $('#rYear5').textContent = money(state.y5);
      $('#rEach').textContent = money(state.each);
    }
    function update(first) {
      var v = vals();
      $('#monthlyOut').textContent = money(v.m) + ' / month';
      $('#heirsOut').textContent = v.h + (v.h === 1 ? ' person' : ' people');
      $('#declineOut').textContent = (v.d * 100).toFixed(0) + '% per year';
      $('#rHeirsTxt').textContent = v.h === 1 ? 'you' : 'each of ' + v.h;
      if (!shown && !first) shown = true;
      if (!shown) return;
      tween(state, { y1: v.yrs[0], y5: v.tot, each: v.tot / v.h }, .9, paintNums);
      var max = Math.max(v.yrs[0], 1);
      barEls.forEach(function (b, i) {
        b.style.height = (v.yrs[i] / max * 86) + '%';
        b.firstChild.textContent = moneyC(v.yrs[i]);
      });
    }
    [monthly, heirs, decline].forEach(function (el) { el.addEventListener('input', function () { update(); }); });
    var out = { reveal: function () { shown = true; update(); }, update: update };
    update(true);
    if (RM) { shown = true; update(); }
    return out;
  })();

  /* ---------- sticks diagram ---------- */
  var sticks = (function () {
    var g = $('#stickGroup'); if (!g) return {};
    var data = [
      ['Develop', 'The right to go onto the land, drill and produce the oil and gas.', '#314D4A', '#fff', 'Develop'],
      ['Lease', 'The right to sign an oil and gas lease with a company that wants to drill.', '#4d7470', '#fff', 'Lease'],
      ['Bonus', 'The upfront payment for signing a lease.', '#A4BECF', '#17282a', 'Bonus'],
      ['Delay rentals', 'Payments that can come while a lease is in place, before a well is drilled.', '#d9a85b', '#2a1d0c', 'Rentals'],
      ['Royalty', 'A share of what the oil and gas sells for, paid to you without paying the cost of drilling or operating.', '#9a5a36', '#fff', 'Royalty']
    ];
    var angles = [-26, -13, 0, 13, 26];
    var els = [], list = $('#stickList'), btns = [], cur = -1;
    data.forEach(function (d, i) {
      var wrap = svgEl('g', { class: 'stick', 'data-i': i, transform: 'rotate(0 0 27)' }, g);
      var inner = svgEl('g', {}, wrap);
      svgEl('rect', { class: 'body', x: -17, y: -245, width: 34, height: 290, rx: 17, fill: d[2] }, inner);
      svgEl('rect', { x: -12, y: -240, width: 5, height: 280, rx: 2.5, fill: 'rgba(255,255,255,.2)' }, inner);
      var t = svgEl('text', { x: 0, y: 0, 'text-anchor': 'middle', transform: 'translate(5 -120) rotate(-90)', fill: d[3] }, inner);
      t.style.fill = d[3]; t.textContent = d[4] || d[0];
      els.push({ wrap: wrap, inner: inner, a: angles[i] });
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = d[0]; li.appendChild(b); list.appendChild(li); btns.push(b);
      wrap.addEventListener('click', function () { pick(i); });
      if (fine) wrap.addEventListener('pointerenter', function () { pick(i); });
      b.addEventListener('click', function () { pick(i); });
      b.addEventListener('focus', function () { pick(i); });
    });
    // clickable body hit area is the rect; band drawn after, fine.
    function place(immediate) {
      els.forEach(function (e, i) {
        var on = i === cur;
        var p = { rotation: e.a * (RM ? 1 : 1), svgOrigin: '0 27', y: 0 };
        var inner = { y: on ? -34 : 0, opacity: (cur === -1 || on) ? 1 : .55 };
        if (RM || immediate) {
          e.wrap.setAttribute('transform', 'rotate(' + e.a + ' 0 27)');
          e.inner.setAttribute('transform', 'translate(0 ' + inner.y + ')'); e.inner.style.opacity = inner.opacity;
        } else {
          gsap.to(e.wrap, { rotation: e.a, svgOrigin: '0 27', duration: .9, ease: 'power3.out', overwrite: 'auto' });
          gsap.to(e.inner, { y: inner.y, opacity: inner.opacity, duration: .8, ease: 'power3.out', overwrite: 'auto' });
        }
      });
    }
    function pick(i) {
      if (i === cur) return; cur = i;
      btns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      var card = $('#stickCard');
      var swap = function () { $('#stickTitle').textContent = data[i][0]; $('#stickText').textContent = data[i][1]; };
      if (RM) swap(); else gsap.to(card, { opacity: 0, duration: .2, onComplete: function () { swap(); gsap.to(card, { opacity: 1, duration: .5 }); } });
      place();
    }
    function open() {
      // fan opens from a tight bundle
      if (RM) { place(true); pick(0); return; }
      els.forEach(function (e) { e.wrap.setAttribute('transform', 'rotate(0 0 27)'); });
      gsap.fromTo(els.map(function (e) { return e.wrap; }), { rotation: 0, svgOrigin: '0 27' },
        { rotation: function (i) { return angles[i]; }, svgOrigin: '0 27', duration: 1.6, ease: 'power3.out', stagger: .1, onComplete: function () { cur = -1; pick(0); } });
    }
    place(true); cur = -1; btns[0].classList.add('on');
    return { open: open };
  })();

  /* ---------- family tree ---------- */
  var tree = (function () {
    var svg = $('#treeSvg'); if (!svg) return {};
    var kidsEl = $('#kids'), gensEl = $('#gens'), W = 600, built = false;
    var ys = [50, 150, 250, 350];
    function build(animate) {
      var k = +kidsEl.value, G = +gensEl.value;
      $('#kidsOut').textContent = k; $('#gensOut').textContent = G;
      svg.innerHTML = '';
      var edges = svgEl('g', { fill: 'none', stroke: '#9bb4c3', 'stroke-width': 1.6 }, svg);
      var nodes = svgEl('g', {}, svg), labels = svgEl('g', {}, svg);
      var pos = [], lvlEdges = [], lvlNodes = [];
      for (var l = 0; l <= G; l++) {
        var n = Math.pow(k, l), sp = W / n; pos[l] = []; lvlEdges[l] = []; lvlNodes[l] = [];
        var r = Math.min([17, 13, 9, 6][l], sp * .36);
        for (var j = 0; j < n; j++) {
          var x = (j + .5) * sp, y = ys[l]; pos[l].push([x, y]);
          if (l > 0) {
            var p = pos[l - 1][Math.floor(j / k)];
            var d = 'M' + p[0] + ',' + p[1] + 'C' + p[0] + ',' + (p[1] + 52) + ' ' + x + ',' + (y - 52) + ' ' + x + ',' + y;
            lvlEdges[l].push(svgEl('path', { d: d, pathLength: 1 }, edges));
          }
          var last = l === G;
          var c = svgEl('circle', { cx: x, cy: y, r: r, fill: l === 0 ? '#314D4A' : last ? '#d9a85b' : '#A4BECF', stroke: '#314D4A', 'stroke-width': l === 0 ? 0 : 1.2 }, nodes);
          lvlNodes[l].push(c);
        }
        if (sp >= 44 || l === 0) {
          var share = l === 0 ? '100%' : (100 / n < 10 ? (100 / n).toFixed(1) : Math.round(100 / n)) + '%';
          for (var q = 0; q < n; q++) {
            var tx = svgEl('text', { x: pos[l][q][0], y: pos[l][q][1] + r + 15, 'text-anchor': 'middle', 'font-family': 'IBM Plex Mono', 'font-size': 11, fill: '#314D4A' }, labels);
            tx.textContent = share; lvlNodes[l].push(tx);
          }
        }
      }
      var heirs = Math.pow(k, G), pct = 100 / heirs;
      var ro = $('#treeRead');
      ro.innerHTML = '<div class="big"></div><small></small>';
      ro.firstChild.textContent = heirs + ' heirs, each with ' + (pct < 10 ? pct.toFixed(1) : Math.round(pct)) + '% of the original share';
      ro.lastChild.textContent = 'In this simple example, a $1,000 monthly royalty check would come to about ' + money(1000 / heirs) + ' for each heir.';
      if (RM || !animate) { built = true; return; }
      for (var l2 = 0; l2 <= G; l2++) {
        var at = l2 * .55;
        gsap.from(lvlNodes[l2], { scale: 0, opacity: 0, transformOrigin: '50% 50%', svgOrigin: undefined, duration: .8, ease: 'back.out(1.6)', delay: at, stagger: { each: .02, from: 'center' } });
        if (l2 > 0) gsap.fromTo(lvlEdges[l2], { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', delay: at - .4, stagger: .01, onComplete: function () { this.targets().forEach(function (t) { t.removeAttribute('style'); }); } });
      }
      built = true;
    }
    kidsEl.addEventListener('input', function () { build(true); });
    gensEl.addEventListener('input', function () { build(true); });
    build(false);
    return { play: function () { build(true); } };
  })();

  /* ---------- map ---------- */
  var mapApi = (function () {
    var svg = $('#mapSvg'), M = window.FP_MAP; if (!svg || !M) return {};
    var info = {
      permian: ['West Texas', 'A large region across West Texas that also reaches into southeast New Mexico.', ''],
      haynesville: ['East Texas · North Louisiana', 'A region along the Texas–Louisiana border, centered on northwest Louisiana and deep East Texas.', ''],
      'western-haynesville': ['East-Central Texas', 'An area west of the Haynesville, across East-Central Texas.', '']
    };
    var colors = { permian: '#314D4A', haynesville: '#A4BECF', 'western-haynesville': '#d9a85b' };
    var defs = svgEl('defs', {}, svg);
    var clip = svgEl('clipPath', { id: 'basinClip' }, defs);
    var grad = svgEl('linearGradient', { id: 'shimGrad', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    [['0', 'rgba(255,255,255,0)'], ['.5', 'rgba(255,255,255,.95)'], ['1', 'rgba(255,255,255,0)']].forEach(function (s) { svgEl('stop', { offset: s[0], 'stop-color': s[1] }, grad); });
    var gStates = svgEl('g', {}, svg), gMesh = svgEl('g', {}, svg), gBasins = svgEl('g', {}, svg), gShim = svgEl('g', { 'clip-path': 'url(#basinClip)' }, svg), gLbl = svgEl('g', {}, svg), gPing = svgEl('g', {}, svg);
    var stPaths = M.states.map(function (s) { return svgEl('path', { class: 'st', d: s.d, pathLength: 1, id: 'st-' + s.id }, gStates); });
    var mesh = svgEl('path', { class: 'cm cm-breathe', d: M.countyMesh }, gMesh);
    var bEls = {}, lEls = {};
    M.basins.forEach(function (b) {
      var p = svgEl('path', { class: 'basin ' + b.id, d: b.d, pathLength: 1, tabindex: 0, role: 'button', 'aria-label': b.name + ' (approximate outline). Show details.', 'data-id': b.id }, gBasins);
      bEls[b.id] = p; svgEl('path', { d: b.d }, clip);
      var lx = b.c[0], ly = b.b[1][1] + 20;
      if (b.id === 'haynesville') ly = b.b[0][1] - 10;
      var t = svgEl('text', { class: 'lbl', x: lx, y: ly, 'text-anchor': 'middle' }, gLbl); t.textContent = b.name; lEls[b.id] = t;
      p.addEventListener('click', function () { select(b.id, true); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(b.id, true); } });
      if (fine) p.addEventListener('pointerenter', function () { select(b.id); });
    });
    // state labels
    stPaths.forEach(function (p, i) {
      var bb = p.getBBox(), id = M.states[i].id;
      var t = svgEl('text', { class: 'slbl', x: id === 'Texas' ? bb.x + bb.width * .30 : bb.x + bb.width * .5, y: id === 'Texas' ? bb.y + bb.height * .86 : bb.y + bb.height * .82, 'text-anchor': 'middle' }, gLbl);
      t.textContent = id.toUpperCase();
    });
    var shimRect = svgEl('rect', { x: -260, y: 0, width: 260, height: M.h, fill: 'url(#shimGrad)', class: 'shim', opacity: .55 }, gShim);
    var ring = svgEl('circle', { r: 6, fill: 'none', stroke: '#17282a', 'stroke-width': 1.4, opacity: 0 }, gPing);
    // legend
    var leg = $('#mapLegend'), lbtn = {};
    M.basins.forEach(function (b) {
      var bt = document.createElement('button'); bt.type = 'button';
      bt.innerHTML = '<i style="background:' + colors[b.id] + '"></i><span></span>'; bt.lastChild.textContent = b.name;
      bt.addEventListener('click', function () { select(b.id, true); }); leg.appendChild(bt); lbtn[b.id] = bt;
    });
    var cur = null, ringTween = null;
    function select(id, force) {
      if (id === cur) return; cur = id;
      var b = M.basins.filter(function (x) { return x.id === id; })[0];
      Object.keys(bEls).forEach(function (k) { bEls[k].classList.toggle('active', k === id); lbtn[k].classList.toggle('on', k === id); });
      gBasins.appendChild(bEls[id]);
      var card = $('#basinCard');
      var fill = function () {
        $('#bcTag').textContent = info[id][0]; $('#bcName').textContent = b.name; $('#bcText').textContent = info[id][1];
      };
      if (RM || !card.dataset.ready) { fill(); card.dataset.ready = 1; }
      else gsap.to(card, { opacity: .0, y: 6, duration: .18, onComplete: function () { fill(); gsap.to(card, { opacity: 1, y: 0, duration: .55, ease: 'power3.out' }); } });
      // soft location ping (neutral)
      if (!RM) {
        if (ringTween) ringTween.kill();
        gsap.set(ring, { attr: { cx: b.c[0], cy: b.c[1], r: 8 }, opacity: .7 });
        ringTween = gsap.to(ring, { attr: { r: 46 }, opacity: 0, duration: 2.4, ease: 'power2.out', repeat: -1, repeatDelay: .4 });
      }
    }
    select('permian');
    function drawIn() {
      if (RM) return;
      var all = stPaths.concat(Object.keys(bEls).map(function (k) { return bEls[k]; }));
      gsap.set(stPaths, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(mesh, { opacity: 0 });
      Object.keys(bEls).forEach(function (k) { gsap.set(bEls[k], { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 }); });
      gsap.set(Object.keys(lEls).map(function (k) { return lEls[k]; }), { opacity: 0 });
      return {
        play: function () {
          var tl = gsap.timeline();
          tl.to(stPaths, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', stagger: .35 }, 0)
            .to(mesh, { opacity: 1, duration: 2, ease: 'power1.out', clearProps: 'opacity' }, .8)
            .to(Object.keys(bEls).map(function (k) { return bEls[k]; }), { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', stagger: .45 }, 1.2)
            .to(Object.keys(bEls).map(function (k) { return bEls[k]; }), { fillOpacity: .55, duration: 1.4, stagger: .3, ease: 'power1.out',
              onComplete: function () { Object.keys(bEls).forEach(function (k) { gsap.set(bEls[k], { clearProps: 'strokeDasharray,strokeDashoffset,fillOpacity' }); }); } }, 2.8)
            .to(Object.keys(lEls).map(function (k) { return lEls[k]; }), { opacity: 1, duration: 1.2, stagger: .25 }, 3.2);
          gsap.set(stPaths, { clearProps: 'none' });
          tl.add(function () { stPaths.forEach(function (p) { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; }); });
          // shimmer sweep (neutral treatment)
          gsap.fromTo(shimRect, { attr: { x: -260 } }, { attr: { x: M.w + 40 }, duration: 5.5, ease: 'sine.inOut', repeat: -1, repeatDelay: 2.2, delay: 4 });
        }
      };
    }
    return { drawIn: drawIn(), select: select };
  })();

  /* ---------- river ---------- */
  var river = (function () {
    var svg = $('#river'), main = $('#main'); if (!svg) return {};
    var body = $('#riverBody'), line = $('#riverLine'), flow = $('#riverFlow'), head = $('#riverHead');
    var len = 1, W = 0, H = 0, clipRect, prog = 0, lastW = -1, lastH = -1, paintRaf = 0, samples = [];
    var defs = svgEl('defs', {}, svg), cp = svgEl('clipPath', { id: 'riverClip' }, defs); clipRect = svgEl('rect', { x: 0, y: 0, width: 4000, height: 0 }, cp);
    flow.setAttribute('clip-path', 'url(#riverClip)');
    function sampleAt(p) {
      if (!samples.length) return { x: 0, y: 0 };
      var i = Math.max(0, Math.min(1, p)) * (samples.length - 1);
      var a = Math.floor(i), b = Math.min(samples.length - 1, a + 1), t = i - a;
      return { x: samples[a].x + (samples[b].x - samples[a].x) * t, y: samples[a].y + (samples[b].y - samples[a].y) * t };
    }
    function yOf(el, frac) {
      var mr = main.getBoundingClientRect(), er = el.getBoundingClientRect();
      return (er.top - mr.top) + er.height * frac;
    }
    function build(force) {
      W = main.clientWidth;
      var lastSec = document.getElementById('valuation') || main;
      H = Math.max(main.scrollHeight, main.offsetHeight, Math.ceil(yOf(lastSec, 1) + 8));
      if (!force && W === lastW && Math.abs(H - lastH) < 8) { applyPaint(prog); return; }
      lastW = W; lastH = H;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.width = W + 'px'; svg.style.height = H + 'px';
      var cfg = [['band', [[.25, 'R'], [.85, 'R']]], ['how', [[.15, 'R'], [.85, 'R']]], ['own', [[.3, 'R'], [.85, 'R']]], ['pband', [[.08, 'R'], [.42, 'R'], [.68, 'R'], [.88, 'L'], [.97, 'L']]],
        ['why', [[.15, 'L'], [.85, 'L']]], ['who', [[.15, 'L'], [.85, 'L']]], ['verify', [[.05, 'L'], [.95, 'L']]], ['estimate', [[.15, 'L'], [.85, 'L']]],
        ['map', [[.15, 'L'], [.85, 'L']]], ['faq', [[.15, 'L'], [.85, 'L']]], ['valuation', [[.05, 'L'], [.96, 'L']]]];
      var pts = [], wrap = document.querySelector('.wrap');
      var pad = wrap ? parseFloat(getComputedStyle(wrap).paddingLeft) || 28 : 28;
      var stroke = W < 700 ? 7 : 10;
      // Keep the stroke and the head (r=5) at least 8px inside the viewport.
      var inset = 8 + Math.max(stroke / 2, 5);
      function clampX(x) { return Math.max(inset, Math.min(W - inset, x)); }
      var leftX = clampX(Math.max(inset, pad * 0.42));
      var rightX = W - leftX;
      var wob = Math.min(Math.max(3, pad * 0.18), Math.max(0, leftX - inset));
      var k = 0;
      cfg.forEach(function (c) {
        var el = document.getElementById(c[0]); if (!el) return;
        c[1].forEach(function (f) {
          var base = f[1] === 'R' ? rightX - (k % 2 ? wob : 0) : leftX + (k % 2 ? wob : 0); k++;
          pts.push([clampX(base), yOf(el, f[0])]);
        });
      });
      var first = document.getElementById('band');
      pts.unshift([clampX(W * .86), Math.max(0, yOf(first, 0) - 40)]);
      pts.push([leftX, yOf(lastSec, 1)]);
      var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var p1 = pts[i], p2 = pts[i + 1], dy = (p2[1] - p1[1]) * .5;
        d += 'C' + p1[0].toFixed(1) + ',' + (p1[1] + dy).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + (p2[1] - dy).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
      }
      [body, line, flow].forEach(function (p) { p.setAttribute('d', d); });
      len = line.getTotalLength();
      samples = [];
      if (len) {
        var n = Math.max(80, Math.min(220, Math.round(len / 16)));
        for (var s = 0; s <= n; s++) samples.push(line.getPointAtLength(len * (s / n)));
      }
      if (RM) { body.style.opacity = .25; line.style.opacity = .6; flow.style.display = 'none'; head.style.display = 'none'; return; }
      // Keep the faint channel visible the full length so the river never
      // looks like it stops at a section boundary. Only the brighter line
      // and flow draw in with scroll.
      body.style.strokeDasharray = 'none';
      body.style.strokeDashoffset = '0';
      line.style.strokeDasharray = len + ' ' + len;
      if (!settled) { prog = targetT(); settled = true; }
      applyPaint(prog);
    }
    function yToT(targetY) {
      if (!samples.length) return 0;
      var lo = 0, hi = samples.length - 1;
      if (targetY <= samples[0].y) return 0;
      if (targetY >= samples[hi].y) return 1;
      while (lo < hi - 1) {
        var mid = (lo + hi) >> 1;
        if (samples[mid].y < targetY) lo = mid; else hi = mid;
      }
      var span = samples[hi].y - samples[lo].y;
      var u = span ? (targetY - samples[lo].y) / span : 0;
      return (lo + u) / (samples.length - 1);
    }
    function targetT() {
      var midY = (window.innerHeight * 0.5) - main.getBoundingClientRect().top;
      return yToT(midY);
    }
    function applyPaint(p) {
      p = Math.max(0, Math.min(1, p));
      line.style.strokeDashoffset = len * (1 - p);
      var pt = sampleAt(p);
      head.setAttribute('cx', pt.x); head.setAttribute('cy', pt.y);
      clipRect.setAttribute('height', Math.max(pt.y, 0));
      head.style.opacity = p > .002 && p < .995 ? 1 : 0;
    }
    var settled = false;
    function tick() {
      var tgt = targetT();
      var next = prog + (tgt - prog) * 0.12;
      if (Math.abs(tgt - prog) < 0.0006) { next = tgt; paintRaf = 0; }
      else paintRaf = requestAnimationFrame(tick);
      prog = next;
      applyPaint(prog);
    }
    function paint() {
      if (paintRaf) return;
      paintRaf = requestAnimationFrame(tick);
    }
    var watching = false;
    function watch() {
      if (watching) return;
      watching = true;
      var tmr;
      function kick() {
        clearTimeout(tmr);
        tmr = setTimeout(function () { lastW = lastH = -1; build(true); paint(); }, 80);
      }
      window.addEventListener('scroll', paint, { passive: true });
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(kick);
        ro.observe(document.body);
        ro.observe(main);
      } else {
        window.addEventListener('resize', kick);
      }
      window.addEventListener('load', kick);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);
      var imgs = main.getElementsByTagName('img');
      for (var i = 0; i < imgs.length; i++) {
        if (!imgs[i].complete) imgs[i].addEventListener('load', kick);
      }
    }
    return { build: build, paint: paint, watch: watch };
  })();

  /* ---------- text split ---------- */
  function splitWords(el) {
    if (el.children.length) return false;
    var words = el.textContent.trim().split(/\s+/); el.textContent = '';
    words.forEach(function (w, i) {
      var o = document.createElement('span'); o.className = 'w'; var n = document.createElement('span'); n.textContent = w; o.appendChild(n);
      el.appendChild(o); if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', words.join(' '));
    return true;
  }

  /* ---------- motion ---------- */
  function startMotion() {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    gsap.defaults({ ease: 'power3.out' });

    // Smooth wheel on desktop only. On phones, native touch scroll avoids
    // the catch/glitch that comes from Lenis + a GSAP ticker with lagSmoothing off.
    if (window.Lenis && !touchUI) {
      lenis = new Lenis({ duration: 1.35, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true, syncTouch: false });
      window.__lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var h = a.getAttribute('href'); if (h.length < 2) return;
        var alias = HASH_ALIAS[h.slice(1)]; if (alias) h = '#' + alias;
        var t = document.querySelector(h === '#lookup' ? '#top' : h) || document.querySelector(h); if (!t) return;
        e.preventDefault();
        var dest = t;
        if (h === '#lookup') { dest = $('#top'); setTimeout(function () { $('#offercode').focus({ preventScroll: true }); }, 900); }
        if (lenis) lenis.scrollTo(dest, { offset: dest.id === 'top' ? 0 : -40, duration: 2.2 });
        else dest.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // header + progress
    var hdr = $('#hdr');
    ScrollTrigger.create({ start: 40, end: 'max', onUpdate: function (s) { hdr.classList.toggle('scrolled', s.scroll() > 40); } });
    gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .3 } });

    // headline word splits
    $$('h2.rv').forEach(function (h) {
      if (splitWords(h)) {
        h.classList.remove('rv');
        gsap.from(h.querySelectorAll('.w > span'), { yPercent: 115, duration: 1.5, ease: 'power4.out', stagger: .07,
          scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
      }
    });

    // generic reveals
    ScrollTrigger.batch('.rv', {
      start: 'top 90%', once: true,
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, duration: 1.3, stagger: .14, ease: 'power3.out', overwrite: true,
          onComplete: function () { els.forEach(function (e) { e.classList.add('rv-done'); gsap.set(e, { clearProps: 'all' }); }); } });
      }
    });

    // list staggers
    ['.checks', '.never'].forEach(function (sel) {
      $$(sel).forEach(function (ul) {
        gsap.to(ul.children, { opacity: 1, x: 0, duration: 1.1, stagger: .16, ease: 'power3.out', scrollTrigger: { trigger: ul, start: 'top 85%', once: true } });
      });
    });

    // counters
    $$('.count').forEach(function (c) {
      var to = +c.dataset.to, suf = c.dataset.suffix || '', o = { v: 0 };
      c.textContent = '0' + suf;
      ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true, onEnter: function () {
        gsap.to(o, { v: to, duration: 2.6, ease: 'power2.out', onUpdate: function () { c.textContent = Math.round(o.v).toLocaleString('en-US') + suf; } });
      } });
    });

    // chart in sample valuation
    (function () {
      var past = $('#decPast'), fut = $('#decFut'), mark = $('#decMark'); if (!past) return;
      var svg = past.ownerSVGElement, cp = svgEl('clipPath', { id: 'decClip' }, svgEl('defs', {}, svg)), r = svgEl('rect', { x: 130, y: 0, width: 0, height: 170 }, cp);
      fut.setAttribute('clip-path', 'url(#decClip)'); fut.setAttribute('stroke-dasharray', '.022 .016');
      gsap.set(past, { strokeDasharray: 1, strokeDashoffset: 1 }); gsap.set(mark, { opacity: 0 });
      var tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 82%', once: true } });
      tl.to(past, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }).to(mark, { opacity: 1, duration: .6 }, '-=.3')
        .to(r, { attr: { width: 270 }, duration: 2, ease: 'power1.inOut' }, '-=.2');
    })();

    // hero intro + parallax
    var intro = $('#intro');
    var heroTL = function () {
      var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo('.hero-peak .ht', { y: 40, scale: .4, opacity: 0, rotate: -8 }, { y: 0, scale: 1, opacity: 1, rotate: 0, duration: 1.4, stagger: .14, ease: 'power4.out' }, 0)
        .to('.hero-eyebrow', { opacity: 1, duration: 1.2 }, .5)
        .fromTo('#heroTitle .line > span', { yPercent: 118 }, { yPercent: 0, duration: 1.7, stagger: .2, ease: 'power4.out' }, .6)
        .fromTo('.hero-sub', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4 }, 1.5)
        .fromTo('.hero-lookup', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4 }, 1.8)
        .fromTo('.hero-cta', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2 }, 2.1)
        .to('.scroll-cue', { opacity: .85, duration: 1.2 }, 2.6);
      hdr.classList.add('in');
    };
    $$('#heroTitle .line').forEach(function (l) { l.innerHTML = '<span>' + l.innerHTML + '</span>'; });
    gsap.set('#heroTitle .line > span', { yPercent: 118 });
    doc.classList.add('lock'); document.body.style.overflow = 'hidden'; if (lenis) lenis.stop();
    setTimeout(function () { intro.classList.add('go'); }, 120);
    setTimeout(function () { intro.classList.add('out'); }, 1900);
    setTimeout(function () {
      document.body.style.overflow = ''; if (lenis) lenis.start(); heroTL();
      scrollToHash();
      setTimeout(scrollToHash, 500);
      setTimeout(scrollToHash, 1400);
      setTimeout(function () { intro.style.display = 'none'; }, 1200);
    }, 2300);

    gsap.to('#heroMedia', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-inner', { yPercent: -10, opacity: .0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom 20%', scrub: true } });

    // pause hero video when offscreen
    var v = $('#heroVideo');
    if (v) {
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { var q = v.play(); q && q.catch && q.catch(function () {}); } else v.pause(); });
      }, { threshold: 0 }).observe($('.hero'));
    }

    // parallax images
    ['#pbandImg', '#finalImg'].forEach(function (sel) {
      gsap.fromTo(sel, { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: sel, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.fromTo('.pband .quote', { scale: .96 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.pband', start: 'top 80%', end: 'center center', scrub: true } });

    // who photo reveal
    gsap.to('#whoImg', { clipPath: 'inset(0 0 0% 0)', duration: 1.9, ease: 'power3.inOut', scrollTrigger: { trigger: '#whoImg', start: 'top 82%', once: true } });
    gsap.fromTo('#whoImg img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#whoImg', start: 'top bottom', end: 'bottom top', scrub: true } });

    // calculator + map + sticks/tree first plays
    ScrollTrigger.create({ trigger: '#calc', start: 'top 80%', once: true, onEnter: function () { calc.reveal && calc.reveal(); } });
    if (mapApi.drawIn) ScrollTrigger.create({ trigger: '#mapBox', start: 'top 70%', once: true, onEnter: function () { mapApi.drawIn.play(); } });
    gsap.from('.basin-card', { x: 40, opacity: 0, duration: 1.4, scrollTrigger: { trigger: '.basin-card', start: 'top 85%', once: true } });

    // layout-dependent pins
    var mm = gsap.matchMedia();

    // HOW IT WORKS: pinned + scrubbed only for a mouse/trackpad. Touch
    // (phone, tablet, unfolded Fold at any width) stacks the four steps.
    var steps = $$('.hstep'), dots = $$('#howDots li');
    function pinHow() {
      doc.classList.remove('stack-how');
      gsap.set(steps.slice(1), { opacity: 0, y: 60, pointerEvents: 'none' });
      var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: '#howPin', start: 'top top', end: '+=' + Math.round(window.innerHeight * 2.4), pin: true, scrub: .6, anticipatePin: 1,
        onUpdate: function (s) { var i = Math.min(3, Math.round(s.progress * 3)); dots.forEach(function (d, k) { d.classList.toggle('on', k === i); }); }
      } });
      for (var i = 1; i < 4; i++) {
        tl.to(steps[i - 1], { opacity: 0, y: -50, duration: .5 }).fromTo(steps[i], { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .7 }, '<.15').to({}, { duration: .5 });
      }
      tl.to('#howFill', { scaleX: 1, duration: tl.duration() }, 0);
      return function () { gsap.set(steps, { clearProps: 'opacity,y,pointerEvents' }); };
    }
    function stackHow() {
      doc.classList.add('stack-how');
      gsap.set(steps, { clearProps: 'opacity,y,pointerEvents' });
      dots.forEach(function (d) { d.classList.add('on'); });
      gsap.from(steps, { y: 28, opacity: 0, duration: .9, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '#howPin', start: 'top 80%', once: true } });
      return function () { doc.classList.remove('stack-how'); };
    }
    if (touchUI) mm.add('all', stackHow);
    else {
      mm.add('(hover: hover) and (pointer: fine) and (min-height: 700px)', pinHow);
      mm.add('(hover: none), (pointer: coarse), (max-height: 699px)', stackHow);
    }

    // WHAT YOU OWN: horizontal pin only on a wide mouse/trackpad desktop.
    // Touch at any width (Fold, iPad) stacks the three panels vertically.
    var track = $('#hTrack');
    function pinOwn() {
      doc.classList.remove('stack-own');
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var h = gsap.to(track, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: {
        trigger: '#ownPin', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .8, anticipatePin: 1, invalidateOnRefresh: true } });
      ScrollTrigger.create({ trigger: '#pSticks', containerAnimation: h, start: 'left 62%', once: true, onEnter: function () { sticks.open && sticks.open(); } });
      ScrollTrigger.create({ trigger: '#pTree', containerAnimation: h, start: 'left 62%', once: true, onEnter: function () { tree.play && tree.play(); } });
      gsap.fromTo('.p-photo img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.p-intro', containerAnimation: h, start: 'left 90%', end: 'right 30%', scrub: true } });
      return function () { doc.classList.add('stack-own'); };
    }
    function stackOwn() {
      doc.classList.add('stack-own');
      ScrollTrigger.create({ trigger: '#pSticks', start: 'top 70%', once: true, onEnter: function () { sticks.open && sticks.open(); } });
      ScrollTrigger.create({ trigger: '#pTree', start: 'top 70%', once: true, onEnter: function () { tree.play && tree.play(); } });
      gsap.fromTo('.p-photo img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.p-photo', start: 'top bottom', end: 'bottom top', scrub: true } });
    }
    if (touchUI) mm.add('all', stackOwn);
    else {
      mm.add('(hover: hover) and (pointer: fine) and (min-width: 1021px) and (min-height: 640px)', pinOwn);
      mm.add('(hover: none), (pointer: coarse), (max-width: 1020px), (max-height: 639px)', stackOwn);
    }

    // magnetic buttons
    if (fine) $$('.mag').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        gsap.to(b, { x: dx * .26, y: dy * .38, duration: .5, ease: 'power3.out', overwrite: 'auto' });
      });
      b.addEventListener('pointerleave', function () { gsap.to(b, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1,.45)', overwrite: 'auto' }); });
    });

    // river scroll draw
    river.watch && river.watch();
    river.build && river.build(true);
    ScrollTrigger.create({ trigger: '#main', start: 'top top', end: 'bottom bottom', onUpdate: function () { river.paint(); } });
    river.paint && river.paint();
    var hashUntil = Date.now() + 12000;
    var riverRebuild;
    ScrollTrigger.addEventListener('refresh', function () {
      clearTimeout(riverRebuild);
      riverRebuild = setTimeout(function () { river.build && river.build(); if (Date.now() < hashUntil) setTimeout(scrollToHash, 50); }, 60);
    });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); setTimeout(scrollToHash, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); setTimeout(scrollToHash, 80); });
  }

  /* ---------- static mode ---------- */
  function startStatic() {
    $$('.count').forEach(function (c) { /* final text already in HTML */ });
    sticks.open && sticks.open();
    doc.classList.add('stack-own');
    var v = $('#heroVideo'); if (v) v.removeAttribute('autoplay');
    $$('.rv').forEach(function (e) { e.classList.add('rv-done'); });
    $$('#whoImg').forEach(function (e) { e.style.clipPath = 'none'; });
    river.watch && river.watch();
    river.build && river.build(true);
    river.paint && river.paint();
    $$('.hstep').forEach(function (s) { s.classList.add('on'); });
    if (mapApi.select) { /* map already rendered statically */ }
    var hdr = $('#hdr');
    window.addEventListener('scroll', function () { hdr.classList.toggle('scrolled', window.scrollY > 40); }, { passive: true });
    hdr.classList.add('in');
    scrollToHash();
  }

  try { if (RM) startStatic(); else startMotion(); }
  catch (err) { console.error(err); doc.classList.add('rm'); doc.classList.add('stack-own'); }
})();
