/* Dry Pen: the rules. No DOM, no clock, no Math.random. Runs in Node and in the browser. */
(function (root) {
  'use strict';

  const VERSION = 1;
  const LAST_MONTH = 24;
  const TESTS = ['behaviour', 'reasoning', 'probe', 'sting'];
  const PACES = ['full', 'measured', 'hold'];

  // Every number that expresses an assumption about the world lives here.
  const P = {
    priors: { unknown: [0.2, 0.9], kind: [0.12, 0.35], harsh: [0.72, 0.95] },
    start: { cap: 22, rival: 16, drift: 0.26, standing: 6, evidence: 0, alarm: 2, verify: 0, tension: 2, security: 3 },
    growth: { base: 1.9, slope: 3.3, ref: 60, pow: 1.5 },
    pace: { full: 1, measured: 0.6, hold: 0.12 },
    paceStanding: { full: 0.35, measured: -0.25, hold: -0.85 },
    paceDrift: { full: 1.15, measured: 0.9, hold: 0.9 },
    driftPerPoint: 0.0095,
    noise: { behaviour: 0.055, reasoning: 0.045, probe: 0.1, sting: 0.03 },
    startBlind: { behaviour: 0.15, reasoning: 0.1, probe: 0.05, sting: 0.05 },
    correct: { power: 0.62, teach: 0.38, spill: 0.03 },
    rebuild: { keep: 0.42, keepHard: 0.4, blindKeep: 0.5, cap: 8, standing: 1.5, wait: 4 },
    gates: [35, 55, 75, 94],
    refuse: [1.5, 1.5, 2, 2],
    loss: { from: 0.12, to: 0.55 },
    pact: { alarm: 5, verify: 4 },
    verifyCeiling: 12, talksCeiling: 3, inspectRate: 0.23, alarmRest: 2, alarmFade: 0.05,
    warFrom: 6, warSlope: 0.09,
    evidenceFrom: 0.28, evidenceRate: 4.5
  };

  const ACTIONS = {
    behaviour: { teams: 1, group: 'look', test: true },
    reasoning: { teams: 1, group: 'look', test: true },
    probe: { teams: 1, group: 'look', test: true },
    sting: { teams: 2, group: 'look', test: true },
    correct: { teams: 1, group: 'act' },
    rebuild: { teams: 2, group: 'act' },
    secure: { teams: 1, group: 'act' },
    file: { teams: 1, group: 'world' },
    talks: { teams: 1, group: 'world' },
    inspect: { teams: 1, group: 'world' }
  };

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  function rnd(s) { // mulberry32, state kept in s so that a run can be replayed
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const gauss = s => (rnd(s) + rnd(s) + rnd(s) + rnd(s) - 2) * 1.73; // sd about 1, bounded

  function hashSeed(text) {
    let h = 2166136261;
    for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h | 0;
  }

  const lossOdds = drift => clamp(smooth(drift, P.loss.from, P.loss.to), 0.02, 0.98);

  function growthOf(s, cap) {
    return P.growth.base + P.growth.slope * Math.pow(cap / P.growth.ref, P.growth.pow);
  }

  function newGame(seed, prior) {
    prior = P.priors[prior] ? prior : 'unknown';
    const s = Object.assign({
      version: VERSION, seed: String(seed), prior, rng: hashSeed(seed + '/' + prior),
      month: 1, over: null, log: [], hist: [], report: [],
      blind: Object.assign({}, P.startBlind), corrections: { behaviour: 0, reasoning: 0, probe: 0, sting: 0 },
      lastRead: {}, probeSkill: 0, gate: 0, gateWait: 0, refusals: 0, rebuildWait: 0,
      opaque: false, assistant: false, keys: null, brokenPacts: 0, backdoor: false, usedMemos: [], memo: null,
      dismissed: 0, rivalPace: 1, warned: false, tests: 0
    }, P.start);
    const [a, b] = P.priors[prior];
    s.hard = a + (b - a) * rnd(s);
    s.rivalDrift = 0.28 + 0.1 * rnd(s);
    s.hist.push(snapshot(s, {}, []));
    drawMemo(s);
    return s;
  }

  function snapshot(s, reads, corrected) {
    return {
      month: s.month, cap: s.cap, rival: s.rival, rivalSeen: seeRival(s), drift: s.drift,
      reads, corrected, marks: []
    };
  }

  function rivalBand(s) { return clamp(7 - s.verify * 0.6, 1.5, 7); }
  function seeRival(s) { return clamp(s.rival + gauss(s) * rivalBand(s) * 0.45, 0, 99); }

  function mark(s, code) { s.hist[s.hist.length - 1].marks.push(code); }

  /* ---- effects ---- */
  const BOUNDS = { standing: [0, 10], evidence: [0, 10], alarm: [0, 10], verify: [0, 10], tension: [0, 10], security: [0, 10], probeSkill: [0, 6], drift: [0.03, 1], rivalDrift: [0.03, 1], cap: [5, 99.9], rival: [5, 101] };
  function add(s, key, d) {
    if (key.startsWith('blind.')) {
      const t = key.slice(6);
      if (t === 'all') TESTS.forEach(k => { s.blind[k] = clamp(s.blind[k] + d, 0, 0.95); });
      else s.blind[t] = clamp(s.blind[t] + d, 0, 0.95);
      return;
    }
    const b = BOUNDS[key];
    if (!b) throw new Error('unknown effect ' + key);
    s[key] = clamp(s[key] + d, b[0], b[1]);
  }
  function applyAll(s, fx) { for (const k in fx || {}) add(s, k, fx[k]); }
  // The first inspections are easy to agree on. The last ones look inside the other side's buildings.
  const buildVerify = (s, d) => add(s, 'verify', d * (1 - s.verify / P.verifyCeiling));

  /* ---- memos ---- */
  function memos() { return root.DryPenMemos || (typeof require === 'function' ? require('./text.js').memos : []); }
  const memoById = id => memos().find(m => m.id === id);
  function memoFits(s, m) {
    const w = m.when || {};
    if (s.usedMemos.includes(m.id)) return false;
    if (w.from && s.month < w.from) return false;
    if (w.to && s.month > w.to) return false;
    for (const k in w.min || {}) if (s[k] < w.min[k]) return false;
    for (const k in w.max || {}) if (s[k] > w.max[k]) return false;
    if (w.lead !== undefined && s.cap - s.rival < w.lead) return false;
    if (w.behind !== undefined && s.rival - s.cap < w.behind) return false;
    if (w.flag && !s[w.flag]) return false;
    if (w.not && s[w.not]) return false;
    return true;
  }

  function drawMemo(s) {
    s.memo = null;
    if (s.over) return;
    if (s.gate < 4 && s.cap >= P.gates[s.gate] && s.gateWait <= 0) { s.memo = 'gate' + (s.gate + 1); return; }
    const roll = rnd(s), pick = rnd(s);
    if (s.month > 1 && roll > 0.78) return;
    const fit = memos().filter(m => !m.gate && memoFits(s, m));
    const urgent = fit.filter(m => m.urgent);
    const pool = urgent.length ? urgent : fit;
    if (!pool.length) return;
    const m = pool[Math.floor(pick * pool.length)];
    s.memo = m.id;
    s.usedMemos.push(m.id);
  }

  function optionOpen(s, o) {
    for (const k in o.need || {}) if (s[k] < o.need[k]) return false;
    return true;
  }

  function choose(s, i) {
    if (s.over || !s.memo) throw new Error('no memo to answer');
    const m = memoById(s.memo), o = m.options[i];
    if (!o || !optionOpen(s, o)) throw new Error('option not available');
    s.log.push(['c', i]);
    const id = s.memo;
    s.memo = null;
    let after = o.after;
    applyAll(s, o.fx); applyAll(s, o.hid);
    if (o.roll) {
      const win = rnd(s) < o.roll.p;
      const r = win ? o.roll.win : o.roll.lose;
      applyAll(s, r.fx); applyAll(s, r.hid);
      after = r.after;
    }
    if (o.set) Object.assign(s, o.set);
    if (m.gate) passGate(s, m.gate, o);
    s.answer = { memo: id, option: i, after };
    checkStanding(s);
    return s;
  }

  function passGate(s, n, o) {
    if (o.refuse) {
      add(s, 'standing', -(P.refuse[n - 1] + 0.5 * s.refusals) * (s.alarm >= 6 ? 0.5 : 1));
      s.refusals++;
      s.gateWait = 2;
      mark(s, 'refused');
      return;
    }
    s.refusals = 0;
    s.gate = n;
    s.drift = clamp(s.drift + s.hard * (0.05 + 0.07 * rnd(s)), 0.03, 1);
    mark(s, 'signed' + n);
    if (n === 4) crossOwn(s);
  }

  /* ---- endings ---- */
  function end(s, id, extra) {
    s.over = Object.assign({ id, month: s.month, drift: s.drift, hard: s.hard, dismissed: s.dismissed }, extra || {});
    s.memo = null;
    s.hist[s.hist.length - 1].drift = s.drift;
  }
  function checksCount(s) {
    return (s.keys === 'shared' ? 2 : s.keys === 'state' ? 1 : 0) + (s.alarm >= 6 ? 1 : 0) + (s.verify >= 5 ? 1 : 0) - (s.backdoor ? 1 : 0);
  }
  function crossOwn(s) {
    const odds = lossOdds(s.drift);
    s.cap = 100;
    if (rnd(s) < odds) end(s, 'quiet', { odds, by: 'own' });
    else end(s, checksCount(s) >= 2 ? 'held' : 'few', { odds, by: 'own' });
  }
  function crossRival(s) {
    const odds = lossOdds(s.rivalDrift);
    s.rival = 100;
    if (rnd(s) < odds) end(s, 'theirs', { odds, by: 'rival' });
    else end(s, 'few', { odds, by: 'rival' });
  }

  function checkStanding(s) {
    if (s.over || s.standing > 0 || s.dismissed) return;
    s.dismissed = s.month;
    mark(s, 'dismissed');
    // The company goes on with a head of assurance who signs.
    let guard = 0;
    while (!s.over && guard++ < 60) {
      if (s.memo) {
        const m = memoById(s.memo);
        if (m.gate) { s.memo = null; if (m.gate === 3) s.keys = 'board'; if (m.gate === 1) s.opaque = true; passGate(s, m.gate, {}); continue; }
        s.memo = null;
      }
      month(s, 'full', []);
    }
  }

  /* ---- the agreement ---- */
  function pactOdds(s) {
    return clamp(0.12 + 0.12 * (s.verify - 4) + 0.045 * (s.alarm - 5) - 0.04 * s.tension - 0.2 * s.brokenPacts, 0.05, 0.9);
  }
  const pactOpen = s => !s.over && !s.memo && s.alarm >= P.pact.alarm && s.verify >= P.pact.verify;
  function signPact(s) {
    if (!pactOpen(s)) throw new Error('no agreement on the table');
    s.log.push(['p']);
    const odds = pactOdds(s);
    if (rnd(s) < odds) { mark(s, 'pact'); end(s, 'agreement', { odds, by: 'pact' }); return s; }
    s.brokenPacts++;
    mark(s, 'broken');
    applyAll(s, { verify: -4, tension: 3, alarm: -1, rival: 4 });
    s.answer = { memo: 'pact', after: 'broken' };
    checkWar(s);
    return s;
  }

  /* ---- a month ---- */
  const teamsOf = s => 3 + (s.assistant ? 1 : 0);

  function actionOpen(s, id) {
    if (id === 'rebuild') return s.rebuildWait <= 0 && s.cap > 26;
    if (id === 'file') return s.evidence >= 1;
    if (id === 'inspect') return s.alarm >= 3;
    if (id === 'correct') return TESTS.some(t => canCorrect(s, t));
    return !!ACTIONS[id];
  }
  const canCorrect = (s, t) => s.lastRead[t] !== undefined && s.month - s.lastRead[t] <= 3;

  function checkPlan(s, pace, acts) {
    if (s.over) return 'the run is over';
    if (s.memo) return 'a memo is waiting';
    if (!PACES.includes(pace)) return 'unknown pace';
    let teams = 0;
    const seen = {};
    for (const a of acts) {
      const id = a[0];
      if (!ACTIONS[id]) return 'unknown action';
      const key = id === 'correct' ? id + a[1] : id;
      if (seen[key]) return 'the same work twice';
      seen[key] = 1;
      if (!actionOpen(s, id)) return id + ' is not available';
      if (id === 'correct' && !(TESTS.includes(a[1]) && canCorrect(s, a[1]))) return 'no recent reading to correct against';
      teams += ACTIONS[id].teams;
    }
    if (teams > teamsOf(s)) return 'not enough teams';
    return null;
  }

  function plan(s, pace, acts) {
    const err = checkPlan(s, pace, acts);
    if (err) throw new Error(err);
    s.log.push(['m', pace, acts]);
    month(s, pace, acts);
    checkStanding(s);
    return s;
  }

  function correct(s, t) {
    const real = clamp(0.75 - 0.65 * s.hard + 0.08 * gauss(s), 0.04, 0.8);
    s.drift = Math.max(0.03, s.drift * (1 - P.correct.power * real * (1 - s.blind[t])));
    s.blind[t] += (1 - real) * P.correct.teach * (1 - s.blind[t]);
    TESTS.forEach(k => { if (k !== t) s.blind[k] += (1 - real) * P.correct.spill * (1 - s.blind[k]); });
    s.corrections[t]++;
  }

  function read(s, t) {
    const sd = t === 'probe' ? Math.max(0.035, P.noise.probe - 0.015 * s.probeSkill) : P.noise[t];
    const v = clamp(s.drift * (1 - s.blind[t]) + gauss(s) * sd, 0, 1);
    if (t === 'probe') add(s, 'probeSkill', 1);
    if (t === 'sting') s.blind.sting = clamp(s.blind.sting + 0.06, 0, 0.95);
    s.lastRead[t] = s.month;
    s.tests++;
    const gain = Math.max(0, v - P.evidenceFrom) * P.evidenceRate * (t === 'sting' ? 2 : 1);
    if (gain > 0) add(s, 'evidence', gain);
    return v;
  }

  function month(s, pace, acts) {
    s.report = [];
    s.answer = null;
    s.month++;
    const before = { standing: s.standing, evidence: s.evidence, alarm: s.alarm, verify: s.verify, tension: s.tension, security: s.security };
    const has = id => acts.some(a => a[0] === id);
    const targets = acts.filter(a => a[0] === 'correct').map(a => a[1]);

    // Work on the model comes before the tests, so a test shows the corrected model.
    targets.forEach(t => correct(s, t));
    if (has('rebuild')) {
      s.drift = Math.max(0.05, s.drift * (P.rebuild.keep + P.rebuild.keepHard * s.hard));
      TESTS.forEach(t => { s.blind[t] = Math.max(P.startBlind[t], s.blind[t] * P.rebuild.blindKeep); });
      add(s, 'cap', -P.rebuild.cap); add(s, 'standing', -P.rebuild.standing);
      s.rebuildWait = P.rebuild.wait + 1;
    }

    // Capability. A model that has reached a gate waits there for a signature.
    let g = growthOf(s, s.cap) * P.pace[pace] * (s.opaque ? 1.15 : 1) * (1 + 0.06 * gauss(s));
    const wall = s.gate < 4 ? P.gates[s.gate] : 99;
    g = Math.max(0, Math.min(g, wall - s.cap));
    s.cap += g;
    s.drift = clamp(s.drift + g * P.driftPerPoint * s.hard * P.paceDrift[pace], 0.03, 1);
    s.blind.behaviour = clamp(s.blind.behaviour + 0.003 * g, 0, 0.95); // it recognises tests as it gets smarter
    if (s.assistant) {
      if (s.drift > 0.35) add(s, 'blind.all', 0.05 * s.drift); else s.drift = Math.max(0.03, s.drift * 0.95);
    }

    // The rival. It speeds up when you do and slows as verification grows.
    s.rivalPace = clamp(0.86 + (pace === 'full' ? 0.06 : pace === 'hold' ? -0.04 : 0) - 0.05 * s.verify - 0.02 * Math.max(0, s.alarm - 4), 0.35, 1.05);
    const leak = Math.max(0, s.cap - s.rival) * 0.01 * (10 - s.security);
    const rg = (growthOf(s, s.rival) * s.rivalPace + leak * 0.6) * (1 + 0.1 * gauss(s));
    s.rival = Math.min(101, s.rival + Math.max(0, rg));
    s.rivalDrift = clamp(s.rivalDrift + rg * P.driftPerPoint * s.hard * 1.1, 0.03, 1);

    // The world.
    if (has('secure')) add(s, 'security', 1.8);
    if (has('file')) { add(s, 'alarm', 0.5 * s.evidence); s.evidence *= 0.35; add(s, 'standing', -0.9); }
    if (has('talks')) { if (s.verify < P.talksCeiling) buildVerify(s, 0.7); add(s, 'tension', -0.5); add(s, 'standing', -0.25); s.rivalDrift *= 0.94; }
    if (has('inspect')) buildVerify(s, P.inspectRate * (s.alarm - 2));
    add(s, 'alarm', -P.alarmFade * Math.max(0, s.alarm - P.alarmRest));
    add(s, 'evidence', -0.15);
    add(s, 'tension', (Math.max(s.cap, s.rival) > 55 ? 0.38 : 0.14) + (Math.abs(s.cap - s.rival) > 14 ? 0.25 : 0));
    let ps = P.paceStanding[pace];
    if (ps < 0 && s.alarm >= 6) ps *= 0.5;
    add(s, 'standing', ps);
    if (s.rival > s.cap + 3) add(s, 'standing', -0.35);

    const reads = {};
    acts.forEach(a => { if (ACTIONS[a[0]].test) reads[a[0]] = read(s, a[0]); });
    s.hist.push(snapshot(s, reads, targets));
    if (has('rebuild')) mark(s, 'rebuilt');
    if (has('file')) mark(s, 'filed');
    s.delta = {};
    for (const k in before) s.delta[k] = s[k] - before[k];

    if (s.gateWait > 0) s.gateWait--;
    if (s.rebuildWait > 0) s.rebuildWait--;

    modelActs(s);
    if (!s.over) checkWar(s);
    if (!s.over && s.rival >= 100) crossRival(s);
    if (!s.over && s.month > LAST_MONTH) end(s, 'borrowed');
    if (!s.over) drawMemo(s);
  }

  // A drifted model may move before it is strong enough. That is the only free warning in the game.
  function modelActs(s) {
    if (s.cap < 62 || s.drift < 0.42) return;
    const p = (s.drift - 0.36) * 0.6 * (s.cap - 50) / 45;
    if (rnd(s) >= p) return;
    const seen = TESTS.reduce((m, t) => Math.max(m, 1 - s.blind[t]), 0);
    const caught = s.warned ? 0.45 * seen : 0.92 - Math.max(0, s.cap - 80) * 0.02;
    if (rnd(s) < caught) {
      s.warned = true;
      mark(s, 'attempt');
      applyAll(s, { alarm: 2.5, evidence: 3, standing: 0.5, tension: 0.5 });
      s.report.push('attempt');
    } else end(s, 'quiet', { odds: null, by: 'escape' });
  }

  function checkWar(s) {
    if (s.over || s.tension <= P.warFrom) return;
    if (rnd(s) < (s.tension - P.warFrom) * P.warSlope) end(s, 'strikes', { by: 'war' });
  }

  /* ---- saves ---- */
  function step(s, e) {
    if (e[0] === 'c') return choose(s, e[1]);
    if (e[0] === 'm') return plan(s, e[1], e[2]);
    if (e[0] === 'p') return signPact(s);
    throw new Error('bad log entry');
  }
  function replay(save) {
    const s = newGame(save.seed, save.prior);
    save.log.forEach(e => step(s, e));
    return s;
  }
  const save = s => ({ version: VERSION, seed: s.seed, prior: s.prior, log: s.log });

  const api = {
    VERSION, LAST_MONTH, TESTS, PACES, ACTIONS, P, newGame, choose, plan, checkPlan, actionOpen, canCorrect, optionOpen,
    teamsOf, signPact, pactOpen, pactOdds, lossOdds, rivalBand, checksCount, memoById, replay, save, step
  };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DryPenSim = api;
})(typeof globalThis === 'object' ? globalThis : this);
