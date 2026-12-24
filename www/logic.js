/* Castle Crack - regole del gioco (senza grafica). Licenza MIT. */
(function (G) {
  'use strict';
  const W = 400, H = 700, MAXN = 65;   // W x H: menu e scritte
  const FW = 520, FH = 1040;             // campo di gioco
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
      towers: [tw(260, 832, 1, 15), tw(260, 505, 0, 5), tw(260, 208, 2, 6)], ai: 9 },
    { tip: 'A 10 omini la torre può aprire 2 strade',
      towers: [tw(260, 862, 1, 20), tw(117, 580, 0, 6), tw(403, 580, 0, 6), tw(260, 223, 2, 12)], ai: 6 },
    { tip: 'Passa il dito attraverso una strada per tagliarla',
      towers: [tw(130, 832, 1, 14), tw(390, 832, 1, 14), tw(260, 580, 0, 10), tw(130, 267, 2, 12), tw(390, 267, 0, 8)], ai: 5 },
  ];

  /* campo di gioco FW x FH: poche torri, ben distanziate */
  function generate(level, salt) {
    const r = rng(level * 7919 + (salt || 0) * 104729 + 17);
    const enemies = level < 7 ? 1 : (level % 3 === 0 || level % 5 === 4 ? 2 : 1);
    const towers = [], mines = [], walls = [];
    const free = (p, m) => towers.every(t => dist(t, p) >= m);
    const jit = v => v + Math.round((r() - 0.5) * 40);
    const mid = FW / 2;
    // base del giocatore in basso, nemici in alto
    towers.push(tw(jit(mid), FH - 130, 1, 18 + Math.floor(r() * 6)));
    const eN = Math.min(20, 8 + Math.floor(level / 4));
    if (enemies === 1) towers.push(tw(jit(mid), 150, 2, eN));
    else { towers.push(tw(jit(105), 170, 2, eN)); towers.push(tw(jit(FW - 105), 170, 3, eN)); }
    // torri neutrali speculari: da 3 a 7 in tutto
    const total = Math.min(9, 4 + enemies + Math.floor(level / 14) + Math.floor(r() * 2));
    for (let k = 0; k < 500 && towers.length < total; k++) {
      const center = r() < 0.22 || total - towers.length === 1;
      const x = center ? mid : 75 + Math.floor(r() * 100);
      const y = 170 + Math.floor(r() * (FH - 340));
      const n = 3 + Math.floor(r() * Math.min(14, 6 + level / 5));
      const list = center ? [{ x, y }] : [{ x, y }, { x: FW - x, y }];
      if (!list.every(p => free(p, 165))) continue;
      for (const p of list) towers.push(tw(p.x, p.y, 0, n));
    }
    const neutrals = towers.filter(t => t.o === 0);
    const pairOf = t => neutrals.find(u => u !== t && u.y === t.y && u.x === FW - t.x);
    const special = (type, n) => {
      const c = neutrals.filter(t => t.type === 't');
      if (!c.length) return;
      const t = c[Math.floor(r() * c.length)], u = pairOf(t);
      t.type = type; t.n = n; if (u) { u.type = type; u.n = n; }
    };
    if (level >= 8 && (level % 2 === 0 || r() < 0.3)) special('f', 10);
    if (level >= 12 && level % 4 === 0) special('a', 12);
    if (level >= 18 && level % 7 === 0) special('a', 15);
    // nei livelli avanzati i nemici partono con una torre in piu'
    if (level >= 16) {
      const top = neutrals.filter(t => t.y < FH * 0.42 && t.type !== 'a').sort((a, b) => a.y - b.y);
      const extra = Math.min(top.length, level >= 34 ? 2 : 1);
      for (let i = 0; i < extra; i++) top[i].o = enemies === 2 && top[i].x > mid ? 3 : 2;
    }
    if (level >= 10 && level % 3 !== 2) {
      for (let k = 0; k < 60; k++) {
        const y = 270 + Math.floor(r() * (FH - 540)), x = 90 + Math.floor(r() * 130);
        const c = [];
        for (let i = -1; i <= 1; i++) c.push({ x: x + i * 18, y }, { x: FW - x - i * 18, y });
        if (!c.every(p => free(p, 70))) continue;
        for (const p of c) if (!mines.some(m => dist(m, p) < 15)) mines.push({ x: p.x, y: p.y });
        break;
      }
    }
    if (level >= 6 && level % 4 !== 1) {
      for (let k = 0; k < 80 && walls.length < 2; k++) {
        const y = 270 + Math.floor(r() * (FH - 540)), x = 40 + Math.floor(r() * 140), len = 55 + Math.floor(r() * 50);
        const a = { x, y, x2: x + len, y2: y }, b = { x: FW - x - len, y, x2: FW - x, y2: y };
        const ok = [a, b].every(w => towers.every(t => segDist(t, w, { x: w.x2, y: w.y2 }) > 70));
        if (ok) walls.push(a, b);
      }
    }
    return { towers, mines, walls, ai: Math.max(1.6, 5 - level * 0.07) };
  }

  /* seed scelti dal bot di prova: tutti i livelli qui sono vincibili */
  const SALTS = /*SALTS*/{"4":1,"12":1,"23":4,"25":2,"26":2,"30":1,"31":2,"35":1,"36":1,"37":4,"38":2,"39":2,"40":3,"41":17,"42":2,"43":4,"45":6,"46":24,"47":39,"49":2,"50":9,"51":1,"53":37,"54":2,"55":38,"56":1,"57":2,"58":3,"59":9,"61":11,"62":9,"63":5,"65":46,"66":14,"67":91,"68":7,"69":7,"70":2,"71":1,"72":1,"73":31,"74":1,"75":2,"76":4,"77":5,"79":1,"80":5,"82":17,"83":20,"85":55,"86":13,"88":1,"89":4,"90":7,"91":5,"92":13,"93":1,"94":2,"95":3,"97":18,"98":1,"99":7,"101":11,"104":2,"105":2,"106":44,"107":134,"108":3,"109":2,"110":72,"111":4,"112":2,"113":24,"114":3,"115":65,"117":2,"118":11,"120":1,"121":88,"122":154,"123":2,"125":38,"127":132,"129":2,"130":16,"131":71,"132":2,"133":1,"134":3,"135":1,"136":5,"137":271,"140":2,"141":5,"142":10,"143":14,"144":2,"145":26,"146":12,"147":1,"148":2,"150":5,"151":17,"152":11,"153":13,"154":2,"155":5,"157":40,"158":25,"159":3,"160":7,"162":1,"163":72,"164":1,"165":5,"166":77,"167":36,"170":42,"172":2,"173":124,"174":1,"176":6,"177":1,"178":85,"179":1,"180":1,"181":23,"182":3,"184":1,"185":87,"186":5,"187":46,"188":2,"190":48,"192":1,"193":98,"194":1,"195":1,"196":1,"197":15,"200":2,"203":8,"205":83,"206":125,"207":1,"208":3,"210":1,"211":46,"212":7,"213":5,"214":1,"215":29,"216":4,"217":15,"218":18,"219":2,"220":2,"221":566,"222":2,"223":14,"225":4,"226":28,"227":94,"228":3,"230":46,"231":1,"232":3,"233":110,"234":1,"235":23,"236":7,"237":2,"238":11,"239":3,"240":1,"241":44,"242":44,"245":3,"247":43,"250":17,"251":91,"252":2,"253":106,"257":23,"258":1,"259":2,"260":9,"262":14,"263":28,"264":2,"265":11,"266":4,"270":2,"274":5,"275":78,"277":49,"278":18,"279":3,"280":3,"281":16,"282":3,"283":15,"284":1,"285":1,"286":191,"288":2,"289":2,"290":41,"291":1,"292":3,"293":3,"295":120,"297":6,"298":71,"300":3,"302":85,"303":5,"304":5,"305":9,"306":7,"307":152,"309":1,"310":63,"311":33,"312":1,"313":48,"315":2,"316":1,"317":82,"318":9,"319":4,"320":3,"321":1,"322":6,"323":30,"324":1,"325":96,"326":1,"328":11,"329":2,"331":13,"332":3,"334":3,"335":2,"337":109,"338":33,"340":12,"341":125,"342":1,"343":2,"344":1,"346":20,"347":2,"350":3,"352":9,"353":6,"355":7,"356":8,"357":1,"358":9,"360":3,"361":8,"362":37,"363":2,"364":4,"365":24,"367":9,"368":2,"369":10,"370":126,"371":1,"372":2,"373":4,"375":1,"376":1,"377":104,"378":2,"379":2,"380":1,"381":1,"382":78,"383":18,"384":1,"385":5,"386":24,"387":4,"388":6,"390":7,"391":79,"392":2,"394":1,"395":29,"397":195,"398":27,"400":13,"401":79,"403":46,"405":3,"406":6,"407":282,"409":1,"410":22,"411":5,"412":4,"413":5,"414":2,"415":62,"417":3,"418":5,"419":1,"421":1,"422":6,"423":2,"425":51,"426":4,"427":7,"428":3,"429":1,"430":3,"431":3,"432":1,"433":19,"434":4,"436":4,"437":68,"440":4,"442":9,"443":31,"445":29,"446":24,"447":2,"448":7,"449":8,"450":2,"451":80,"452":4,"455":6,"456":1,"457":160,"458":29,"460":6,"461":195,"462":3,"466":11,"467":96,"468":1,"470":71,"472":8,"473":30,"475":111,"478":9,"479":3,"481":88,"482":52,"483":1,"485":34,"486":6,"487":5,"488":1,"489":2,"490":1,"491":22,"493":10,"494":3,"495":15,"496":7,"497":2,"498":1,"499":2,"500":4,"502":10,"503":24,"505":29,"506":134,"508":5,"512":1,"513":1,"514":1,"515":19,"517":31,"518":1,"519":5,"520":3,"521":144,"522":2,"523":54,"524":2,"526":7,"527":11,"528":7,"529":4,"530":42,"531":4,"533":34,"534":6,"535":16,"536":2,"537":1,"538":40,"539":1,"541":14,"542":16,"543":4,"544":1,"545":14,"546":1,"547":59,"548":1,"549":2,"550":39,"551":32,"553":7,"555":4,"556":6,"557":68,"558":4,"559":13,"560":9,"562":26,"563":23,"566":30,"567":1,"568":4,"571":102,"575":39,"577":68,"578":113,"579":1,"581":1,"582":1,"583":65,"585":11,"586":8,"587":6,"589":1,"590":3,"591":1,"592":3,"593":251,"594":1,"595":3,"596":10,"598":36,"599":1,"601":14,"602":1,"603":3,"605":34,"606":1,"607":24,"609":4,"610":30,"611":111,"612":3,"613":27,"615":1,"616":3,"617":61,"619":3,"621":3,"622":20,"623":1,"624":2,"625":38,"626":128,"628":5,"629":4,"630":1,"631":50,"632":3,"633":3,"635":35,"637":24,"638":14,"639":1,"640":5};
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
  const EMIT = [0, 1.0, 0.8, 0.65], GROW = [0, 0.40, 0.48, 0.56];
  const SPEED = 80, TANK_SPEED = 52, RANGE = 120;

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
          const late = -l.t * (tank ? TANK_SPEED : SPEED);
          l.t += tank ? 3.4 - tier(A) * 0.25 : EMIT[tier(A)];
          this.units.push({ a: l.a, b: l.b, d: 24 + late - dt * (tank ? TANK_SPEED : SPEED), o: A.o, hp: tank ? 4 : 1, tank });
        }
      }
      for (const u of this.units) u.d += dt * (u.tank ? TANK_SPEED : SPEED) * (1 + (u.o === 1 ? this.bonus.speed : this.foe.speed));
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
      const u = this.units.find(u => u.o !== t.o && u.hp > 0 && dist(this.pos(u), t) < RANGE);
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
          let s = -dist(a, b) / 20 - (b.o === o ? b.n / 3 : b.n) + a.n / 4 + this.rand() * 6;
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

  G.TC = { W, H, FW, FH, RANGE, MAXN, LEVELS, FIRST, PER_WEEK, weekOf, unlocked, TUTORIAL, THEMES, Game, levelDef, generate, rng, dist, cross, segDist, tier, maxLinks };
  if (typeof module !== 'undefined') module.exports = G.TC;
})(typeof window !== 'undefined' ? window : globalThis);
