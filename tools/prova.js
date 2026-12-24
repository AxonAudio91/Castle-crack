// Un "giocatore automatico" (una mossa ogni 0.9 s) prova i livelli sia senza
// potenziamenti sia con tutti al massimo, e tiene le varianti vincibili in entrambi i casi.
// Uso: node tools/prova.js 0 2 a.json & node tools/prova.js 1 2 b.json; wait
//      node tools/prova.js unisci a.json b.json   (scrive le varianti in logic.js)
// I livelli gia' presenti in SALTS fino all'80 non vengono toccati.
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '../www/logic.js');
const TC = require(file);
const MAX = { troops: 10, grow: 0.3, speed: 0.3 };
function play(level, salt, seed, bonus) {
  const g = new TC.Game(TC.levelDef(level, salt), seed, bonus);
  let t = 0;
  while (!g.over && g.time < 240) {
    g.step(1 / 20); g.events.length = 0;
    t += 1 / 20;
    if (t >= 0.9) { t = 0; g.think(1); }
  }
  return g;
}
function wins(level, salt, bonus, need) {
  let w = 0, l = 0;
  for (let k = 1; k <= 4 && w < need && l <= 4 - need; k++) play(level, salt, k * 31, bonus).over === 1 ? w++ : l++;
  return w >= need;
}
if (process.argv[2] === 'unisci') {
  const src = fs.readFileSync(file, 'utf8');
  const salts = JSON.parse(src.match(/\/\*SALTS\*\/(\{[^}]*\})/)[1]), fail = [];
  for (const f of process.argv.slice(3)) { const r = JSON.parse(fs.readFileSync(f)); Object.assign(salts, r.salts); fail.push(...r.fail); }
  fs.writeFileSync(file, src.replace(/\/\*SALTS\*\/\{[^}]*\}/, '/*SALTS*/' + JSON.stringify(salts)));
  console.log('varianti:', Object.keys(salts).length, 'non vincibili:', fail);
} else {
  const [part, parts, out] = [+process.argv[2] || 0, +process.argv[3] || 1, process.argv[4] || 'prova.json'];
  const salts = {}, fail = []; let done = 0;
  for (let l = 81 + part; l <= TC.LEVELS; l += parts) {
    let s = 0;
    while (s < 120 && !(wins(l, s, {}, 1) && wins(l, s, MAX, 1))) s++;
    if (s === 120) fail.push(l); else if (s) salts[l] = s;
    fs.writeFileSync(out, JSON.stringify({ salts, fail, done: ++done }));
  }
}
