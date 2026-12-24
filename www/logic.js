/* Castle Crack - regole del gioco (senza grafica). Licenza MIT. */
(function (G) {
  'use strict';
  const W = 400, H = 700, MAXN = 65;
  const THEMES = ['prato', 'neve', 'lava', 'deserto', 'autunno', 'notte', 'palude', 'ciliegi'];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function cross(p, q, r, s) {
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x);
    if (!d) return false;
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d;
    const u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d;
    return t > 0 && t < 1 && u > 0 && u < 1;
  }
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  }

  /* ---------- livelli ---------- */
  const tw = (x, y, o, n, type) => ({ x, y, o, n, type: type || 't' });
  const TUTORIAL = [
    { tip: 'Trascina il dito dalla tua torre in basso a quella grigia',
      towers: [tw(200, 560, 1, 15), tw(200, 340, 0, 5), tw(200, 140, 2, 6)], ai: 9 },
    { tip: 'A 10 omini la torre può aprire 2 strade',
      towers: [tw(200, 580, 1, 20), tw(90, 390, 0, 6), tw(310, 390, 0, 6), tw(200, 150, 2, 12)], ai: 6 },
    { tip: 'Passa il dito attraverso una strada per tagliarla',
      towers: [tw(100, 560, 1, 14), tw(300, 560, 1, 14), tw(200, 390, 0, 10), tw(100, 180, 2, 12), tw(300, 180, 0, 8)], ai: 5 },
  ];

  function generate(level, salt) {
    const r = rng(level * 7919 + (salt || 0) * 104729 + 17);
    const enemies = level < 7 ? 1 : (level % 3 === 0 || level % 5 === 4 ? 2 : 1);
    const towers = [], mines = [], walls = [];
    const free = (p, m) => towers.every(t => dist(t, p) >= m);
    const jit = v => v + Math.round((r() - 0.5) * 30);
    // base del giocatore in basso, nemici in alto
    towers.push(tw(jit(200), 600, 1, 18 + Math.floor(r() * 6)));
    const eN = Math.min(20, 8 + Math.floor(level / 4));
    if (enemies === 1) towers.push(tw(jit(200), 110, 2, eN));
    else { towers.push(tw(jit(75), 130, 2, eN)); towers.push(tw(jit(325), 130, 3, eN)); }
    // torri neutrali speculari
    const want = Math.min(11, 5 + Math.floor(level / 6) + Math.floor(r() * 3));
    for (let k = 0; k < 400 && towers.length < want + enemies + 1; k++) {
      const mid = r() < 0.2;
      const x = mid ? 200 : 55 + Math.floor(r() * 90);
      const y = 130 + Math.floor(r() * 450);
      const n = 3 + Math.floor(r() * Math.min(14, 6 + level / 5));
      const list = mid ? [{ x, y }] : [{ x, y }, { x: W - x, y }];
      if (!list.every(p => free(p, 92))) continue;
      for (const p of list) towers.push(tw(p.x, p.y, 0, n));
    }
    const neutrals = towers.filter(t => t.o === 0);
    const pairOf = t => neutrals.find(u => u !== t && u.y === t.y && u.x === W - t.x);
    const special = (type, n) => {
      const c = neutrals.filter(t => t.type === 't');
      if (!c.length) return;
      const t = c[Math.floor(r() * c.length)], u = pairOf(t);
      t.type = type; t.n = n; if (u) { u.type = type; u.n = n; }
    };
    if (level >= 8 && (level % 2 === 0 || r() < 0.3)) special('f', 10);
    if (level >= 12 && level % 4 === 0) special('a', 12);
    if (level >= 18 && level % 7 === 0) special('a', 15);
    // alcune torri già occupate dai nemici nei livelli avanzati
    if (level >= 16) {
      const top = neutrals.filter(t => t.y < 300 && t.type !== 'a').sort((a, b) => a.y - b.y);
      const extra = Math.min(top.length, level >= 34 ? 2 : 1);
      for (let i = 0; i < extra; i++) top[i].o = enemies === 2 && top[i].x > 200 ? 3 : 2;
    }
    if (level >= 10 && level % 3 !== 2) {
      const groups = 1 + Math.floor(r() * 2);
      for (let g = 0, k = 0; g < groups && k < 60; k++) {
        const y = 200 + Math.floor(r() * 320), x = 70 + Math.floor(r() * 100);
        const c = [];
        for (let i = -1; i <= 1; i++) c.push({ x: x + i * 17, y }, { x: W - x - i * 17, y });
        if (!c.every(p => free(p, 46))) continue;
        for (const p of c) if (!mines.some(m => dist(m, p) < 14)) mines.push({ x: p.x, y: p.y });
        g++;
      }
    }
    if (level >= 6 && level % 4 !== 1) {
      for (let k = 0; k < 60 && walls.length < 2; k++) {
        const y = 210 + Math.floor(r() * 300), x = 30 + Math.floor(r() * 110), len = 45 + Math.floor(r() * 40);
        const a = { x, y, x2: x + len, y2: y }, b = { x: W - x - len, y, x2: W - x, y2: y };
        const ok = [a, b].every(w => towers.every(t => segDist(t, w, { x: w.x2, y: w.y2 }) > 48));
        if (ok) walls.push(a, b);
      }
    }
    return { towers, mines, walls, ai: Math.max(1.6, 5 - level * 0.07) };
  }

  /* seed scelti dal bot di prova: tutti i livelli qui sono vincibili */
  const SALTS = /*SALTS*/{"32":1,"37":1,"41":2,"42":1,"45":3,"50":1,"52":1,"53":107,"57":13,"58":1,"59":2,"61":1,"63":1,"65":19,"66":2,"68":2,"69":6,"71":4,"72":1,"73":25,"75":2,"76":1,"77":3,"82":1,"85":2,"92":1,"93":5,"95":1,"96":3,"97":11,"98":1,"101":14,"102":1,"104":1,"105":2,"109":1,"113":9,"117":2,"121":11,"125":11,"128":1,"129":1,"131":1,"132":5,"133":1,"135":1,"137":14,"139":1,"141":1,"144":1,"148":2,"149":2,"150":1,"151":2,"153":3,"157":7,"166":1,"167":1,"168":2,"169":1,"173":3,"174":2,"181":11,"184":1,"185":2,"186":1,"188":7,"193":3,"194":1,"197":8,"200":1,"201":2,"209":1,"213":1,"215":4,"216":1,"217":3,"220":2,"222":1,"223":2,"226":1,"228":1,"231":2,"233":9,"235":1,"239":1,"240":4,"241":30,"244":1,"247":2,"248":1,"252":1,"253":18,"255":1,"257":3,"260":1,"261":5,"262":1,"264":3,"269":2,"274":1,"275":2,"277":4,"279":1,"280":1,"281":3,"287":1,"293":1,"294":1,"296":1,"300":1,"304":1,"305":1,"306":2,"308":1,"313":8,"317":3,"318":1,"319":5,"321":6,"323":3,"326":2,"331":2,"333":2,"337":8,"339":3,"341":6,"342":1,"344":1,"345":2,"347":1,"356":2,"357":1,"361":6,"362":2,"364":2,"365":11,"371":1,"373":1,"377":4,"381":1,"382":2,"387":1,"393":4,"396":1,"397":1,"398":1,"401":3,"402":2,"405":2,"406":4,"408":3,"416":4,"421":11,"423":1,"424":2,"425":1,"426":1,"428":1,"429":1,"431":2,"433":5,"434":1,"445":3,"453":3,"456":1,"457":6,"458":1,"463":1,"466":1,"467":2,"469":2,"473":4,"475":1,"476":2,"480":1,"481":2,"484":1,"485":5,"487":1,"490":1,"494":1,"495":2,"496":2,"497":1,"499":1,"500":4,"502":1,"503":1,"505":1,"506":3,"508":2,"509":2,"511":2,"512":1,"513":2,"517":15,"518":1,"521":6,"524":2,"529":4,"532":4,"533":2,"534":2,"536":2,"545":5,"552":1,"553":2,"557":15,"565":11,"569":1,"580":1,"581":2,"583":3,"584":1,"585":5,"588":2,"589":1,"590":1,"592":3,"598":1,"601":4,"603":2,"604":1,"605":4,"608":1,"610":1,"611":2,"615":2,"616":1,"619":4,"621":5,"622":1,"624":1,"625":3,"628":2,"629":2,"630":2,"634":1,"636":2,"94":2,"106":1,"118":1,"162":2,"202":4,"208":2,"224":1,"266":1,"286":1,"288":3,"302":1,"310":1,"370":1,"392":4,"394":2,"418":1,"432":1,"486":1,"498":2,"510":2,"516":2,"528":1,"566":1,"47":1,"49":1,"89":1,"115":1,"119":1,"143":1,"175":3,"179":4,"203":1,"205":5,"245":1,"265":3,"289":2,"307":2,"309":1,"311":2,"315":1,"351":1,"355":1,"489":1,"491":1,"541":1,"577":1,"613":8,"637":1};
  /* contenuti settimanali: tutto si sblocca in base alla data, senza internet.
     Settimana 0 = quella di lunedi' 21 dicembre 2026. */
  const FIRST = 120, PER_WEEK = 10, LEVELS = 640;
  function weekOf(date) {
    const d = date || new Date();
    const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
    return Math.max(0, Math.floor((day - Date.UTC(2026, 11, 21) / 864e5) / 7));
  }
  const unlocked = date => Math.min(LEVELS, FIRST + PER_WEEK * weekOf(date));
  function levelDef(level, salt) {
    const d = level <= TUTORIAL.length ? JSON.parse(JSON.stringify(TUTORIAL[level - 1]))
      : generate(level, salt === undefined ? (SALTS[level] || 0) : salt);
    d.mines = d.mines || []; d.walls = d.walls || [];
    d.level = level;
    d.theme = THEMES[Math.floor((level - 1) / 5) % THEMES.length];
    return d;
  }

  /* ---------- partita ---------- */
  const tier = t => t.n >= 30 ? 3 : t.n >= 10 ? 2 : 1;
  const maxLinks = t => t.type === 'a' ? 0 : tier(t);
  const EMIT = [0, 0.62, 0.48, 0.36], GROW = [0, 0.55, 0.65, 0.75];

  class Game {
    constructor(def, seed, bonus) {
      // potenziamenti della bottega: valgono solo per il giocatore (1)
      this.bonus = Object.assign({ troops: 0, grow: 0, speed: 0 }, bonus);
      // i nemici si adeguano: prendono il 65% dei tuoi potenziamenti, piu' una spinta col livello
      const b = this.bonus, ramp = Math.min(0.2, Math.max(0, (def.level || 1) - 10) * 0.004);
      this.foe = { troops: Math.round(b.troops * 0.65), grow: b.grow * 0.65 + ramp, speed: b.speed * 0.65 };
      // e ragionano piu' in fretta
      this.think_every = def.ai * (1 - 0.2 * Math.min(1, b.troops / 10 / 3 + b.grow / 0.3 / 3 + b.speed / 0.3 / 3));
      this.def = def;
      this.rand = rng(seed || 1);
      this.towers = def.towers.map((t, i) => Object.assign({ id: i, grow: 0, cool: this.rand(), flash: 0 }, t));
      for (const t of this.towers) if (t.o) t.n = Math.min(MAXN, t.n + (t.o === 1 ? this.bonus.troops : this.foe.troops));
      this.mines = def.mines.map(m => ({ x: m.x, y: m.y, dead: false }));
      this.walls = def.walls;
      this.links = [];      // {a, b, t}
      this.units = [];      // {a, b, d, o, hp, tank}
      this.events = [];
      this.time = 0;
      this.over = 0;        // 1 vinto, -1 perso
      this.aiT = { 2: this.think_every + 1.5, 3: this.think_every + 2.6 };
    }
    blocked(a, b) {
      const A = this.towers[a], B = this.towers[b];
      return this.walls.some(w => cross(A, B, w, { x: w.x2, y: w.y2 }));
    }
    linksFrom(i) { return this.links.filter(l => l.a === i); }
    hasLink(a, b) { return this.links.some(l => l.a === a && l.b === b); }
    canLink(a, b) {
      const A = this.towers[a], B = this.towers[b];
      if (a === b || !A || !B || A.o === 0 || A.type === 'a') return 'no';
      if (this.hasLink(a, b)) return 'esiste';
      if (this.blocked(a, b)) return 'muro';
      if (this.linksFrom(a).length >= maxLinks(A)) return 'pieno';
      return 'ok';
    }
    link(a, b) {
      const res = this.canLink(a, b);
      if (res !== 'ok') return res;
      // tra due torri alleate la strada va in un solo verso
      if (this.towers[a].o === this.towers[b].o) this.cut(b, a);
      this.links.push({ a, b, t: 0.25 });
      this.events.push({ k: 'link', o: this.towers[a].o });
      return 'ok';
    }
    cut(a, b) {
      this.links = this.links.filter(l => !(l.a === a && l.b === b));
    }
    hit(u) {
      const t = this.towers[u.b];
      if (u.o === t.o) { t.n = Math.min(MAXN, t.n + u.hp); return; }
      t.flash = 0.2;
      t.n -= u.hp;
      if (t.n < 0) {
        const old = t.o;
        t.o = u.o; t.n = Math.min(MAXN, Math.max(1, -t.n));
        this.links = this.links.filter(l => l.a !== t.id);
        this.events.push({ k: 'capture', o: t.o, old, x: t.x, y: t.y });
      }
    }
    pos(u) {
      const A = this.towers[u.a], B = this.towers[u.b], f = u.d / dist(A, B);
      return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f };
    }
    step(dt) {
      if (this.over) return;
      this.time += dt;
      const T = this.towers;
      for (const t of T) {
        t.flash = Math.max(0, t.flash - dt);
        if (!t.o) continue;
        const busy = this.links.some(l => l.a === t.id);
        t.grow += dt * (1 + (t.o === 1 ? this.bonus.grow : this.foe.grow)) * GROW[tier(t)] * (busy ? 0.3 : 1) * (t.type === 't' ? 1 : 0.7);
        while (t.grow >= 1) { t.grow -= 1; if (t.n < MAXN) t.n++; }
        if (t.type === 'a') this.shoot(t, dt);
      }
      for (const l of this.links) {
        const A = T[l.a];
        l.t -= dt;
        if (l.t <= 0) {
          const tank = A.type === 'f';
          const late = -l.t * (tank ? 40 : 62);
          l.t += tank ? 2.4 - tier(A) * 0.2 : EMIT[tier(A)];
          this.units.push({ a: l.a, b: l.b, d: 16 + late - dt * (tank ? 40 : 62), o: A.o, hp: tank ? 4 : 1, tank });
        }
      }
      for (const u of this.units) u.d += dt * (u.tank ? 40 : 62) * (1 + (u.o === 1 ? this.bonus.speed : this.foe.speed));
      // scontri sulla stessa strada
      const lanes = {};
      for (const u of this.units) {
        const key = u.a < u.b ? u.a + '-' + u.b : u.b + '-' + u.a;
        (lanes[key] || (lanes[key] = [])).push(u);
      }
      for (const key in lanes) {
        const list = lanes[key];
        if (list.length < 2) continue;
        const lo = Math.min(list[0].a, list[0].b);
        const len = dist(T[list[0].a], T[list[0].b]);
        const fw = list.filter(u => u.a === lo), bw = list.filter(u => u.a !== lo);
        for (const u of fw) for (const v of bw) {
          if (u.hp <= 0 || v.hp <= 0 || u.o === v.o) continue;
          if (u.d + v.d >= len - 5) {
            const m = Math.min(u.hp, v.hp); u.hp -= m; v.hp -= m;
            const p = this.pos(u);
            this.events.push({ k: 'clash', o: u.o, o2: v.o, x: p.x, y: p.y });
          }
        }
      }
      for (const u of this.units) {
        if (u.hp <= 0) continue;
        if (this.mines.length) {
          const p = this.pos(u);
          const m = this.mines.find(m => !m.dead && dist(m, p) < 10);
          if (m) { m.dead = true; u.hp -= 1; this.events.push({ k: 'boom', o: u.o, x: m.x, y: m.y }); }
        }
        if (u.hp > 0 && u.d >= dist(T[u.a], T[u.b]) - 14) { this.hit(u); u.hp = 0; }
      }
      this.units = this.units.filter(u => u.hp > 0);
      for (const o of [2, 3]) {
        this.aiT[o] -= dt;
        if (this.aiT[o] <= 0) { this.aiT[o] = this.think_every * (0.75 + this.rand() * 0.5); this.think(o); }
      }
      const alive = o => T.some(t => t.o === o) || this.units.some(u => u.o === o);
      if (!alive(1)) this.over = -1;
      else if (!alive(2) && !alive(3)) this.over = 1;
    }
    shoot(t, dt) {
      t.cool -= dt;
      if (t.cool > 0) return;
      const u = this.units.find(u => u.o !== t.o && u.hp > 0 && dist(this.pos(u), t) < 95);
      if (!u) return;
      const p = this.pos(u);
      u.hp -= 1; t.cool = 1.0 - tier(t) * 0.12;
      this.events.push({ k: 'shot', o: t.o, x: t.x, y: t.y, x2: p.x, y2: p.y });
    }
    /* intelligenza avversaria: una mossa alla volta */
    think(o) {
      const T = this.towers;
      const mine = T.filter(t => t.o === o && t.type !== 'a');
      if (!mine.length) return false;
      // prima taglia le strade inutili
      for (const l of this.links) {
        const A = T[l.a], B = T[l.b];
        if (A.o !== o) continue;
        const threatened = this.links.some(k => k.b === l.a && T[k.a].o !== o);
        if (B.o === o && (B.n > 45 || (threatened && A.n < 8))) { this.cut(l.a, l.b); return true; }
      }
      let best = null, bs = -1e9;
      for (const a of mine) {
        const full = this.linksFrom(a.id).length >= maxLinks(a);
        for (const b of T) {
          if (a === b || this.hasLink(a.id, b.id) || this.blocked(a.id, b.id)) continue;
          const attackingMe = this.hasLink(b.id, a.id) && b.o !== o;
          let s = -dist(a, b) / 14 - (b.o === o ? b.n / 3 : b.n) + a.n / 4 + this.rand() * 6;
          if (b.o === 0) s += 14; else if (b.o !== o) s += 8 + (a.n - b.n) / 2;
          else {
            const th = this.links.some(k => k.b === b.id && T[k.a].o !== o);
            if (!th && !(b.type === 'f')) s -= 12;
            if (this.hasLink(b.id, a.id)) s -= 30;
          }
          if (attackingMe) s += 16;
          // torri piene: meglio attaccare che restare ferme
          if (b.o !== o && a.n >= 45) s += 90;
          const allies = this.links.filter(k => k.b === b.id && T[k.a].o === o).length;
          s += b.o === o ? -allies * 5 : Math.min(allies, 3) * 4;
          if (full) continue;
          if (s > bs) { bs = s; best = [a.id, b.id]; }
        }
      }
      if (best && bs > -14) return this.link(best[0], best[1]) === 'ok';
      // tutto occupato: libera una strada per cambiare bersaglio
      const own = this.links.filter(l => T[l.a].o === o);
      const l = own.find(l => T[l.b].o === o) ||
        (this.rand() < 0.5 && own[Math.floor(this.rand() * own.length)]);
      if (l) { this.cut(l.a, l.b); return true; }
      return false;
    }
  }

  G.TC = { W, H, MAXN, LEVELS, FIRST, PER_WEEK, weekOf, unlocked, TUTORIAL, THEMES, Game, levelDef, generate, rng, dist, cross, segDist, tier, maxLinks };
  if (typeof module !== 'undefined') module.exports = G.TC;
})(typeof window !== 'undefined' ? window : globalThis);
