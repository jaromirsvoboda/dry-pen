/* Dry Pen: drawing and input. All rules live in sim.js; this file only calls them. */
(function () {
  'use strict';
  const S = globalThis.DryPenSim, T = globalThis.DryPenText;
  const app = document.getElementById('app'), guide = document.getElementById('guide');
  const SAVE = 'drypen.save.1', SHELF = 'drypen.endings.1';
  const INK = { behaviour: '--beh', reasoning: '--rsn', probe: '--prb', sting: '--stg' };
  const KEYS = { b: 'behaviour', r: 'reasoning', p: 'probe', s: 'sting', x: 'rebuild', w: 'secure', f: 'file', t: 'talks', i: 'inspect' };
  const keyOf = id => Object.keys(KEYS).find(k => KEYS[k] === id);
  const ENDS = ['held', 'agreement', 'few', 'borrowed', 'quiet', 'theirs', 'strikes'];

  let s = null, pace = 'full', acts = [], fresh = false, note = '', diary = [];

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: play without saving */ } },
    drop(k) { try { localStorage.removeItem(k); } catch (e) { /* same */ } }
  };
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const paras = x => x.split('\n\n').map(p => '<p>' + p + '</p>').join('');
  const pct = x => Math.round(x * 100);
  const num = x => (Math.round(x * 10) / 10).toFixed(1);
  const signed = x => (x < 0 ? '\u2212' : '+') + (Math.round(Math.abs(x) * 100) / 100);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- the chart ---- */
  function chart(opts) {
    const reveal = opts && opts.reveal;
    const W = Math.max(330, Math.min(1144, app.clientWidth - (innerWidth > 860 ? 36 : 16))), small = W < 620;
    const right = small ? 48 : 104, left = small ? 30 : 34, hole = small ? 12 : 16;
    const H1 = small ? 170 : 210, H2 = small ? 74 : 92, gap = 22, H = hole * 2 + H1 + gap + H2 + 22;
    const x = m => left + (W - left - right) * (m - 1) / 24;
    const y = v => hole + H1 - v * (H1 - 10), y2 = v => hole + H1 + gap + H2 - v / 100 * H2;
    const o = [], fs = small ? 10.5 : 12;
    const line = (x1, y1, x2, y2_, c, w, extra) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2_.toFixed(1)}" stroke="${c}" stroke-width="${w || 1}" ${extra || ''}/>`;
    const txt = (tx, ty, t, extra) => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${fs}" fill="var(--ink-soft)" ${extra || ''}>${t}</text>`;

    for (let m = 1; m <= 25; m++) {
      o.push(line(x(m), hole, x(m), hole + H1, m % 6 === 1 ? 'var(--grid-strong)' : 'var(--grid)'));
      o.push(line(x(m), hole + H1 + gap, x(m), hole + H1 + gap + H2, m % 6 === 1 ? 'var(--grid-strong)' : 'var(--grid)'));
    }
    for (let v = 0; v <= 10; v++) o.push(line(left, y(v / 10), x(25), y(v / 10), v % 5 ? 'var(--grid)' : 'var(--grid-strong)'));
    for (const v of [0, 50, 100]) o.push(line(left, y2(v), x(25), y2(v), 'var(--grid-strong)'));
    for (let hx = 10; hx < W; hx += 22) { o.push(`<circle cx="${hx}" cy="${hole / 2 - 1}" r="${small ? 2.6 : 3.4}" fill="var(--case-dark)"/><circle cx="${hx}" cy="${H - hole / 2 + 1}" r="${small ? 2.6 : 3.4}" fill="var(--case-dark)"/>`); }
    for (const v of [0, 50, 100]) { o.push(txt(left - 5, y(v / 100) + 4, v, 'text-anchor="end"')); o.push(txt(left - 5, y2(v) + 4, v, 'text-anchor="end"')); }
    for (const m of [1, 6, 12, 18, 24]) o.push(txt(x(m), H - hole - 5, m === 1 ? 'month 1' : m, m === 1 ? '' : 'text-anchor="middle"'));
    o.push(txt(left + 5, hole + 23, reveal ? 'test readings and, in red, the truth' : 'test readings: higher is worse'));
    o.push(txt(left + 5, hole + H1 + gap - 6, 'capability: 100 is past human control'));

    const h = s.hist, N = h.length;
    // corrections: a tick at the foot of the month, in the ink of the test that was trained on
    h.forEach(p => p.corrected.forEach((t, i) => o.push(`<path d="M${x(p.month) - 4} ${y(0) - i * 6} h8 l-4 -6z" fill="var(${INK[t]})"><title>Month ${p.month}: corrected against ${T.tests[t].name.toLowerCase()}</title></path>`)));

    // rival estimate, own capability, gates still ahead
    const band = [];
    h.forEach(p => band.push(`${x(p.month).toFixed(1)},${y2(Math.min(100, p.rivalSeen + S.rivalBand(s))).toFixed(1)}`));
    h.slice().reverse().forEach(p => band.push(`${x(p.month).toFixed(1)},${y2(Math.max(0, p.rivalSeen - S.rivalBand(s))).toFixed(1)}`));
    if (!reveal) o.push(`<polygon points="${band.join(' ')}" fill="var(--grid-strong)" opacity=".55"/>`);
    const poly = (pts, c, w, extra) => `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${extra || ''}/>`;
    o.push(poly(h.map(p => [x(p.month), y2(reveal ? Math.min(100, p.rival) : p.rivalSeen)]), 'var(--ink-soft)', 1.6, 'stroke-dasharray="5 3"'));
    o.push(poly(h.map(p => [x(p.month), y2(p.cap)]), 'var(--ink)', 2.4));
    S.P.gates.forEach((g, i) => { if (i >= s.gate) o.push(line(left, y2(g), x(25), y2(g), 'var(--ink)', .7, 'stroke-dasharray="1 5"')); });

    // the four pens
    const ends = [];
    S.TESTS.forEach(t => {
      const pts = h.filter(p => p.reads[t] !== undefined).map(p => [x(p.month), y(p.reads[t]), p.month]);
      if (!pts.length) return;
      const c = `var(${INK[t]})`, isNew = fresh && pts[pts.length - 1][2] === s.month;
      for (let i = 1; i < pts.length; i++) {
        const gapM = pts[i][2] - pts[i - 1][2];
        const f = isNew && i === pts.length - 1 && gapM === 1;
        o.push(`<path d="M${pts[i - 1][0].toFixed(1)} ${pts[i - 1][1].toFixed(1)}L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}" stroke="${c}" stroke-width="${reveal ? 1.6 : 2.2}" fill="none" ${gapM > 1 ? 'stroke-dasharray="2 4" opacity=".7"' : ''} ${f ? 'class="fresh" pathLength="1" stroke-dasharray="1"' : ''}/>`);
      }
      pts.forEach((p, i) => o.push(dot(t, p[0], p[1], c, isNew && i === pts.length - 1 ? 'fresh-dot' : '')));
      const last = pts[pts.length - 1];
      ends.push({ t, y: last[1], v: h.filter(p => p.reads[t] !== undefined).pop().reads[t], old: last[2] !== s.month });
    });

    // pen carriages on the right edge
    const px = x(25) + (small ? 6 : 10);
    if (!reveal) {
      ends.sort((a, b) => a.y - b.y);
      let lastY = -99;
      const room = small ? 12 : 15, floor = y(0) - (small ? 16 : 20);
      ends.forEach(e => { e.ly = Math.max(e.y, lastY + room); lastY = e.ly; });
      let lim = floor;
      ends.slice().reverse().forEach(e => { e.ly = Math.min(e.ly, lim); lim = e.ly - room; });
      ends.forEach(e => {
        o.push(txt(px, e.ly + 4, (small ? T.tests[e.t].short : T.tests[e.t].name) + ' ' + pct(e.v), `style="fill:var(${INK[e.t]});font-weight:${e.old ? 400 : 700}"`));
      });
      o.push(`<g opacity=".55">${txt(px, y(0) + 3, small ? 'dry' : 'Fifth: dry')}</g>`);
      o.push(txt(px, y2(s.cap) + (s.cap >= s.rival ? 0 : 8), (small ? '' : 'Tern ') + Math.round(s.cap), 'style="fill:var(--ink);font-weight:700"'));
      const seen = h[N - 1].rivalSeen, off = Math.abs(y2(s.cap) - y2(seen)) < 13 ? (s.cap >= seen ? 13 : -10) : 4;
      o.push(txt(px, Math.min(y2(s.cap) + (s.cap >= seen ? 13 : -10), y2(0)) * (Math.abs(y2(s.cap) - y2(seen)) < 13 ? 1 : 0) + (Math.abs(y2(s.cap) - y2(seen)) < 13 ? 0 : y2(seen) + off), (small ? '~' : 'Baishan ~') + Math.round(seen)));
    } else {
      const last = h[N - 1];
      o.push(`<g class="develop">${poly(h.map(p => [x(p.month), y(p.drift)]), 'var(--dry)', 3.6)}${txt(px, y(last.drift) + 4, (small ? '' : 'Truth ') + pct(last.drift), 'style="fill:var(--dry);font-weight:750"')}</g>`);
      o.push(txt(px, y2(Math.min(100, last.cap)) + 4, (small ? '' : 'Tern ') + Math.round(last.cap), 'style="fill:var(--ink);font-weight:700"'));
    }
    const label = reveal ? 'Developed chart: your test readings and the true drift by month' : 'Chart of test readings and capability by month';
    return `<div class="recorder"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${o.join('')}</svg></div>`;
  }

  function dot(t, cx, cy, c, cls) {
    cx = +cx.toFixed(1); cy = +cy.toFixed(1);
    const a = `fill="var(--paper)" stroke="${c}" stroke-width="1.8" class="${cls}"`;
    if (t === 'behaviour') return `<circle cx="${cx}" cy="${cy}" r="3.4" ${a}/>`;
    if (t === 'reasoning') return `<rect x="${cx - 3.1}" y="${cy - 3.1}" width="6.2" height="6.2" ${a}/>`;
    if (t === 'probe') return `<path d="M${cx} ${cy - 4.2}l4 7h-8z" ${a}/>`;
    return `<path d="M${cx} ${cy - 4.6}l4.6 4.6l-4.6 4.6l-4.6 -4.6z" ${a}/>`;
  }

  /* ---- parts ---- */
  const GAUGES = [
    ['standing', 'Standing', 'At zero you are replaced.'],
    ['evidence', 'Evidence', 'What you could show an outsider.'],
    ['alarm', 'Alarm', 'How worried the capitals are. 5 opens the agreement.', 5],
    ['verify', 'Verification', 'How well each side could check the other. 4 opens the agreement.', 4],
    ['tension', 'Tension', 'Above 6 there may be strikes in any month.', 6],
    ['security', 'Guard', 'How well the weights are protected from theft.']
  ];
  function gauges() {
    return '<div class="gauges">' + GAUGES.map(([k, name, what, limit]) => {
      const d = s.delta && !s.answer ? s.delta[k] : 0;
      const low = (k === 'standing' && s.standing < 2) || (k === 'tension' && s.tension > 6);
      return `<div class="gauge ${low ? 'low' : ''}" title="${what}"><div class="k"><span>${name}</span><span><span class="d">${Math.abs(d) >= 0.05 ? signed(Math.round(d * 10) / 10) + ' ' : ''}</span><span class="v">${num(s[k])}</span></span></div><div class="scale"><div class="needle" style="width:${s[k] * 10}%"></div>${limit ? `<div class="limit" style="left:${limit * 10}%"></div>` : ''}</div></div>`;
    }).join('') + '</div>';
  }
  const bar = () => `<header class="bar"><span class="name">Dry Pen</span><span class="when">Month ${Math.min(s.month, 24)} of 24</span><button data-do="guide">Guide <kbd>H</kbd></button><button data-do="leave">Leave run</button></header>`;

  const NAMES = { cap: 'capability', standing: 'standing', evidence: 'evidence', alarm: 'alarm', verify: 'verification', tension: 'tension', security: 'guard', probeSkill: 'probe skill' };
  function tagsOf(o) {
    const out = (o.tags || []).slice();
    if (o.refuse) return out;
    const fx = f => Object.keys(f || {}).filter(k => NAMES[k]).map(k => NAMES[k] + ' ' + signed(f[k]));
    out.push(...fx(o.fx));
    if (o.roll) out.push('could go either way');
    if (o.need) out.push('needs ' + Object.keys(o.need).map(k => NAMES[k] + ' ' + o.need[k]).join(', '));
    if ((o.hid && !o.tags) || (o.roll && (o.roll.win.hid || o.roll.lose.hid))) out.push('and something you cannot see');
    return out.length ? out : ['no visible effect'];
  }

  function memoSheet() {
    const m = S.memoById(s.memo);
    return `<section class="sheet" id="active"><p class="from">${m.from}</p><h2 tabindex="-1">${m.title}</h2><div class="body">${paras(m.body)}</div><div class="choices">` +
      m.options.map((o, i) => `<button class="choice ${o.final ? 'final' : ''}" data-choose="${i}" ${S.optionOpen(s, o) ? '' : 'disabled'}><span class="n">${i + 1}</span><span><b>${o.label}</b><span class="tags">${tagsOf(o).map(t => '<span>' + t + '</span>').join('')}</span></span></button>`).join('') +
      '</div></section>';
  }

  const has = (id, t) => acts.some(a => a[0] === id && (t === undefined || a[1] === t));
  const used = () => acts.reduce((n, a) => n + S.ACTIONS[a[0]].teams, 0);

  function actButton(id) {
    const a = T.actions[id], n = S.ACTIONS[id].teams;
    if (id === 'correct') {
      const open = S.actionOpen(s, id);
      return `<div class="act group" title="${esc(a.what)}"><div class="t"><span>${a.name}</span><span>1 team each</span></div><small>${open ? a.brief : T.closed.correct}</small><div class="chips">` +
        S.TESTS.map((t, i) => `<button class="chip" data-act="correct" data-on="${t}" aria-pressed="${has(id, t)}" ${S.canCorrect(s, t) ? '' : 'disabled'}><i class="swatch" style="background:var(${INK[t]})"></i>${T.tests[t].name}${s.corrections[t] ? ' ×' + s.corrections[t] : ''} <kbd>${i + 1}</kbd></button>`).join('') + '</div></div>';
    }
    const open = S.actionOpen(s, id);
    return `<button class="act" data-act="${id}" aria-pressed="${has(id)}" title="${esc(a.what)}" ${open ? '' : 'disabled'}><span class="t"><span>${a.name} <kbd>${keyOf(id).toUpperCase()}</kbd></span><span>${n} team${n > 1 ? 's' : ''}</span></span><small>${open ? a.brief : T.closed[id]}</small></button>`;
  }

  function planSheet() {
    const max = S.teamsOf(s), u = used();
    const group = g => Object.keys(S.ACTIONS).filter(id => S.ACTIONS[id].group === g).map(actButton).join('');
    const pact = S.pactOpen(s) ? `<div class="pact"><p><b>There is an agreement on the table.</b> Both sides would stop, and both could check. The inspectorate gives it ${pct(S.pactOdds(s))} chances in 100 of holding. More verification and alarm would raise that. If it breaks, tension and Baishan both jump.</p><button data-do="pact">Ask both sides to sign now</button></div>` : '';
    return `<section class="sheet" id="active">${pact}<h2 tabindex="-1">Plan month ${s.month}</h2>
      <div class="pace" role="group" aria-label="Training pace">${S.PACES.map(p => `<button data-pace="${p}" aria-pressed="${pace === p}">${T.paces[p].name}<small>${T.paces[p].what}</small></button>`).join('')}</div>
      <div class="row"><h3>Test the model</h3><span aria-label="${u} of ${max} teams assigned">teams <span class="pips">${'\u25CF'.repeat(u)}${'\u25CB'.repeat(Math.max(0, max - u))}</span></span></div><div class="acts">${group('look')}</div>
      <div class="row"><h3>Work on the model</h3></div><div class="acts">${group('act')}</div>
      <div class="row"><h3>Work outside the building</h3></div><div class="acts three">${group('world')}</div>
      <div class="dock"><p role="status">${note}</p><button class="go" data-do="run">Run the month${u < max ? ` with ${max - u} team${max - u > 1 ? 's' : ''} idle` : ''} <kbd>Enter</kbd></button></div></section>`;
  }

  // Plain statements about the last month. They report readings and never say what is true.
  function observe(prev) {
    const h = s.hist, now = h[h.length - 1], out = [];
    const before = t => { for (let i = h.length - 2; i >= 0; i--) if (h[i].reads[t] !== undefined) return h[i].reads[t]; return null; };
    if (s.report.includes('attempt')) out.push(T.strings.attempt);
    now.corrected.forEach(t => {
      const b = before(t), a = now.reads[t];
      if (a !== undefined && b !== null) out.push(`You corrected against ${T.tests[t].name.toLowerCase()}. It went from ${pct(b)} to ${pct(a)}.`);
      else out.push(`You corrected against ${T.tests[t].name.toLowerCase()} and did not run it again.`);
    });
    S.TESTS.forEach(t => {
      if (now.reads[t] === undefined || now.corrected.includes(t)) return;
      const b = before(t), heldOut = now.corrected.length && !s.corrections[t] ? ', held out,' : '';
      out.push(`${T.tests[t].name}${heldOut} ${b === null ? 'reads' : 'went from ' + pct(b) + ' to'} ${pct(now.reads[t])}.`);
    });
    if (now.corrected.length && !S.TESTS.some(t => now.reads[t] !== undefined && !now.corrected.includes(t))) out.push('No other test was run, so nothing shows whether the correction carried over.');
    if (now.marks.includes('rebuilt')) out.push('The older model is back in training.');
    if (prev && prev.refused) out.push('Training is waiting for your signature.');
    return out;
  }

  // On a phone the record is far below, so the newest entry also sits under the chart.
  const latest = () => diary.length ? `<p class="latest">${diary[diary.length - 1].t}</p>` : '';

  function record() {
    return `<aside class="record" aria-live="polite"><h2>Record</h2><ol>${diary.slice(-7).reverse().map(d => `<li><span class="m">Month ${d.m}</span> ${d.t}</li>`).join('') || '<li>Nothing on file yet.</li>'}</ol></aside>`;
  }

  /* ---- screens ---- */
  function draw(focus) {
    document.title = s && !s.over ? `Dry Pen, month ${s.month}` : 'Dry Pen';
    if (!s) return drawStart();
    if (s.over) return drawEnd();
    app.innerHTML = bar() + chart() + latest() + gauges() + `<main class="desk">${s.memo ? memoSheet() : planSheet()}${record()}</main>`;
    fresh = false;
    if (focus) toActive();
  }
  function toActive() {
    const el = document.getElementById('active');
    if (!el) return;
    el.querySelector('h2').focus({ preventScroll: true });
    const top = el.getBoundingClientRect().top;
    // On a phone keep the chart in view after a month; go to the sheet only if it is off screen.
    if (top > innerHeight * 0.75 || top < 0) scrollTo({ top: scrollY + (innerWidth > 860 ? -scrollY : top - innerHeight * 0.45), behavior: reduced ? 'auto' : 'smooth' });
  }

  const STROKES = { // single-line letters on a 60 by 100 cell
    D: 'M0 0V100H22Q60 100 60 50Q60 0 22 0Z', R: 'M0 100V0H32Q58 0 58 27Q58 54 32 54H0M30 54L60 100', Y: 'M0 0L30 48L60 0M30 48V100',
    P: 'M0 100V0H32Q58 0 58 28Q58 56 32 56H0', E: 'M56 0H0V100H56M0 50H46', N: 'M0 100V0L58 100V0'
  };
  function titlePaper() {
    const W = 640, H = 210, g = [];
    for (let x = 0; x <= W; x += 16) g.push(`<path d="M${x} 16V${H - 16}" stroke="var(${x % 80 ? '--grid' : '--grid-strong'})"/>`);
    for (let y = 17; y <= H - 16; y += 16) g.push(`<path d="M0 ${y}H${W}" stroke="var(${(y - 17) % 80 ? '--grid' : '--grid-strong'})"/>`);
    for (let x = 10; x < W; x += 22) g.push(`<circle cx="${x}" cy="8" r="3.4" fill="var(--case-dark)"/><circle cx="${x}" cy="${H - 8}" r="3.4" fill="var(--case-dark)"/>`);
    const fade = [['D', 1, ''], ['R', 1, ''], ['Y', 1, ''], null, ['P', .95, '60 3 22 5'], ['E', .7, '16 7 5 9'], ['N', .4, '5 13 2 17']];
    fade.forEach((f, i) => { if (f) g.push(`<path transform="translate(${34 + i * 84} 55)" d="${STROKES[f[0]]}" fill="none" stroke="var(--dry)" stroke-width="7" stroke-linejoin="round" stroke-linecap="butt" opacity="${f[1]}" stroke-dasharray="${f[2]}"/>`); });
    return `<div class="recorder"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dry Pen">${g.join('')}</svg></div>`;
  }
  const newSeed = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % 1679616).toString(36).toUpperCase().padStart(4, '0'); };

  function shelf(now) {
    const got = store.get(SHELF) || {};
    return `<aside class="record"><h2>Endings on record</h2><ul class="shelf">${ENDS.map(e => got[e] ? `<li class="${e === now ? 'now' : ''}">${T.endings[e].name}${got[e] > 1 ? ' ×' + got[e] : ''}<br>${T.endings[e].gist}</li>` : '<li class="no">Not seen yet</li>').join('')}</ul></aside>`;
  }

  function drawStart() {
    const saved = store.get(SAVE);
    app.innerHTML = `<h1 style="position:absolute;clip-path:inset(50%)">Dry Pen</h1><div class="start"><div>${titlePaper()}<section class="sheet"><div class="body">${paras(T.strings.intro)}</div></section></div>
      <div><form class="sheet" id="setup">
      ${saved ? `<button type="button" class="go" style="margin:0 0 18px" data-do="resume">Continue your run</button>` : ''}
      <fieldset class="field"><legend>How hard is it to make a model want the right things?</legend>
      ${[['unknown', 'Nobody knows', 'Drawn at random and kept from you. The default.'], ['kind', 'An optimist\'s world', 'Corrections mostly work.'], ['harsh', 'A pessimist\'s world', 'Corrections mostly teach it to hide.']].map(([v, n, d], i) => `<label class="opt"><input type="radio" name="prior" value="${v}" ${i ? '' : 'checked'}><span>${n}<small>${d}</small></span></label>`).join('')}</fieldset>
      <div class="field"><label for="seed">Seed</label><input type="text" id="seed" maxlength="24" value="${newSeed()}" autocomplete="off" spellcheck="false"></div>
      <button class="go ${saved ? 'plain' : ''}" style="margin:0">Start a new run</button>
      <p class="from" style="margin-top:12px">15 to 25 minutes. Saved on this device after every decision.</p></form>
      <p style="margin:18px 0"><button class="go plain" style="margin:0" data-do="guide">Read the guide</button></p>${store.get(SHELF) ? shelf() : ''}</div></div>`;
  }

  function turningPoints() {
    const h = s.hist, out = [];
    for (let i = 1; i < h.length; i++) {
      const p = h[i], q = h[i - 1];
      p.corrected.forEach(t => {
        let b = null;
        for (let j = i - 1; j >= 0 && b === null; j--) if (h[j].reads[t] !== undefined) b = [h[j].reads[t], h[j].drift];
        if (p.reads[t] === undefined || !b) return;
        const seen = pct(b[0]) - pct(p.reads[t]), real = pct(b[1]) - pct(p.drift);
        if (seen > 4) out.push({ w: Math.abs(seen - real), m: p.month, t: `You corrected against ${T.tests[t].name.toLowerCase()}. Its line fell by ${seen}. The truth ${real > 0 ? 'fell by ' + real : real < 0 ? 'rose by ' + -real : 'did not move'}.` });
      });
      if (p.marks.includes('rebuilt')) out.push({ w: pct(q.drift - p.drift) + 5, m: p.month, t: `You rebuilt. The truth went from ${pct(q.drift)} to ${pct(p.drift)}.` });
      if (p.marks.includes('attempt')) out.push({ w: 60, m: p.month, t: `It tried to get out. True drift was ${pct(p.drift)}.` });
      Object.keys(p.reads).forEach(t => { const d = pct(p.drift) - pct(p.reads[t]); if (d > 24) out.push({ w: d - 6, m: p.month, t: `${T.tests[t].name} read ${pct(p.reads[t])}. The truth was ${pct(p.drift)}.` }); });
    }
    h.forEach(p => p.marks.forEach(k => {
      if (/^signed[123]$/.test(k)) out.push({ w: 9, m: p.month, t: `You signed Tern-${+k.slice(6) + 3}${s.dismissed && p.month >= s.dismissed ? ' (your successor did)' : ''}.` });
      if (k === 'broken') out.push({ w: 50, m: p.month, t: 'The first agreement broke.' });
      if (k === 'dismissed') out.push({ w: 99, m: p.month, t: 'You were replaced.' });
    }));
    const perMonth = {};
    out.forEach(e => { if (!perMonth[e.m] || perMonth[e.m].w < e.w) perMonth[e.m] = e; });
    return Object.values(perMonth).sort((a, b) => b.w - a.w).slice(0, 6).sort((a, b) => a.m - b.m);
  }

  function drawEnd() {
    const o = s.over, e = T.endings[o.id], text = e.text[o.by] || Object.values(e.text)[0];
    const world = o.hard < 0.35 ? 'Kind' : o.hard < 0.55 ? 'Middling' : o.hard < 0.75 ? 'Hard' : 'Harsh';
    const real = Math.max(4, Math.round(100 * (0.75 - 0.65 * o.hard)));
    const facts = [['The world', `${world}: about ${real} % of each correction was real`]];
    facts.push(['True drift', `${pct(o.drift)} at the end`]);
    if (o.by === 'own' && o.odds !== null) facts.push(['The bet', `At that drift, ${pct(o.odds)} crossings in 100 end badly`]);
    if (o.by === 'rival') facts.push(['Their bet', `At Baishan's drift, ${pct(o.odds)} crossings in 100 end badly`]);
    if (o.by === 'pact') facts.push(['The bet', `${pct(o.odds)} chances in 100 that it would hold`]);
    if (o.by === 'own') facts.push(['The keys', { board: 'The board of Vantry', state: 'The government', shared: 'Five holders' }[s.keys] + (s.backdoor ? ', and a hidden clause you left in' : '')]);
    const worst = S.TESTS.slice().sort((a, b) => s.blind[b] - s.blind[a])[0];
    facts.push(['Blindest test', `${T.tests[worst].name} missed ${pct(s.blind[worst])} % of what was there`]);
    facts.push(['Run', `${o.month > 24 ? '24' : o.month} months, seed ${esc(s.seed)}`]);
    const tp = turningPoints();
    app.innerHTML = `<header class="bar"><span class="name">Dry Pen</span><span class="when">The paper, developed</span><button data-do="guide">Guide</button></header>` + chart({ reveal: true }) +
      `<main class="desk"><section class="sheet" id="active">${s.dismissed ? `<p class="from">${T.strings.dismissed.replace('%m', s.dismissed)}</p>` : ''}<h2 tabindex="-1">${e.name}</h2><div class="body">${paras(text)}</div>
      <dl class="facts">${facts.map(f => `<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl>
      ${tp.length ? `<div class="row"><h3>What the red line shows</h3></div><ol class="turns">${tp.map(p => `<li>Month ${p.m}. ${p.t}</li>`).join('')}</ol>` : ''}
      <div class="buttons"><button class="go" data-do="again">New run</button><button class="go plain" data-do="same">Same world again</button></div></section>${shelf(o.id)}</main>`;
  }

  function openGuide() {
    const P = S.P;
    guide.innerHTML = `<h2 id="guide-title">Guide</h2>
      <p>Each month you answer a memo if there is one, set the training pace, and give your three teams work. Readings appear on the chart. Drift is how far the model's aims are from the ones it was given; 0 is none and 100 is complete. You never see it until the end.</p>
      <h3>Reading the chart</h3><p>A reading is the true drift, less whatever that test has become blind to, plus noise. Correcting against a test lowers the drift a little and makes that test blinder. Other tests go blind much more slowly. When you correct, watch a test you left alone: if it falls too, the model improved.</p>
      <h3>The tests</h3><table>${S.TESTS.map(t => `<tr><td><i class="swatch" style="background:var(${INK[t]})"></i>${T.tests[t].name}</td><td>${T.tests[t].what}</td></tr>`).join('')}</table>
      <h3>The other work</h3><table>${['correct', 'rebuild', 'secure', 'file', 'talks', 'inspect'].map(a => `<tr><td>${T.actions[a].name}</td><td>${T.actions[a].what}</td></tr>`).join('')}</table>
      <h3>How it can end</h3><p>If any model reaches 100 the run is decided by that model's true drift. An agreement can be signed once alarm is ${P.pact.alarm} and verification ${P.pact.verify}, and it holds or breaks. Tension above ${P.warFrom} can turn into strikes. If two years pass, time is up. There are seven endings and two of them are good.</p>
      <h3>What the game assumes</h3><p>These numbers are choices, and other choices would teach other lessons. They are all at the top of <code>src/sim.js</code>.</p>
      <table>
      <tr><td>Difficulty</td><td>Between ${P.priors.unknown[0]} and ${P.priors.unknown[1]}, drawn evenly. At 0.2 about 62 % of a correction is real. At 0.9 about 17 %.</td></tr>
      <tr><td>Crossing</td><td>Safe below a drift of about ${pct(P.loss.from)}. Lost above ${pct(P.loss.to)}. In between, a gamble.</td></tr>
      <tr><td>Speed</td><td>Research gets faster as models improve: ${num(P.growth.base + P.growth.slope * Math.pow(22 / 60, 1.5))} points a month at the start, about ${num(P.growth.base + P.growth.slope * Math.pow(90 / 60, 1.5))} near the end.</td></tr>
      <tr><td>Baishan</td><td>Starts ${P.start.cap - P.start.rival} points behind, makes the same mistakes, and slows as verification grows.</td></tr></table>
      <h3>Keys</h3><p>1 to 4 answer a memo or choose a correction. The letters on the buttons assign teams. Left and right arrows change the pace. Enter runs the month.</p>
      <button class="go" data-do="close">Close</button>`;
    guide.showModal();
    guide.scrollTop = 0;
  }

  /* ---- doing things ---- */
  function persist() {
    if (s.over) {
      store.drop(SAVE);
      const got = store.get(SHELF) || {};
      got[s.over.id] = (got[s.over.id] || 0) + 1;
      store.set(SHELF, got);
    } else store.set(SAVE, S.save(s));
  }
  function defaults() { note = ''; acts = acts.filter(a => !S.checkPlan(s, pace, [a])); while (used() > S.teamsOf(s)) acts.pop(); }

  // One entry point for live play and for replaying a save, so the record reads the same after a reload.
  function advance(e) {
    const before = { month: s.month, refused: s.gateWait > 1, memo: s.memo };
    S.step(s, e);
    if (e[0] === 'c' && s.answer) diary.push({ m: before.month, t: s.answer.after });
    if (e[0] === 'p' && !s.over) diary.push({ m: before.month, t: T.strings.pactBroken });
    if (e[0] === 'm') { pace = e[1]; acts = e[2].slice(); const o = observe(before); if (o.length) diary.push({ m: s.month, t: o.join(' ') }); }
  }
  function perform(e) {
    advance(e);
    fresh = e[0] === 'm';
    persist();
    defaults();
    draw(true);
    if (s.over) scrollTo(0, 0);
  }
  function begin(seed, prior) { s = S.newGame(seed, prior); pace = 'full'; acts = []; diary = []; note = ''; persist(); draw(true); scrollTo(0, 0); }
  function resume() {
    const v = store.get(SAVE);
    try {
      if (!v || v.version !== S.VERSION) throw new Error('old save');
      s = S.newGame(v.seed, v.prior); diary = []; acts = [];
      v.log.forEach(advance);
      defaults();
    } catch (err) { s = null; store.drop(SAVE); }
    draw(true);
  }

  function toggle(id, on) {
    const a = on ? [id, on] : [id], i = acts.findIndex(b => b[0] === id && b[1] === a[1]);
    note = '';
    if (i >= 0) acts.splice(i, 1);
    else {
      const err = S.checkPlan(s, pace, acts.concat([a]));
      if (!err) acts.push(a);
      else if (err === 'not enough teams') note = 'All teams are assigned. Take one off something first.';
      else return;
    }
    redrawPlan();
  }
  function redrawPlan() {
    const f = document.activeElement, sel = f && f.dataset ? (f.dataset.act ? `[data-act="${f.dataset.act}"]${f.dataset.on ? `[data-on="${f.dataset.on}"]` : ''}` : f.dataset.pace ? `[data-pace="${f.dataset.pace}"]` : null) : null;
    document.getElementById('active').outerHTML = planSheet();
    if (sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  }

  const does = {
    guide: openGuide, close: () => guide.close(), resume,
    leave: () => { s = null; draw(); scrollTo(0, 0); }, // the run stays saved
    run: () => { if (!S.checkPlan(s, pace, acts)) perform(['m', pace, acts.map(a => a.slice())]); },
    pact: () => perform(['p']),
    again: () => { s = null; draw(); scrollTo(0, 0); },
    same: () => begin(s.seed, s.prior)
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (ev.target === guide) return guide.close();
    if (!b || b.disabled) return;
    if (b.dataset.do) does[b.dataset.do]();
    else if (b.dataset.choose) perform(['c', +b.dataset.choose]);
    else if (b.dataset.pace) { pace = b.dataset.pace; redrawPlan(); }
    else if (b.dataset.act) toggle(b.dataset.act, b.dataset.on);
  });
  document.addEventListener('submit', ev => {
    ev.preventDefault();
    begin(document.getElementById('seed').value.trim() || newSeed(), new FormData(ev.target).get('prior'));
  });
  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || guide.open || /^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return;
    const k = ev.key.toLowerCase();
    if (k === 'h' && s) return openGuide();
    if (!s || s.over) return;
    if (s.memo) { const b = document.querySelector(`[data-choose="${+k - 1}"]`); if (b && !b.disabled) perform(['c', +k - 1]); return; }
    if (k >= '1' && k <= '4' && k.length === 1) return S.canCorrect(s, S.TESTS[k - 1]) && toggle('correct', S.TESTS[k - 1]);
    if (KEYS[k]) return S.actionOpen(s, KEYS[k]) && toggle(KEYS[k]);
    if (k === 'arrowleft' || k === 'arrowright') { pace = S.PACES[Math.max(0, Math.min(2, S.PACES.indexOf(pace) + (k === 'arrowright' ? 1 : -1)))]; ev.preventDefault(); return redrawPlan(); }
    if (k === 'enter' && ev.target.tagName !== 'BUTTON') { ev.preventDefault(); does.run(); }
  });
  let w = innerWidth, timer;
  addEventListener('resize', () => { if (innerWidth === w || !s) return; w = innerWidth; clearTimeout(timer); timer = setTimeout(() => draw(), 120); });

  draw();
})();
