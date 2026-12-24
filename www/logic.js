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

  /* perche' la strada da A a B non si puo' costruire: un edificio o un ostacolo in mezzo */
  const BUILDING = 42, OBSTACLE = 18;   // ingombro di torri e ostacoli
  function obstacle(towers, mines, walls, A, B) {
    if (towers.some(t => t !== A && t !== B && segDist(t, A, B) < BUILDING)) return 'edificio';
    const hit = w => {
      const C = { x: w.x, y: w.y }, D = { x: w.x2, y: w.y2 };
      return cross(A, B, C, D) || segDist(C, A, B) < OBSTACLE || segDist(D, A, B) < OBSTACLE;
    };
    if (walls.some(hit) || mines.some(m => segDist(m, A, B) < OBSTACLE)) return 'muro';
    return '';
  }
  /* da ogni torre si deve poter arrivare a tutte le altre */
  function connected(towers, mines, walls) {
    const seen = new Set([towers[0]]);
    for (const a of seen) for (const b of towers) if (!seen.has(b) && !obstacle(towers, mines, walls, a, b)) seen.add(b);
    return seen.size === towers.length;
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
    // se gli ostacoli isolano una torre, se ne toglie qualcuno
    while (!connected(towers, mines, walls) && (walls.length || mines.length)) {
      if (walls.length) walls.splice(-2); else mines.length = 0;
    }
    return { towers, mines, walls, ai: Math.max(1.6, 5 - level * 0.07) };
  }

  /* seed scelti dal bot di prova: tutti i livelli qui sono vincibili */
  const SALTS = /*SALTS*/{"4":1,"11":2,"12":8,"18":1,"21":3,"23":7,"24":4,"25":5,"26":2,"28":11,"29":1,"30":1,"31":3,"35":1,"36":6,"37":4,"38":2,"39":7,"40":3,"41":17,"42":4,"43":4,"44":6,"45":3,"46":66,"47":39,"48":3,"49":2,"50":9,"51":1,"53":37,"54":2,"55":9,"56":1,"57":1,"58":9,"61":11,"62":44,"63":1,"64":5,"65":46,"66":4,"67":5,"68":9,"69":2,"70":2,"71":1,"72":6,"73":2,"74":1,"75":2,"76":18,"77":5,"79":6,"80":5,"82":17,"83":40,"84":8,"85":34,"86":34,"88":1,"89":1,"90":12,"91":14,"92":18,"93":1,"94":2,"97":18,"98":1,"99":7,"100":8,"101":11,"104":2,"105":1,"106":10,"107":41,"108":3,"109":4,"110":72,"112":2,"113":24,"114":3,"115":151,"116":3,"118":11,"119":4,"120":3,"121":26,"122":2,"123":2,"124":2,"125":38,"126":2,"127":21,"128":1,"129":2,"130":16,"131":13,"132":4,"133":1,"134":3,"135":6,"136":5,"137":264,"138":2,"140":2,"141":5,"142":33,"143":14,"144":12,"145":46,"146":12,"147":1,"148":29,"150":5,"151":17,"152":11,"153":16,"154":6,"155":5,"157":40,"158":17,"159":4,"160":10,"162":1,"163":23,"166":129,"167":36,"170":42,"172":12,"173":114,"174":3,"175":31,"176":6,"178":21,"179":1,"180":4,"181":24,"182":3,"184":8,"185":87,"186":1,"187":84,"188":6,"190":12,"192":3,"193":74,"194":2,"195":2,"196":4,"197":15,"198":3,"200":2,"201":1,"202":4,"203":17,"204":7,"205":49,"206":127,"207":8,"208":3,"210":1,"211":46,"212":9,"213":5,"214":4,"215":93,"216":4,"217":17,"218":44,"219":4,"220":2,"221":201,"222":1,"223":20,"224":3,"226":160,"227":93,"228":4,"229":4,"230":57,"231":1,"232":4,"233":10,"234":1,"235":55,"236":7,"237":2,"238":11,"239":1,"241":23,"242":15,"245":3,"246":18,"247":43,"248":1,"250":102,"251":82,"252":3,"253":22,"256":10,"257":23,"258":5,"259":9,"260":11,"261":2,"262":2,"263":201,"264":6,"265":110,"266":4,"267":2,"268":5,"270":2,"271":137,"274":5,"275":56,"276":1,"277":49,"278":18,"279":3,"280":6,"281":16,"282":2,"283":15,"284":1,"285":8,"286":62,"288":3,"290":41,"291":1,"292":9,"293":3,"294":4,"295":120,"298":94,"300":3,"302":85,"303":2,"304":5,"305":9,"306":1,"307":59,"309":1,"310":31,"311":33,"312":17,"316":1,"317":82,"318":3,"319":5,"320":3,"321":1,"322":29,"323":30,"324":4,"325":91,"326":11,"327":4,"328":11,"329":2,"330":1,"331":19,"332":18,"334":5,"335":11,"336":14,"337":69,"338":49,"339":18,"340":16,"341":125,"342":1,"343":38,"346":20,"347":6,"348":16,"350":4,"351":5,"352":11,"353":6,"355":125,"356":8,"357":1,"358":9,"360":2,"361":10,"362":155,"363":16,"364":4,"365":6,"366":1,"367":42,"368":2,"369":1,"370":89,"371":1,"372":11,"373":4,"374":9,"375":1,"376":1,"377":13,"378":6,"379":2,"381":1,"382":71,"383":122,"384":10,"385":5,"386":114,"387":2,"388":6,"390":9,"391":79,"392":5,"395":134,"397":5,"398":27,"399":7,"400":1,"401":79,"402":7,"403":36,"404":2,"405":1,"406":8,"407":64,"408":4,"409":1,"410":165,"411":4,"412":13,"413":5,"414":10,"415":25,"417":3,"418":5,"419":3,"420":26,"421":33,"422":6,"424":1,"425":51,"426":4,"427":8,"428":13,"430":3,"431":45,"432":4,"433":19,"434":4,"435":6,"436":4,"437":68,"438":4,"439":2,"440":4,"441":3,"442":9,"443":31,"444":11,"445":1,"446":45,"447":2,"448":19,"450":1,"451":9,"452":6,"455":6,"456":1,"457":45,"458":73,"459":6,"460":6,"461":119,"462":4,"466":3,"467":80,"468":6,"470":56,"471":15,"472":9,"473":30,"475":111,"476":1,"478":76,"479":1,"480":2,"481":88,"482":52,"483":1,"485":13,"486":1,"487":5,"488":1,"489":6,"490":1,"491":22,"492":2,"493":3,"494":3,"495":10,"496":17,"497":2,"498":6,"499":2,"500":4,"502":10,"503":24,"504":5,"505":29,"506":341,"507":3,"508":8,"511":5,"512":1,"513":1,"514":3,"515":19,"517":31,"518":5,"520":11,"521":7,"522":2,"523":24,"524":3,"526":25,"527":78,"528":11,"529":1,"530":39,"531":4,"532":2,"533":34,"534":6,"535":166,"536":2,"538":40,"539":2,"540":1,"541":14,"542":16,"543":13,"544":3,"545":14,"546":9,"547":62,"548":18,"549":2,"550":59,"551":78,"553":9,"555":4,"556":6,"557":65,"558":4,"559":3,"560":11,"562":98,"563":23,"564":1,"566":30,"567":14,"568":8,"571":171,"572":5,"574":4,"575":39,"576":3,"577":68,"578":6,"579":5,"580":6,"581":1,"582":1,"583":25,"586":8,"587":12,"588":3,"589":2,"590":75,"591":2,"592":3,"593":119,"595":5,"596":9,"598":101,"599":1,"600":3,"601":3,"602":2,"603":3,"604":2,"605":18,"606":3,"607":15,"608":11,"609":4,"610":21,"611":148,"612":5,"613":27,"615":2,"616":23,"617":50,"618":6,"619":4,"621":3,"622":37,"623":1,"624":6,"625":38,"626":98,"627":3,"628":5,"629":2,"630":1,"631":50,"632":10,"633":2,"635":39,"637":24,"638":40,"639":1,"640":5};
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
  const SPEED = 80, TANK_SPEED = 76, RANGE = 120;

  /* esercito: si sblocca vincendo i livelli (req = livello da battere).
     hp = resistenza, atk = danno alle torri, spd = velocita' */
  const SOLDIERS = [
    { id: 'recluta', name: 'Recluta', req: 0, hp: 1, atk: 1, spd: 1, size: 1 },
    { id: 'lanciere', name: 'Lanciere', req: 5, hp: 1, atk: 1, spd: 1.15, size: 1.02 },
    { id: 'guerriero', name: 'Guerriero', req: 15, hp: 1.25, atk: 1, spd: 1.1, size: 1.08 },
    { id: 'granatiere', name: 'Granatiere', req: 30, hp: 1.25, atk: 1.2, spd: 1.1, size: 1.1 },
    { id: 'paladino', name: 'Paladino', req: 50, hp: 1.6, atk: 1.2, spd: 1.1, size: 1.1 },
    { id: 'campione', name: 'Campione', req: 80, hp: 1.7, atk: 1.35, spd: 1.15, size: 1.12 },
    { id: 'titano', name: 'Titano', req: 120, hp: 2, atk: 1.5, spd: 1.1, size: 1.18 }];
  const TANKS = [
    { id: 'leggero', name: 'Leggero', req: 0, hp: 4, atk: 1, spd: 1, size: 1 },
    { id: 'corazzato', name: 'Corazzato', req: 10, hp: 6, atk: 1, spd: 1, size: 1.12 },
    { id: 'lampo', name: 'Lampo', req: 25, hp: 6, atk: 1, spd: 1.4, size: 1.05 },
    { id: 'pesante', name: 'Pesante', req: 45, hp: 8, atk: 1.15, spd: 1, size: 1.14 },
    { id: 'doppio', name: 'Bicannone', req: 70, hp: 9, atk: 1.3, spd: 1.05, size: 1.1 },
    { id: 'mammut', name: 'Mammut', req: 100, hp: 12, atk: 1.4, spd: 0.95, size: 1.26 }];
  const pick = (list, id) => list.find(k => k.id === id) || list[0];
  /* i nemici ricevono il 60% dei vantaggi del tuo esercito */
  const weaker = (k, base) => ({ hp: base + (k.hp - base) * 0.6, atk: 1 + (k.atk - 1) * 0.6, spd: 1 + (k.spd - 1) * 0.6 });

  class Game {
    constructor(def, seed, bonus) {
      // potenziamenti della bottega: valgono solo per il giocatore (1)
      this.bonus = Object.assign({ troops: 0, grow: 0, speed: 0 }, bonus);
      // i nemici si adeguano: prendono il 65% dei tuoi potenziamenti, piu' una spinta col livello
      const b = this.bonus, ramp = Math.min(0.2, Math.max(0, (def.level || 1) - 10) * 0.004);
      this.foe = { troops: Math.round(b.troops * 0.65), grow: b.grow * 0.65 + ramp, speed: b.speed * 0.65 };
      // al tipo scelto si sommano i potenziamenti della bottega (livelli da 0 a 5)
      const better = (k, up) => ({ hp: k.hp * (1 + 0.1 * ((up && up.hp) || 0)), atk: k.atk * (1 + 0.08 * ((up && up.atk) || 0)), spd: k.spd * (1 + 0.07 * ((up && up.spd) || 0)) });
      const s = better(pick(SOLDIERS, b.soldier), b.upMan), k = better(pick(TANKS, b.tank), b.upTank), fs = weaker(s, 1), fk = weaker(k, 4);
      this.army = { 1: { man: s, tank: k }, 2: { man: fs, tank: fk }, 3: { man: fs, tank: fk } };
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
    blocked(a, b) { return obstacle(this.towers, this.mines, this.walls, this.towers[a], this.towers[b]); }
    linksFrom(i) { return this.links.filter(l => l.a === i); }
    hasLink(a, b) { return this.links.some(l => l.a === a && l.b === b); }
    canLink(a, b) {
      const A = this.towers[a], B = this.towers[b];
      if (a === b || !A || !B || A.o === 0 || A.type === 'a') return 'no';
      if (this.hasLink(a, b)) return 'esiste';
      const why = this.blocked(a, b);
      if (why) return why;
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
      // rinforzo: un omino vale 1 e un carro 4, anche se piu' forti
      if (u.o === t.o) {
        // torre piena: omini e carri la attraversano ed escono dalle sue strade
        const out = t.n >= MAXN && (u.hops || 0) < 3 ? this.links.filter(l => l.a === t.id && l.b !== u.a) : [];
        if (out.length) {
          t.pass = (t.pass || 0) + 1;
          const l = out[t.pass % out.length];
          this.units.push(Object.assign({}, u, { a: l.a, b: l.b, d: 24, hops: (u.hops || 0) + 1 }));
          return;
        }
        t.n = Math.min(MAXN, t.n + Math.min(u.tank ? 4 : 1, Math.ceil(u.hp)));
        return;
      }
      t.flash = 0.2;
      // danno con la virgola: la parte che avanza resta per il colpo dopo
      t.dmg = (t.dmg || 0) + u.hp * u.atk;
      const d = Math.floor(t.dmg + 1e-9);
      t.dmg -= d; t.n -= d;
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
          const kind = this.army[A.o][tank ? 'tank' : 'man'];
          // torre al MAX: escono piu' fitti e corrono di piu'
          const full = A.n >= MAXN;
          l.t += (tank ? 2.7 - tier(A) * 0.25 : EMIT[tier(A)]) * (full ? 0.65 : 1);
          this.units.push({ a: l.a, b: l.b, d: 24 + late - dt * (tank ? TANK_SPEED : SPEED), o: A.o, hp: kind.hp, max: kind.hp, atk: kind.atk, spd: kind.spd * (full ? 1.25 : 1), tank });
        }
      }
      for (const u of this.units) u.d += dt * (u.tank ? TANK_SPEED : SPEED) * u.spd * (1 + (u.o === 1 ? this.bonus.speed : this.foe.speed));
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

  G.TC = { SOLDIERS, TANKS, W, H, FW, FH, RANGE, MAXN, LEVELS, FIRST, PER_WEEK, weekOf, unlocked, TUTORIAL, THEMES, Game, levelDef, generate, rng, dist, cross, segDist, obstacle, connected, tier, maxLinks };
  if (typeof module !== 'undefined') module.exports = G.TC;
})(typeof window !== 'undefined' ? window : globalThis);
