/* Castle Crack - grafica, menu, tocco e suoni. Licenza MIT. */
(function () {
  'use strict';
  const { SOLDIERS, TANKS, W, H, LEVELS, weekOf, unlocked, PER_WEEK, MAXN, Game, levelDef, dist, cross, tier, maxLinks, rng } = TC;
  const cv = document.getElementById('c'), x = cv.getContext('2d');
  const COL = [
    ['#b9c0c8', '#8d959f', '#6b737d'], ['#3fd0c9', '#1ea39d', '#12736f'],
    ['#ff9b3d', '#e2741a', '#a9520c'], ['#b57bf0', '#8a4fd0', '#62339a']];
  const THEME = {
    prato: { bg: '#8fd14f', bg2: '#84c646', edge: '#e8cf94' }, neve: { bg: '#d9eefb', bg2: '#c9e5f7', edge: '#f7fbff' },
    lava: { bg: '#4a3b4d', bg2: '#423445', edge: '#ff7a1f' }, deserto: { bg: '#f5d58a', bg2: '#eecb7a', edge: '#c98f4a' }
  };

  /* ---------- salvataggio ---------- */
  let save = { max: 1, stars: {}, mute: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem('torri-contese') || '{}')); } catch (e) { }
  save.up = Object.assign({ troops: 0, grow: 0, speed: 0 }, save.up);
  save.colors = save.colors || [0]; save.color = save.color || 0; save.chests = save.chests || {};
  // chi aveva gia' giocato riceve le monete dei livelli superati
  if (save.coins === undefined) save.coins = Object.values(save.stars).reduce((a, s) => a + 10 + s * 10, 0);
  const UPGRADES = [
    { id: 'troops', name: 'Guarnigione', desc: l => '+' + l * 2 + ' omini alla partenza' },
    { id: 'grow', name: 'Reclutamento', desc: l => '+' + l * 6 + '% crescita torri' },
    { id: 'speed', name: 'Stivali', desc: l => '+' + l * 6 + '% velocità truppe' }];
  const COSTS = [100, 200, 350, 500, 700];
  save.upMan = Object.assign({ atk: 0, hp: 0, spd: 0 }, save.upMan);
  save.upTank = Object.assign({ atk: 0, hp: 0, spd: 0 }, save.upTank);
  const UNIT_UPS = [
    [{ id: 'atk', name: 'Forza', desc: l => '+' + l * 8 + '% danno alle torri' }, { id: 'hp', name: 'Resistenza', desc: l => '+' + l * 10 + '% vita dei soldati' }, { id: 'spd', name: 'Scatto', desc: l => '+' + l * 7 + '% velocità dei soldati' }],
    [{ id: 'atk', name: 'Cannone', desc: l => '+' + l * 8 + '% danno alle torri' }, { id: 'hp', name: 'Corazza', desc: l => '+' + l * 10 + '% vita dei carri' }, { id: 'spd', name: 'Motore', desc: l => '+' + l * 7 + '% velocità dei carri' }]];
  let sub = 0;   // cosa si potenzia: torri, soldati, carri
  const SKINS = [
    { name: 'Azzurro', price: 0, pal: ['#3fd6cf', '#1ea8a2', '#12736f'] },
    { name: 'Rosso', price: 300, pal: ['#ff6470', '#dc3545', '#9b1f2c'] },
    { name: 'Verde', price: 400, pal: ['#4fd66a', '#27a844', '#17702c'] },
    { name: 'Rosa', price: 500, pal: ['#ff85c8', '#e24a9e', '#9c2a6a'] },
    { name: 'Blu', price: 700, pal: ['#5b9dff', '#2f6fe0', '#1c479a'] }];
  const bonus = () => ({ troops: save.up.troops * 2, grow: save.up.grow * .06, speed: save.up.speed * .06, soldier: save.soldier, tank: save.tank, upMan: save.upMan, upTank: save.upTank });
  /* esercito sbloccato in base al livello piu' alto battuto */
  const beaten = () => (save.max || 1) - 1;
  const owned = list => list.filter(k => beaten() >= k.req);
  const best = list => owned(list).pop().id;
  save.soldier = save.soldier || best(SOLDIERS); save.tank = save.tank || best(TANKS);
  let news = [];   // sbloccati con l'ultima vittoria (vengono messi subito in campo)
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  let prize = 0, chest = 0;   // premi dell'ultima vittoria
  save.skins = save.skins || ['soldato']; save.skin = save.skin || 'soldato';
  const MEN = [
    ['soldato', 'Soldato', 0], ['cavaliere', 'Cavaliere', 300], ['pirata', 'Pirata', 400], ['cuoco', 'Cuoco', 350],
    ['natale', 'Natale', 400], ['mago', 'Mago', 500], ['cowboy', 'Cowboy', 500], ['vichingo', 'Vichingo', 600],
    ['ninja', 'Ninja', 600], ['zucca', 'Zucca', 650], ['robot', 'Robot', 800], ['astronauta', 'Astronauta', 900], ['re', 'Re', 1200]];
  // la vetrina cambia ogni settimana: 3 skin a rotazione
  const showcase = () => [0, 1, 2].map(i => MEN[1 + (weekOf() * 3 + i) % (MEN.length - 1)]);
  const MISSIONS = [
    { id: 'wins', text: 'Vinci 8 livelli', goal: 8, pay: 100 },
    { id: 'captures', text: 'Conquista 40 torri', goal: 40, pay: 100 },
    { id: 'perfect', text: 'Ottieni 3 stelle 4 volte', goal: 4, pay: 150 }];
  function weekly() {   // le missioni ripartono ogni lunedi'
    if (!save.week || save.week.n !== weekOf()) save.week = { n: weekOf(), wins: 0, captures: 0, perfect: 0, paid: {}, chest: false };
    return save.week;
  }
  let gained = '';   // cosa c'era nell'ultimo baule settimanale
  const store = () => { try { localStorage.setItem('torri-contese', JSON.stringify(save)); } catch (e) { } };

  /* ---------- suoni sintetizzati ---------- */
  let ac = null, lastSnd = {};
  function tone(f, dur, type, vol, to, delay) {
    if (save.mute || !ac) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function sound(k) {
    const now = performance.now();
    if (now - (lastSnd[k] || 0) < 90) return;
    lastSnd[k] = now;
    if (k === 'link') tone(380, .12, 'triangle', .12, 620);
    else if (k === 'cut') tone(500, .12, 'sawtooth', .07, 150);
    else if (k === 'capture') { tone(523, .1, 'square', .06); tone(784, .18, 'square', .06, null, .09); }
    else if (k === 'lost') tone(260, .3, 'square', .06, 110);
    else if (k === 'boom') tone(120, .3, 'sawtooth', .16, 35);
    else if (k === 'shot') tone(900, .07, 'square', .03, 300);
    else if (k === 'clash') tone(200, .05, 'triangle', .05, 90);
    else if (k === 'no') tone(150, .15, 'square', .07);
    else if (k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .14, null, i * .12));
    else if (k === 'over') [392, 330, 262].forEach((f, i) => tone(f, .35, 'triangle', .14, null, i * .18));
    else tone(600, .06, 'sine', .08);
  }

  /* ---------- schermo: canvas 3D sotto, menu e numeri sopra ---------- */
  let S = 1, OX = 0, OY = 0, VW = 0, VH = 0, D = 1;
  const scene = Scene3D.createScene(document.getElementById('w'));
  function resize() {
    D = Math.min(2, window.devicePixelRatio || 1);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = VW * D; cv.height = VH * D; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
    // margini per tacca e barra di iPhone
    const safe = getComputedStyle(document.getElementById('safe'));
    const st = parseFloat(safe.paddingTop) || 0, sb = parseFloat(safe.paddingBottom) || 0, free = VH - st - sb;
    S = Math.min(VW / W, free / (H + 66)); OX = (VW - W * S) / 2; OY = st + (free - H * S) / 2 + 26 * S;
    scene.resize(VW, VH, D, Math.max(OY + Math.max(-OY / S + 30, -20) * S + 46 * S, 0));
  }
  window.addEventListener('resize', resize);
  /* punto del mondo -> coordinate dei menu */
  const onHud = (a, b, h) => { const p = scene.project(a, b, h); return { x: (p.x - OX) / S, y: (p.y - OY) / S }; };

  /* ---------- forme ---------- */
  function rr(c, a, b, w, h, r) {
    c.beginPath(); c.moveTo(a + r, b); c.arcTo(a + w, b, a + w, b + h, r); c.arcTo(a + w, b + h, a, b + h, r);
    c.arcTo(a, b + h, a, b, r); c.arcTo(a, b, a + w, b, r); c.closePath();
  }
  const fill = (c, col) => { c.fillStyle = col; c.fill(); };
  const circ = (c, a, b, r, col) => { c.beginPath(); c.arc(a, b, r, 0, 7); fill(c, col); };
  const oval = (c, a, b, rx, ry, col) => { c.beginPath(); c.ellipse(a, b, rx, ry, 0, 0, 7); fill(c, col); };
  function text(c, s, a, b, size, col, stroke) {
    c.font = '900 ' + size + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (stroke) { c.lineWidth = size / 5; c.lineJoin = 'round'; c.strokeStyle = stroke; c.strokeText(s, a, b); }
    c.fillStyle = col; c.fillText(s, a, b);
  }

  /* ---------- stato ---------- */
  let tiers = [], screen = 'home', game = null, level = 1, speed = 1, paused = false, fx = [], drag = null, buttons = [], page = 0, endT = 0, hint = '', hintT = 0, clock = 0;
  function start(l) {
    level = l; game = new Game(levelDef(l), Date.now() & 0xffff, bonus());
    screen = 'play'; paused = false; fx = []; drag = null; endT = 0; scene.load(game, game.def.theme);
    tiers = game.towers.map(tier);
    hint = game.def.tip || ''; hintT = hint ? 9 : 0;
  }
  window.goBack = function () {
    if (screen === 'play') { screen = 'levels'; page = Math.floor((level - 1) / 20); return true; }
    if (screen === 'levels' || screen === 'shop' || screen === 'missions') { screen = 'home'; return true; }
    return false;
  };

  /* ---------- disegno ---------- */
  function button(label, a, b, w, h, col, fn, size) {
    rr(x, a, b + 4, w, h, 14); fill(x, 'rgba(0,0,0,.25)');
    rr(x, a, b, w, h, 14); fill(x, col);
    if (label) text(x, label, a + w / 2, b + h / 2 + 1, size || 18, '#fff', 'rgba(0,0,0,.25)');
    buttons.push({ a, b, w, h, fn });
  }
  function hand(a, b) {
    x.save(); x.translate(a, b); x.rotate(-.35);
    x.lineWidth = 2.5; x.strokeStyle = '#1d2b3a'; x.fillStyle = '#fff';
    rr(x, -4, 0, 9, 24, 4.5); x.fill(); x.stroke(); rr(x, -10, 17, 24, 20, 8); x.fill(); x.stroke();
    x.restore();
  }
  function drawGame() {
    const T = game.towers;
    // numeri e posti strada sopra ogni torre, quelle davanti per ultime
    T.slice().sort((a, b) => a.y - b.y).forEach(t => {
      const p = onHud(t.x, t.y, scene.height(t.id)), label = t.n >= MAXN ? 'MAX' : String(t.n);
      const m = maxLinks(t), used = game.linksFrom(t.id).length;
      rr(x, p.x - 20, p.y - 25, 40, 20, 10); fill(x, COL[t.o][2]); x.lineWidth = 1.5; x.strokeStyle = '#fff'; x.stroke();
      text(x, label, p.x, p.y - 14.5, 14, '#fff');
      if (t.o) for (let i = 0; i < m; i++) circ(x, p.x - (m - 1) * 5 + i * 10, p.y + 1, 3.5, i < used ? '#fff' : 'rgba(0,0,0,.35)');
    });
    if (drag && drag.from !== null) {
      const A = onHud(T[drag.from].x, T[drag.from].y, 8);
      const B = drag.over !== null ? onHud(T[drag.over].x, T[drag.over].y, 8) : { x: drag.hx, y: drag.hy };
      const ok = drag.over === null || game.canLink(drag.from, drag.over) === 'ok';
      x.strokeStyle = ok ? '#fff' : '#ff3b3b'; x.lineWidth = 5; x.setLineDash([9, 8]);
      x.beginPath(); x.moveTo(A.x, A.y); x.lineTo(B.x, B.y); x.stroke(); x.setLineDash([]);
      circ(x, B.x, B.y, 8, ok ? '#fff' : '#ff3b3b');
    } else if (drag && drag.trail.length > 1) {
      x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath();
      drag.trail.forEach((p, i) => i ? x.lineTo(p.hx, p.hy) : x.moveTo(p.hx, p.hy)); x.stroke();
    }
    // livello 1: la manina mostra il gesto finche' non apri una strada
    if (level === 1 && !drag && !game.over && !game.linksFrom(0).length && T[0].o === 1) {
      const A = onHud(T[0].x, T[0].y, 20), B = onHud(T[1].x, T[1].y, 20), k = Math.min(1, (clock % 1.8) / 1.2);
      hand(A.x + (B.x - A.x) * k, A.y + (B.y - A.y) * k);
    }
    for (const f of fx) {   // coriandoli della vittoria
      x.fillStyle = f.c; x.fillRect(f.x + Math.sin(f.t * 6 + f.v) * 14, f.y + f.t * f.v, 6, 10);
    }
  }
  function hud() {
    const top = Math.max(-OY / S + 30, -20);
    const tot = [0, 0, 0, 0];
    for (const t of game.towers) if (t.o) tot[t.o] += t.n + 3;
    const sum = tot[1] + tot[2] + tot[3] || 1;
    button('‹', 8, top, 38, 34, '#44546a', () => window.goBack(), 26);
    x.save(); rr(x, 56, top + 4, 200, 26, 13); x.clip();
    let a = 56;
    for (const o of [1, 2, 3]) { x.fillStyle = COL[o][1]; const w = 200 * tot[o] / sum; x.fillRect(a, top + 4, w + .5, 26); a += w; }
    x.restore(); rr(x, 56, top + 4, 200, 26, 13); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke();
    text(x, 'LIVELLO ' + level, 156, top + 18, 14, '#fff', 'rgba(0,0,0,.45)');
    button(speed + '×', 264, top, 38, 34, speed > 1 ? '#e2741a' : '#44546a', () => speed = speed === 1 ? 2 : 1, 15);
    button('↻', 309, top, 38, 34, '#44546a', () => start(level), 22);
    button(paused ? '▶' : 'II', 354, top, 38, 34, '#44546a', () => paused = !paused, 16);
    if (hintT > 0) {
      x.globalAlpha = Math.min(1, hintT);
      x.font = '700 14px system-ui,sans-serif';
      const words = hint.split(' '), lines = [''];
      for (const w of words) { const n = lines.length - 1; if (x.measureText(lines[n] + w).width > 330) lines.push(w + ' '); else lines[n] += w + ' '; }
      rr(x, 20, 646, 360, 16 + lines.length * 19, 12); fill(x, 'rgba(20,30,45,.85)');
      lines.forEach((l, i) => text(x, l.trim(), 200, 664 + i * 19, 14, '#fff'));
      x.globalAlpha = 1;
    }
    if (paused && !game.over) {
      x.fillStyle = 'rgba(15,25,40,.6)'; x.fillRect(-OX / S, top + 46, VW / S, VH / S);
      text(x, 'PAUSA', 200, 260, 40, '#fff');
      button('Continua', 100, 310, 200, 56, '#1ea39d', () => paused = false);
      button(save.mute ? 'Suoni: no' : 'Suoni: sì', 100, 384, 200, 56, '#44546a', () => { save.mute = !save.mute; store(); });
      button('Livelli', 100, 458, 200, 56, '#44546a', () => window.goBack());
    }
    if (game.over && endT > .7) {
      x.fillStyle = 'rgba(15,25,40,.65)'; x.fillRect(-OX / S, -OY / S, VW / S, VH / S);
      buttons = [];
      const win = game.over === 1;
      text(x, win ? 'VITTORIA!' : 'SCONFITTA', 200, 220, 44, win ? '#ffe14d' : '#ff8a80', '#233');
      if (win) for (let i = 0; i < 3; i++) text(x, '★', 130 + i * 70, i === 1 ? 285 : 298, 62, i < stars() ? '#ffd23f' : '#56657a', '#233');
      else text(x, 'Le torri sono cadute. Riprova!', 200, 290, 17, '#fff');
      if (win) {
        coins(200, 348, '+' + Math.round(prize * Math.min(1, (endT - .7) * 1.5)), 24);
        const done = (level - 1) % 5 + 1, region = Math.ceil(level / 5);
        text(x, 'Regione ' + region + ': ' + done * 20 + '%', 200, 388, 15, '#fff');
        rr(x, 90, 402, 220, 14, 7); fill(x, '#324256');
        rr(x, 90, 402, Math.max(14, 220 * done / 5), 14, 7); fill(x, '#ffd23f');
      }
      if (win && news.length) text(x, 'Sbloccato: ' + news.join(' e ') + '!', 200, 170, 20, '#6fe08a', '#233');
      if (win && chest) {
        chestIcon(200, 470, false);
        button('Apri il baule', 100, 504, 200, 56, '#c9861a', () => { save.coins += chest; save.chests[Math.ceil(level / 5)] = true; prize = chest; chest = 0; endT = .7; store(); sound('win'); }, 20);
        return;
      }
      if (win && level < unlocked()) button('Avanti', 100, 436, 200, 60, '#1ea39d', () => start(level + 1), 22);
      button('Rigioca', 100, 512, 200, 52, '#e2741a', () => start(level));
      button('Livelli', 100, 580, 200, 52, '#44546a', () => window.goBack());
    }
  }
  function coins(a, b, label, size) {
    x.font = '900 ' + size + 'px system-ui,sans-serif';
    const r = size * .55, w = x.measureText(label).width + r * 2 + 8, l = a - w / 2;
    circ(x, l + r, b, r, '#e0a100'); circ(x, l + r, b, r * .72, '#ffd23f'); text(x, '★', l + r, b + 1, r, '#b57b00');
    text(x, label, l + r * 2 + 8 + (w - r * 2 - 8) / 2, b + 1, size, '#fff', '#10202f');
  }
  function chestIcon(a, b, open) {
    const s = open ? 0 : Math.sin(clock * 10) * (clock % 1.5 < .4 ? .08 : 0);
    x.save(); x.translate(a, b); x.rotate(s);
    rr(x, -34, -8, 68, 34, 5); fill(x, '#a9672c'); rr(x, -34, -28, 68, 24, 12); fill(x, '#c47c38');
    x.fillStyle = '#ffd23f'; x.fillRect(-34, -8, 68, 5); x.fillRect(-20, -28, 6, 54); x.fillRect(14, -28, 6, 54);
    rr(x, -7, -12, 14, 15, 3); fill(x, '#ffe680');
    x.restore();
  }
  const current = () => Math.min(save.max, unlocked());
  const stars = () => game.time < 70 + Math.min(level, 80) ? 3 : game.time < 140 + Math.min(level, 80) * 2 ? 2 : 1;

  function menuBg() {
    x.fillStyle = 'rgba(29,53,80,.93)'; x.fillRect(-OX / S, -OY / S, VW / S, VH / S);
  }
  const demo = new Game({ theme: 'prato', ai: 999, mines: [], walls: [], towers: [
    { x: 130, y: 610, o: 2, n: 12, type: 't' }, { x: 390, y: 610, o: 3, n: 12, type: 'f' }, { x: 260, y: 570, o: 1, n: 40, type: 't' }] }, 3);
  let demoOn = false;
  /* ---------- aggiornamenti ---------- */
  const APP = window.APP_VERSION || { code: 0, name: '' };
  let newer = '', note = '', checking = false;
  window.onVersion = (code, name) => {
    newer = code > APP.code ? name : '';
    if (checking) note = !code ? 'Nessuna connessione' : newer ? '' : 'Hai gia\' l\'ultima versione';
    checking = false;
  };
  window.onUpdateStatus = text => { note = text; };
  function checkUpdate() {
    if (window.Android) window.Android.check();
    else fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => window.onVersion(v.code, v.name)).catch(() => window.onVersion(0, ''));
  }
  function doUpdate() {
    if (window.Android) window.Android.install();
    else location.reload();
  }
  function updateButton() {
    if (newer) button(note || 'Aggiorna alla versione ' + newer, 130, 8, 208, 38, '#d6457a', () => { note = ''; doUpdate(); }, note ? 12 : 14);
    else button(note || 'Versione ' + APP.name + ' \u00b7 controlla', 130, 8, 208, 38, '#44546a', () => { note = 'Controllo...'; checking = true; checkUpdate(); }, 12);
  }
  checkUpdate();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { note = ''; checkUpdate(); } });

  function home() {
    updateButton();
    if (!demoOn) { demoOn = true; demo.link(2, 0); demo.link(2, 1); scene.load(demo, 'prato'); }
    text(x, 'CASTLE', 200, 90, 62, '#3fd0c9', '#10202f');
    text(x, 'CRACK', 200, 154, 62, '#ff9b3d', '#10202f');
    button('GIOCA', 90, 540, 220, 66, '#1ea39d', () => start(current()), 28);
    button('Livelli', 90, 624, 104, 46, '#44546a', () => { screen = 'levels'; page = Math.floor((current() - 1) / 20); }, 17);
    button('Bottega', 206, 624, 104, 46, '#c9861a', () => screen = 'shop', 17);
    coins(200, 204, String(save.coins), 22);
    text(x, 'Settimana ' + (weekOf() + 1) + ' · ' + unlocked() + ' livelli', 200, 234, 14, '#fff', '#10202f');
    const wk = weekly(), ready = MISSIONS.some(m => wk[m.id] >= m.goal && !wk.paid[m.id]) || (!wk.chest && MISSIONS.every(m => wk.paid[m.id]));
    button(ready ? 'Missioni ●' : 'Missioni', 12, 8, 110, 38, ready ? '#d6457a' : '#44546a', () => { gained = ''; screen = 'missions'; }, 16);
    if (save.gift !== today()) {
      button('🎁 Regalo del giorno', 90, 478, 220, 46, '#d6457a', () => { save.gift = today(); save.coins += 60; store(); sound('win'); }, 17);
    }
    button(save.mute ? '🔇' : '🔊', 350, 8, 42, 38, '#44546a', () => { save.mute = !save.mute; store(); }, 18);
  }
  let tab = 0;
  function face(a, b, id, pal) {   // ritratto dell'omino con il suo copricapo
    const hatCol = { soldato: pal[0], cavaliere: '#c9d0da', pirata: '#22252b', cuoco: '#fff', natale: '#d9303e', mago: pal[1], cowboy: '#a9713f', vichingo: '#8d949e', ninja: '#2b2f38', zucca: '#f08a1d', robot: '#aeb8c4', astronauta: '#eef2f7', re: '#ffd23f' }[id];
    rr(x, a - 10, b + 10, 20, 14, 7); fill(x, pal[1]);
    if (id === 'astronauta') circ(x, a, b, 18, hatCol);
    circ(x, a, b + 2, 12, id === 'zucca' ? hatCol : id === 'robot' ? hatCol : id === 'astronauta' ? '#ffb02e' : '#ffd3a8');
    circ(x, a - 4, b + 3, 1.8, '#222'); circ(x, a + 4, b + 3, 1.8, '#222');
    if (id === 'astronauta' || id === 'zucca') return;
    if (id === 'mago' || id === 'natale') { x.beginPath(); x.moveTo(a - 13, b - 5); x.lineTo(a + 3, b - 30); x.lineTo(a + 13, b - 5); x.closePath(); fill(x, hatCol); if (id === 'natale') { circ(x, a + 3, b - 29, 4, '#fff'); rr(x, a - 14, b - 9, 28, 6, 3); fill(x, '#fff'); } return; }
    if (id === 're') { x.beginPath(); x.moveTo(a - 12, b - 5); x.lineTo(a - 12, b - 22); x.lineTo(a - 5, b - 13); x.lineTo(a, b - 23); x.lineTo(a + 5, b - 13); x.lineTo(a + 12, b - 22); x.lineTo(a + 12, b - 5); x.closePath(); fill(x, hatCol); return; }
    if (id === 'cuoco') { rr(x, a - 8, b - 20, 16, 16, 4); fill(x, '#fff'); circ(x, a, b - 20, 10, '#fff'); return; }
    x.beginPath(); x.arc(a, b - 2, 13, Math.PI, 0); x.closePath(); fill(x, hatCol);
    if (id === 'cowboy' || id === 'pirata') { rr(x, a - 19, b - 5, 38, 5, 2.5); fill(x, hatCol); }
    if (id === 'vichingo') for (const s of [-1, 1]) { x.beginPath(); x.moveTo(a + s * 10, b - 8); x.lineTo(a + s * 20, b - 20); x.lineTo(a + s * 14, b - 3); x.closePath(); fill(x, '#fff3d6'); }
    if (id === 'cavaliere') { rr(x, a - 2, b - 24, 4, 10, 2); fill(x, '#e23b4a'); }
    if (id === 'ninja') { rr(x, a - 12, b + 6, 24, 8, 4); fill(x, hatCol); }
    if (id === 'robot') { rr(x, a - 1, b - 24, 2, 10, 1); fill(x, '#555'); circ(x, a, b - 24, 3, '#ff4d4d'); }
  }
  function shop() {
    menuBg();
    text(x, 'BOTTEGA', 200, 40, 34, '#fff', '#10202f');
    coins(200, 82, String(save.coins), 22);
    ['Potenzia', 'Esercito', 'Omini', 'Colori'].forEach((n, i) => button(n, 16 + i * 93, 104, 86, 38, tab === [0, 3, 1, 2][i] ? '#e2741a' : '#44546a', () => tab = [0, 3, 1, 2][i], 14));
    if (tab === 3) army();
    button('Indietro', 130, 640, 140, 44, '#44546a', () => screen = 'home', 16);
    const price = (label, a, b, cost, fn) => button(label, a, b, 96, 40, save.coins >= cost ? '#1ea39d' : '#56657a', () => {
      if (save.coins < cost) return sound('no');
      save.coins -= cost; fn(); store(); sound('capture');
    }, 16);
    if (tab === 0) ['Torri', 'Soldati', 'Carri'].forEach((n, i) => button(n, 20 + i * 122, 154, 112, 32, sub === i ? '#1ea39d' : '#3c4d63', () => sub = i, 14));
    if (tab === 0) (sub ? UNIT_UPS[sub - 1] : UPGRADES).forEach((u, i) => {
      const up = [save.up, save.upMan, save.upTank][sub], b = 202 + i * 92, l = up[u.id];
      rr(x, 20, b, 360, 80, 14); fill(x, 'rgba(255,255,255,.09)');
      x.textAlign = 'left'; x.fillStyle = '#fff'; x.textBaseline = 'middle';
      x.font = '900 18px system-ui,sans-serif'; x.fillText(u.name, 34, b + 20);
      x.font = '600 13px system-ui,sans-serif'; x.fillStyle = '#c4d3e6';
      x.fillText(l ? u.desc(l) : 'Prossimo: ' + u.desc(1), 34, b + 43);
      for (let k = 0; k < 5; k++) { rr(x, 34 + k * 30, b + 59, 25, 9, 4); fill(x, k < l ? '#ffd23f' : '#3c4d63'); }
      if (l < 5) price(String(COSTS[l]), 270, b + 18, COSTS[l], () => up[u.id]++);
      else text(x, 'MAX', 318, b + 40, 18, '#ffd23f');
    });
    if (tab === 1) {
      text(x, 'Vetrina di questa settimana', 200, 166, 15, '#ffd23f');
      const shop3 = showcase();
      const extra = MEN.filter(k => save.skins.includes(k[0]) && !shop3.includes(k));
      const card = (k, a, b, w, h) => {
        const own = save.skins.includes(k[0]), on = save.skin === k[0];
        button('', a, b, w, h, on ? '#f4f7fb' : '#3c4d63', () => {
          if (!own) { if (save.coins < k[2]) return sound('no'); save.coins -= k[2]; save.skins.push(k[0]); }
          save.skin = k[0]; applySkin(); store();
        });
        face(a + w / 2, b + h / 2 - 6, k[0], SKINS[save.color].pal);
        text(x, own ? k[1] : k[2] + ' ★', a + w / 2, b + h - 11, 12, on ? '#223' : '#fff');
      };
      shop3.forEach((k, i) => card(k, 24 + i * 122, 184, 108, 96));
      text(x, 'La tua collezione (' + save.skins.length + '/' + MEN.length + ')', 200, 310, 15, '#fff');
      extra.forEach((k, i) => card(k, 24 + (i % 4) * 90, 328 + Math.floor(i / 4) * 76, 82, 68));
    }
    if (tab === 2) SKINS.forEach((k, i) => {
      const a = 24 + (i % 3) * 122, b = 170 + Math.floor(i / 3) * 96, own = save.colors.includes(i);
      button('', a, b, 108, 80, save.color === i ? '#f4f7fb' : '#3c4d63', () => {
        if (!own) { if (save.coins < k.price) return sound('no'); save.coins -= k.price; save.colors.push(i); }
        save.color = i; applySkin(); store();
      });
      circ(x, a + 54, b + 27, 17, k.pal[1]); circ(x, a + 49, b + 22, 6, k.pal[0]);
      text(x, own ? k.name : k.price + ' ★', a + 54, b + 61, 14, save.color === i ? '#223' : '#fff');
    });
  }
  function tankIcon(a, b, id, pal) {
    const big = id === 'pesante' || id === 'mammut', w = big ? 25 : 21;
    rr(x, a - w, b + 2, w * 2, 12, 6); fill(x, '#2b2f38');
    rr(x, a - w + 4, b - 8, w * 2 - 8, 13, 4); fill(x, id === 'corazzato' ? '#8d949e' : pal[1]);
    rr(x, a - (big ? 13 : 10), b - 18, big ? 26 : 20, 13, 6); fill(x, pal[0]);
    x.fillStyle = pal[2];
    if (id === 'doppio' || id === 'mammut') { x.fillRect(a + 6, b - 18, 24, 4); x.fillRect(a + 6, b - 11, 24, 4); }
    else x.fillRect(a + 6, b - 15, id === 'lampo' ? 28 : 21, big ? 7 : id === 'lampo' ? 3 : 5);
    if (id === 'lampo') { x.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) x.fillRect(a - w - 12 + i * 2, b - 8 + i * 7, 9, 3); }
    if (id === 'mammut') { circ(x, a, b - 20, 6, '#ffd23f'); for (const s of [-12, 0, 12]) circ(x, a + s, b - 2, 2.5, '#ffd23f'); }
  }
  function soldierIcon(a, b, id, pal) {
    face(a, b, save.skin, pal);
    if (id === 'lanciere') { x.fillStyle = '#8a5a32'; x.fillRect(a + 17, b - 16, 3, 40); x.beginPath(); x.moveTo(a + 14, b - 14); x.lineTo(a + 18.5, b - 26); x.lineTo(a + 23, b - 14); fill(x, '#e6ebf2'); }
    if (id === 'guerriero' || id === 'paladino' || id === 'campione') { rr(x, a - 25, b + 4, 15, 20, 7); fill(x, id === 'guerriero' ? pal[2] : id === 'paladino' ? '#f4f7fb' : '#ffd23f'); circ(x, a - 17.5, b + 13, 3, '#ffd23f'); }
    if (id === 'granatiere') for (const s of [13, 22]) circ(x, a + s, b + 18, 5, '#2f7d3a');
    if (id === 'campione') { circ(x, a + 18, b - 12, 4, '#ffd23f'); }
    if (id === 'titano') { x.fillStyle = '#8a5a32'; x.fillRect(a + 17, b - 4, 4, 28); rr(x, a + 11, b - 15, 16, 13, 3); fill(x, '#8d949e'); }
  }
  function army() {
    const pal = SKINS[save.color].pal;
    const card = (list, key, k, a, b, w, icon) => {
      const open = beaten() >= k.req, on = save[key] === k.id;
      button('', a, b, w, 88, on ? '#f4f7fb' : '#3c4d63', () => {
        if (!open) return sound('no');
        save[key] = k.id; applySkin(); store();
      });
      x.save(); if (!open) x.globalAlpha = .35;
      icon(a + w / 2, b + 36, k.id, pal); x.restore();
      text(x, open ? k.name : '🔒 Vinci il ' + k.req, a + w / 2, b + 74, open ? 13 : 11, on ? '#223' : '#fff');
    };
    text(x, 'Soldati', 200, 164, 16, '#ffd23f');
    SOLDIERS.forEach((k, i) => card(SOLDIERS, 'soldier', k, 20 + (i % 4) * 92 + (i > 3 ? 46 : 0), 178 + Math.floor(i / 4) * 96, 84, soldierIcon));
    text(x, 'Carri armati (escono dalle fabbriche)', 200, 380, 16, '#ffd23f');
    TANKS.forEach((k, i) => card(TANKS, 'tank', k, 24 + (i % 3) * 122, 394 + Math.floor(i / 3) * 96, 108, tankIcon));
    const s = SOLDIERS.find(k => k.id === save.soldier), t = TANKS.find(k => k.id === save.tank);
    const n = v => String(Math.round(v * 100) / 100).replace('.', ',');
    text(x, s.name + ': vita ' + n(s.hp) + ' · attacco ' + n(s.atk) + ' · velocità ' + n(s.spd), 200, 594, 12, '#c4d3e6');
    text(x, t.name + ': vita ' + n(t.hp) + ' · attacco ' + n(t.atk) + ' · velocità ' + n(t.spd), 200, 612, 12, '#c4d3e6');
  }
  function applySkin() { const p = SKINS[save.color].pal; COL[1] = p; scene.setPlayerColor(p, save.skin, SOLDIERS.find(k => k.id === save.soldier), TANKS.find(k => k.id === save.tank)); demoOn = false; }
  function levels() {
    menuBg();
    const top = unlocked(), pages = Math.ceil(top / 20);
    page = Math.min(page, pages - 1);
    text(x, 'LIVELLI', 200, 60, 36, '#fff', '#10202f');
    for (let i = 0; i < 20; i++) {
      const l = page * 20 + i + 1, a = 32 + (i % 4) * 88, b = 110 + Math.floor(i / 4) * 92, open = l <= current();
      if (l > top) continue;
      button('', a, b, 72, 74, open ? (l === current() ? '#e2741a' : '#1ea39d') : '#3c4d63', () => open ? start(l) : sound('no'));
      text(x, open ? String(l) : '🔒', a + 36, b + 30, open ? 26 : 20, '#fff');
      for (let s = 0; s < 3; s++) if (open) text(x, '★', a + 18 + s * 18, b + 58, 15, s < (save.stars[l] || 0) ? '#ffe14d' : 'rgba(0,0,0,.3)');
    }
    if (page > 0) button('‹', 32, 590, 70, 52, '#44546a', () => page--, 30);
    text(x, (page + 1) + ' / ' + pages, 200, 616, 18, '#fff');
    if (page < pages - 1) button('›', 298, 590, 70, 52, '#44546a', () => page++, 30);
    if (page < pages - 1) button('»', 298, 30, 70, 46, '#44546a', () => page = Math.floor((current() - 1) / 20), 24);
    if (top < LEVELS) text(x, '+' + PER_WEEK + ' livelli ogni lunedì', 200, 576, 14, '#c4d3e6');
    button('Indietro', 130, 645, 140, 44, '#44546a', () => screen = 'home', 16);
  }
  function missions() {
    menuBg();
    const wk = weekly();
    text(x, 'MISSIONI', 200, 50, 34, '#fff', '#10202f');
    const days = 7 - (new Date().getDay() + 6) % 7;
    text(x, 'Nuove tra ' + days + (days === 1 ? ' giorno' : ' giorni'), 200, 88, 14, '#c4d3e6');
    coins(200, 122, String(save.coins), 20);
    MISSIONS.forEach((m, i) => {
      const b = 150 + i * 100, v = Math.min(m.goal, wk[m.id]);
      rr(x, 20, b, 360, 86, 14); fill(x, 'rgba(255,255,255,.09)');
      text(x, m.text, 150, b + 26, 17, '#fff');
      rr(x, 34, b + 52, 220, 14, 7); fill(x, '#324256');
      if (v) { rr(x, 34, b + 52, Math.max(14, 220 * v / m.goal), 14, 7); fill(x, '#ffd23f'); }
      text(x, v + ' / ' + m.goal, 144, b + 76, 12, '#c4d3e6');
      if (wk.paid[m.id]) text(x, '✓', 320, b + 43, 34, '#6fe08a');
      else button('+' + m.pay, 272, b + 22, 96, 42, v >= m.goal ? '#1ea39d' : '#56657a', () => {
        if (v < m.goal) return sound('no');
        wk.paid[m.id] = true; save.coins += m.pay; store(); sound('capture');
      }, 17);
    });
    const all = MISSIONS.every(m => wk.paid[m.id]);
    text(x, 'Baule della settimana: skin nuova + 200', 200, 472, 15, '#fff');
    chestIcon(200, 525, wk.chest);
    if (gained) text(x, gained, 200, 575, 16, '#ffd23f');
    if (all && !wk.chest) button('Apri', 130, 588, 140, 44, '#c9861a', () => {
      const locked = MEN.filter(k => !save.skins.includes(k[0]));
      const k = locked.length ? locked[weekOf() % locked.length] : null;
      if (k) save.skins.push(k[0]);
      save.coins += k ? 200 : 500; wk.chest = true; gained = k ? 'Hai trovato: ' + k[1] + '!' : '+500 monete!'; store(); sound('win');
    }, 18);
    button('Indietro', 130, 645, 140, 44, '#44546a', () => screen = 'home', 16);
  }

  /* ---------- ciclo ---------- */
  function update(dt) {
    clock += dt;
    if (screen !== 'play') {
      // partita dimostrativa nel menu
      for (const t of demo.towers) t.n = t.id === 2 ? 40 : 12;
      demo.step(dt); demo.over = 0; demo.events.length = 0;
      return;
    }
    demoOn = false;
    if (paused) return;
    hintT -= dt;
    for (const f of fx) f.t += dt;
    if (game.over) endT += dt;
    else {
      for (let i = 0; i < speed && !game.over; i++) game.step(dt);
      for (const e of game.events) {
        if (e.k === 'capture') { if (e.o === 1) weekly().captures++; scene.ring(e.x, e.y, COL[e.o][0]); scene.burst(e.x, e.y, COL[e.o][0], 16, 40); sound(e.old === 1 ? 'lost' : 'capture'); if (e.o === 1 && navigator.vibrate) navigator.vibrate(30); }
        else if (e.k === 'boom') { scene.burst(e.x, e.y, '#ffb02e', 18); scene.burst(e.x, e.y, '#444444', 8); sound('boom'); }
        else if (e.k === 'clash') { scene.burst(e.x, e.y, COL[e.o][0], 3); scene.burst(e.x, e.y, COL[e.o2][0], 3); sound('clash'); }
        else if (e.k === 'shot') { scene.shot(e.x, e.y, e.x2, e.y2); sound('shot'); }
      }
      game.events.length = 0;
      game.towers.forEach((t, i) => {   // scintille quando una torre sale di piano
        const n = tier(t);
        if (n > tiers[i] && t.o) { scene.ring(t.x, t.y, '#ffe14d'); scene.burst(t.x, t.y, '#ffe14d', 10, 50); }
        tiers[i] = n;
      });
      if (game.over) {
        drag = null; if (game.over !== 1) sound('over');
        if (game.over === 1) {
          // monete: piene la prima volta, poco per le repliche (di piu' se migliori le stelle)
          const before = save.stars[level] || 0, was = beaten();
          prize = before ? 5 + Math.max(0, stars() - before) * 10 : 20 + stars() * 10 + Math.floor(level / 4);
          const region = Math.ceil(level / 5);
          chest = level % 5 === 0 && !save.chests[region] ? 100 + region * 20 : 0;
          save.coins += prize;
          sound('win');
          save.stars[level] = Math.max(stars(), save.stars[level] || 0); save.max = Math.max(save.max, level + 1);
          news = [];
          for (const [list, key] of [[SOLDIERS, 'soldier'], [TANKS, 'tank']])
            for (const k of list) if (k.req > was && k.req <= beaten()) { news.push(k.name); save[key] = k.id; }
          if (news.length) applySkin();
          const wk = weekly(); wk.wins++; if (stars() === 3) wk.perfect++;
          store();
          for (let i = 0; i < 90; i++) fx.push({ x: Math.random() * 400, y: -40 - Math.random() * 300, v: 140 + Math.random() * 180, c: ['#ffe14d', '#3fd6cf', '#ff6b6b', '#b97ff5'][i % 4], t: 0 });
        }
      }
    }
  }
  function draw(dt) {
    buttons = [];
    scene.render(dt, clock, tier);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    x.setTransform(D * S, 0, 0, D * S, D * OX, D * OY);
    if (screen === 'home') home(); else if (screen === 'shop') shop(); else if (screen === 'missions') missions(); else if (screen === 'levels') levels(); else { drawGame(); hud(); }
  }
  let last = 0;
  function frame(ts) {
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    update(dt); draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- tocco ---------- */
  const point = e => ({ x: (e.clientX - OX) / S, y: (e.clientY - OY) / S });
  const ground = e => { const g = scene.unproject(e.clientX, e.clientY), h = point(e); return { x: g.x, y: g.y, hx: h.x, hy: h.y }; };
  const towerAt = p => {
    let best = null, bd = 40;
    for (const t of game.towers) {   // vicino alla base, al corpo o al numero
      const h = scene.height(t.id);
      for (const k of [0, .5, 1]) { const q = onHud(t.x, t.y, h * k), d = Math.hypot(q.x - p.hx, q.y - p.hy); if (d < bd) { bd = d; best = t.id; } }
    }
    return best;
  };
  cv.addEventListener('pointerdown', e => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (err) { } }
    if (ac && ac.state === 'suspended') ac.resume();
    const p = point(e);
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.a && p.x <= b.a + b.w && p.y >= b.b && p.y <= b.b + b.h) { sound('tap'); b.fn(); return; }
    }
    if (screen !== 'play' || paused || game.over) return;
    const g = ground(e), i = towerAt(g);
    const from = i !== null && game.towers[i].o === 1 && game.towers[i].type !== 'a' ? i : null;
    drag = { from, over: null, hx: p.x, hy: p.y, trail: [g] };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = ground(e), prev = drag.trail[drag.trail.length - 1];
    drag.hx = p.hx; drag.hy = p.hy;
    if (drag.from !== null) { const t = towerAt(p); drag.over = t === drag.from ? null : t; return; }
    for (const l of game.links.slice()) {
      const A = game.towers[l.a], B = game.towers[l.b];
      if (A.o === 1 && cross(prev, p, A, B)) { game.cut(l.a, l.b); sound('cut'); scene.burst(p.x, p.y, '#ffffff', 8); }
    }
    drag.trail.push(p); if (drag.trail.length > 8) drag.trail.shift();
  });
  const up = () => {
    if (drag && drag.from !== null && drag.over !== null && game.towers[drag.from].o === 1) {
      const r = game.link(drag.from, drag.over);
      if (r !== 'ok') {
        sound('no');
        hint = r === 'muro' ? 'Un ostacolo blocca la strada' : r === 'edificio' ? 'C\'è un edificio in mezzo' : r === 'pieno' ? 'Troppe strade: taglia una o fai crescere la torre' : r === 'esiste' ? 'Strada già aperta' : '';
        hintT = hint ? 2.5 : 0;
      }
    }
    drag = null;
  };
  cv.addEventListener('pointerup', up);
  // Safari riattiva l'audio solo al rilascio del dito
  document.addEventListener('touchend', () => { if (ac && ac.state !== 'running') ac.resume(); });
  cv.addEventListener('pointercancel', () => drag = null);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'play') paused = true; if (ac) ac.suspend(); } });

  window.__test = { start, get save() { return save; }, show: s => { screen = s; }, onHud: (i) => { const t = game.towers[i]; const q = onHud(t.x, t.y, scene.height(i) * .5); return [OX + q.x * S, OY + q.y * S]; },
    get game() { return game; }, step: s => { for (let i = 0; i < s * 30; i++) { update(1 / 30); if (i % 27 === 0 && screen === 'play') game.think(1); if (i > s * 30 - 30) draw(1 / 30); } draw(0); } };
  applySkin();
  resize();
  requestAnimationFrame(frame);
})();
