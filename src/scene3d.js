/* Castle Crack - scena 3D (three.js). Licenza MIT. */
import * as THREE from 'three';

const COL = [
  ['#c3c9d1', '#9aa2ac', '#737b85'], ['#3fd6cf', '#1ea8a2', '#12736f'],
  ['#ffa043', '#e8761a', '#a9520c'], ['#b97ff5', '#8f4fd6', '#62339a']];
const THEME = {
  prato: { g: '#8fd14f', g2: '#85c848', edge: '#f2d9a4', rock: '#c8705a' },
  neve: { g: '#d7edfb', g2: '#c7e3f6', edge: '#ffffff', rock: '#8fa6bf' },
  lava: { g: '#4f4054', g2: '#46384b', edge: '#ff7a1f', rock: '#2f2433' },
  deserto: { g: '#f6d68a', g2: '#eecb7a', edge: '#e0a45c', rock: '#b5683f' },
  autunno: { g: '#c9b04a', g2: '#bda443', edge: '#e9c48f', rock: '#a4664a', leaf: ['#c8551f', '#e8912a'] },
  notte: { g: '#3f6b63', g2: '#38615a', edge: '#57607e', rock: '#39415c', leaf: ['#1f4d48', '#2b665a'] },
  palude: { g: '#7d9c52', g2: '#72914a', edge: '#5f8f83', rock: '#59684a', leaf: ['#45603a', '#5d7a44'] },
  ciliegi: { g: '#a6da6e', g2: '#9bd163', edge: '#f7e0c0', rock: '#c98a86', leaf: ['#e77fa8', '#f7a9c6'] }
};
const FW = 520, FH = 1040;
const X = v => v - FW / 2, Z = v => v - FH / 2;

/* ---- forme unite in un'unica geometria colorata (pochi disegni = fluido) ---- */
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  oct: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 18),
  ball: new THREE.SphereGeometry(1, 14, 10),
  dome: new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
  rock: new THREE.DodecahedronGeometry(1, 0),
  tyre: new THREE.TorusGeometry(1, .42, 8, 14)
};
const tmp = new THREE.Object3D(), color = new THREE.Color();
function Builder() {
  const pos = [], nor = [], col = [];
  return {
    add(g, c, x, y, z, sx, sy, sz, rx, ry, rz) {
      tmp.position.set(x, y, z); tmp.scale.set(sx, sy, sz); tmp.rotation.set(rx || 0, ry || 0, rz || 0); tmp.updateMatrix();
      const n = g.index ? g.toNonIndexed() : g.clone();
      n.applyMatrix4(tmp.matrix); color.set(c);
      const p = n.attributes.position.array, q = n.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(q[i], q[i + 1], q[i + 2]); col.push(color.r, color.g, color.b); }
      n.dispose();
    },
    build() {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return b;
    }
  };
}
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
function mesh(b, cast) { const m = new THREE.Mesh(b.build(), MAT); m.castShadow = cast !== false; m.receiveShadow = true; return m; }

/* ---- modelli ---- */
const STONE = '#f1ebdf', STONE2 = '#cfc6b4', DARK = '#3d434d';
function towerModel(o, type, level) {
  const p = COL[o], b = Builder();
  let h;
  b.add(G.oct, p[1], 0, 3, 0, 33, 6, 33);
  if (type === 'f') {
    b.add(G.box, STONE, 0, 19, 0, 48, 28, 40);
    b.add(G.box, p[1], 0, 36, 0, 54, 7, 46);
    b.add(G.box, p[0], -6, 44, 0, 36, 10, 36);
    b.add(G.box, DARK, 0, 15, 21, 22, 20, 2);
    for (const dx of [8, 19]) { b.add(G.cyl, DARK, dx, 58, -11, 5, 36, 5); b.add(G.cyl, p[2], dx, 75, -11, 6, 4, 6); }
    h = 62;
  } else if (type === 'a') {
    b.add(G.oct, STONE, 0, 17, 0, 22, 24, 22);
    b.add(G.oct, p[1], 0, 32, 0, 27, 8, 27);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; b.add(G.box, p[0], Math.cos(a) * 22, 39, Math.sin(a) * 22, 8, 7, 8, 0, -a, 0); }
    h = 52;
  } else {
    let y = 6;
    for (let i = 0; i < level; i++) {
      const r = 22 - i * 1.5;
      b.add(G.cyl, STONE, 0, y + 11, 0, r, 22, r);
      for (const a of [-.55, .55]) b.add(G.box, DARK, Math.sin(a) * r, y + 12, Math.cos(a) * r, 4.5, 10, 3, 0, a, 0);
      b.add(G.cyl, STONE2, 0, y + 1.5, 0, r + 1.5, 3, r + 1.5);
      b.add(G.cyl, p[1], 0, y + 25, 0, r + 5, 6, r + 5);
      b.add(G.cyl, p[0], 0, y + 28.6, 0, r + 4, 1.6, r + 4);
      for (const a of [-.55, .55]) b.add(G.box, STONE2, Math.sin(a) * (r + .6), y + 6, Math.cos(a) * (r + .6), 7, 2, 3, 0, a, 0);
      y += 28;
    }
    const r = 22 - level * 1.5;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(G.box, STONE, Math.cos(a) * (r + 2), y + 2, Math.sin(a) * (r + 2), 7, 8, 7, 0, -a, 0); }
    b.add(G.cone, p[0], 0, y + 13, 0, r - 2, 24, r - 2);
    b.add(G.cyl, '#6b5140', 0, y + 30, 0, 1.2, 14, 1.2);
    b.add(G.ball, '#ffd23f', 0, y + 37.5, 0, 2.2, 2.2, 2.2);
    b.add(G.box, p[2], 0, 15, 22, 11, 18, 3);
    h = y + 28;
  }
  const m = mesh(b); m.userData.h = h * .9;
  if (type === 't') {
    const f = Builder(); f.add(G.box, p[0], 5, 0, 0, 9, 9, 1.4); f.add(G.box, p[1], 12, -.6, 0, 6, 6.5, 1.4);
    const flag = mesh(f); flag.position.y = h + 5; m.add(flag); m.userData.flag = flag;
  }
  return m;
}
/* copricapi delle skin (solo per i tuoi omini) */
const GOLD = '#ffd23f';
function hat(b, skin, p) {
  if (skin === 'cavaliere') { b.add(G.dome, '#c9d0da', 0, 21, 0, 6.4, 7, 6.4); b.add(G.box, '#e23b4a', 0, 29, -1, 2, 6, 9); b.add(G.box, DARK, 0, 20, 5, 7, 2, 1.5); }
  else if (skin === 'mago') { b.add(G.cyl, p[2], 0, 23.5, 0, 8, 1.5, 8); b.add(G.cone, p[1], 0, 31, 0, 5.5, 15, 5.5); b.add(G.ball, GOLD, 0, 39, 0, 2, 2, 2); }
  else if (skin === 'natale') { b.add(G.cyl, '#ffffff', 0, 23.5, 0, 6, 2.5, 6); b.add(G.cone, '#d9303e', 0, 29, -1, 5, 11, 5, -.35); b.add(G.ball, '#ffffff', 0, 34, -3.5, 2.5, 2.5, 2.5); b.add(G.ball, '#ffffff', 0, 17, 4, 3.5, 3, 2); }
  else if (skin === 'pirata') { b.add(G.dome, '#22252b', 0, 22, 0, 6.2, 5, 6.2); b.add(G.box, '#22252b', 0, 23, 0, 17, 2, 7); b.add(G.ball, '#ffffff', 0, 26, 5, 1.6, 1.6, 1); b.add(G.box, '#22252b', 2, 21, 4.6, 3, 2.5, 1); }
  else if (skin === 'vichingo') { b.add(G.dome, '#8d949e', 0, 21, 0, 6.4, 6, 6.4); for (const s of [-1, 1]) b.add(G.cone, '#fff3d6', s * 8, 26, 0, 2.2, 9, 2.2, 0, 0, -s * .8); b.add(G.ball, '#e08a2c', 0, 16.5, 4, 4, 3.5, 2.5); }
  else if (skin === 're') { b.add(G.cyl, GOLD, 0, 25, 0, 5.5, 4, 5.5); for (let i = 0; i < 5; i++) b.add(G.cone, GOLD, Math.cos(i * 1.26) * 4.5, 29, Math.sin(i * 1.26) * 4.5, 1.6, 5, 1.6); b.add(G.box, '#d9303e', 0, 11, -6, 10, 13, 2); }
  else if (skin === 'ninja') { b.add(G.dome, '#2b2f38', 0, 20, 0, 6, 6.5, 6); b.add(G.box, '#2b2f38', 0, 17.5, 3, 9, 4, 5); b.add(G.box, '#d9303e', 0, 23.5, 0, 11.5, 2, 11.5); }
  else if (skin === 'cuoco') { b.add(G.cyl, '#ffffff', 0, 26, 0, 4.5, 7, 4.5); b.add(G.ball, '#ffffff', 0, 31, 0, 6.5, 4.5, 6.5); b.add(G.box, '#ffffff', 0, 10, 5.2, 8, 9, 1); }
  else if (skin === 'cowboy') { b.add(G.cyl, '#8a5a32', 0, 23, 0, 9.5, 1.4, 9.5); b.add(G.cyl, '#a9713f', 0, 26.5, 0, 5, 6, 5); b.add(G.cyl, '#3b2a1c', 0, 24.5, 0, 5.2, 1.6, 5.2); }
  else if (skin === 'robot') { b.add(G.box, '#aeb8c4', 0, 21, 0, 11, 10, 10); b.add(G.box, '#5ff3ff', 0, 22, 5.3, 8, 3, 1); b.add(G.cyl, DARK, 0, 29, 0, .8, 6, .8); b.add(G.ball, '#ff4d4d', 0, 33, 0, 2, 2, 2); }
  else if (skin === 'astronauta') { b.add(G.ball, '#eef2f7', 0, 21, 0, 7.5, 7.5, 7.5); b.add(G.ball, '#ffb02e', 0, 21, 4, 5, 4, 4.5); b.add(G.box, '#c9d0da', 0, 12, -6, 8, 10, 4); }
  else if (skin === 'zucca') { b.add(G.ball, '#f08a1d', 0, 21, 0, 8, 7, 8); b.add(G.cyl, '#3f7d35', 0, 29, 0, 1.4, 4, 1.4); for (const s of [-1, 1]) b.add(G.box, '#2b1a05', s * 2.8, 22, 7.6, 2.4, 2.4, 1); b.add(G.box, '#2b1a05', 0, 18, 7.6, 6, 1.6, 1); }
  else b.add(G.dome, p[0], 0, 21, 0, 6, 6, 6);
}
/* equipaggiamento dei soldati sbloccati */
function gear(b, kind, p) {
  const STEEL = '#c9d0da';
  const shield = c => { b.add(G.box, c, -8, 11, 4.5, 2, 12, 9); b.add(G.ball, GOLD, -9.2, 11, 4.5, 1.6, 2, 2); };
  const pads = c => { for (const s of [-1, 1]) b.add(G.ball, c, s * 6.5, 15.5, 0, 3.6, 2.8, 3.6); };
  if (kind === 'lanciere') { b.add(G.cyl, '#8a5a32', 7, 17, 4, .8, 30, .8); b.add(G.cone, STEEL, 7, 34, 4, 2, 6, 2); }
  else if (kind === 'guerriero') { shield(p[2]); pads(STEEL); }
  else if (kind === 'granatiere') { for (let i = -1; i <= 1; i++) b.add(G.ball, '#2f5d33', i * 3.6, 9, 5.4, 2, 2.3, 2); b.add(G.box, '#6b4a2b', 0, 14, -8, 9, 11, 5); }
  else if (kind === 'paladino') { shield('#f4f7fb'); pads(GOLD); b.add(G.box, GOLD, 0, 13, 4.6, 7, 6, 1.6); }
  else if (kind === 'campione') { shield(GOLD); pads(GOLD); b.add(G.box, '#d9303e', 0, 11, -8, 11, 14, 1.6); b.add(G.cone, GOLD, 7.5, 24, 5, 2, 11, 2); }
  else if (kind === 'titano') { pads('#5d6775'); for (const s of [-1, 1]) b.add(G.cone, '#f4f7fb', s * 8, 20, 0, 1.8, 6, 1.8); b.add(G.box, '#5d6775', 0, 12, 4.8, 9, 8, 2); b.add(G.cyl, '#8a5a32', 8, 13, 5, 1, 16, 1); b.add(G.box, '#5d6775', 8, 23, 5, 7, 6, 7); }
}
function manGeo(o, skin, kind) {
  const p = COL[o], b = Builder();
  b.add(G.cyl, p[1], 0, 11.5, 0, 5.2, 9, 5.2); b.add(G.ball, p[1], 0, 15.5, 0, 5.2, 3, 5.2);
  b.add(G.cyl, DARK, 0, 8, 0, 5.4, 1.8, 5.4); b.add(G.box, p[2], 0, 12, -5.5, 7, 7, 3.5);
  for (const x of [-6, 6]) { b.add(G.cyl, p[1], x, 12.5, 1.5, 1.8, 7, 1.8, -.6); b.add(G.ball, '#ffd3a8', x, 10, 3.5, 1.9, 1.9, 1.9); }
  for (const x of [-1.8, 1.8]) b.add(G.ball, '#2b1a05', x, 20.5, 4.7, .8, 1, .6);
  b.add(G.ball, '#ffd3a8', 0, 20, 0, 5, 5, 5);
  hat(b, skin, p);
  gear(b, kind, p);
  b.add(G.box, DARK, 5, 12, 4, 2.5, 2.5, 13);
  return b.build();
}
function legGeo(o) {   // perno sull'anca: l'origine e' in cima alla gamba
  const p = COL[o], b = Builder();
  b.add(G.cyl, p[2], 0, -3, 0, 2.1, 6.5, 2.1); b.add(G.box, DARK, 0, -6.4, 1.2, 4.2, 2.6, 6);
  return b.build();
}
function tankGeo(o, kind) {
  const p = COL[o], b = Builder(), STEEL = '#8d949e';
  const big = kind === 'pesante' || kind === 'mammut', w = big ? 11 : 9;
  for (const x of [-w, w]) b.add(G.box, DARK, x, 4, 0, 6, 8, big ? 32 : 28);
  b.add(G.box, p[1], 0, 9, 0, w * 2 - 2, 8, big ? 27 : 24);
  b.add(G.cyl, p[0], 0, 15, -2, big ? 10 : 8, big ? 9 : 7, big ? 10 : 8);
  if (kind === 'doppio' || kind === 'mammut') { for (const x of [-3.2, 3.2]) b.add(G.box, p[2], x, 15.5, 13, 3.2, 3.2, 20); }
  else b.add(G.box, p[2], 0, 15, kind === 'lampo' ? 14 : 11, kind === 'lampo' ? 2.4 : big ? 5 : 3.5, kind === 'lampo' ? 2.4 : big ? 5 : 3.5, kind === 'lampo' ? 24 : 18);
  if (kind === 'corazzato' || big) for (const x of [-w - 3, w + 3]) b.add(G.box, STEEL, x, 7.5, 0, 1.6, 7, 26);
  if (kind === 'lampo') { for (const x of [-6, 6]) b.add(G.box, '#ffd23f', x, 13.5, -5, 2, 1.4, 16); b.add(G.box, '#ffd23f', 0, 14, -13, 16, 1.6, 4); }
  if (kind === 'pesante') { b.add(G.dome, STEEL, 0, 19, -2, 6, 5, 6); b.add(G.box, STEEL, 0, 8, 14.5, 20, 6, 3); }
  if (kind === 'mammut') {
    b.add(G.dome, GOLD, 0, 19, -2, 7, 6, 7);
    for (const x of [-8, 8]) b.add(G.cone, '#fff3d6', x, 8, 18, 2.4, 11, 2.4, Math.PI / 2);
    for (const x of [-w - 3, w + 3]) for (const z of [-9, 0, 9]) b.add(G.ball, GOLD, x + Math.sign(x), 8, z, 1.6, 1.6, 1.6);
  }
  return b.build();
}

/* ---- ambiente ---- */
function tree(b, x, z, s, snow, leaf) {
  b.add(G.cyl, '#8a5a32', x, 4 * s, z, 2.6 * s, 8 * s, 2.6 * s);
  b.add(G.cone, leaf ? leaf[0] : '#2f8a47', x, 14 * s, z, 11 * s, 17 * s, 11 * s);
  b.add(G.cone, snow ? '#f4fbff' : leaf ? leaf[1] : '#3da655', x, 23 * s, z, 8 * s, 14 * s, 8 * s);
}
function cactus(b, x, z, s) {
  b.add(G.cyl, '#4f9b57', x, 13 * s, z, 4 * s, 26 * s, 4 * s); b.add(G.dome, '#4f9b57', x, 26 * s, z, 4 * s, 4 * s, 4 * s);
  for (const d of [-1, 1]) { b.add(G.box, '#4f9b57', x + d * 6 * s, 12 * s, z, 8 * s, 4 * s, 4 * s); b.add(G.cyl, '#4f9b57', x + d * 9 * s, 17 * s, z, 2.4 * s, 12 * s, 2.4 * s); }
}
function rand(seed) { let a = seed; return () => (a = (a * 16807) % 2147483647) / 2147483647; }
function environment(theme, walls) {
  const th = THEME[theme], b = Builder(), r = rand(1234), group = new THREE.Group();
  b.add(G.box, th.g, 0, -12, 0, 2200, 20, 2600);
  for (let i = 0; i < 150; i++) b.add(G.cyl, th.g2, (r() - .5) * 850, -2 - r() * .4, (r() - .5) * (FH - 80), 12 + r() * 34, .5, 8 + r() * 18);
  for (const s of [-1, 1]) {           // le due sponde in alto e in basso
    const edge = s < 0 ? -FH / 2 + 30 : FH / 2 - 22;
    b.add(G.box, th.edge, 0, -1.5, edge + s * 600, 2400, 2, 1200);
    for (let x = -640; x <= 640; x += 30) b.add(G.cyl, th.edge, x, -1.4, edge + Math.sin(x / 47) * 7, 24, 2.2, 14);
    for (let i = 0; i < 56; i++) {
      const x = (r() - .5) * 760, z = edge + s * (26 + r() * 190), k = r();
      if (k < .45) { if (theme === 'deserto') cactus(b, x, z, .7 + r() * .6); else if (theme !== 'lava') tree(b, x, z, .8 + r() * .7, theme === 'neve', th.leaf); else b.add(G.rock, th.rock, x, 6, z, 10 + r() * 12, 9 + r() * 14, 10 + r() * 12, r(), r(), 0); }
      else if (k < .6) { b.add(G.box, '#c07a3c', x, 9, z, 18, 18, 18, 0, r(), 0); b.add(G.box, '#e09a55', x, 18.5, z, 13, 1.5, 13); }
      else if (k < .72) { b.add(G.tyre, '#2c3038', x, 4, z, 9, 9, 9, Math.PI / 2, 0, 0); b.add(G.tyre, '#2c3038', x, 11, z, 9, 9, 9, Math.PI / 2, 0, 0); }
      else if (k < .84) { b.add(G.cyl, '#7d8794', x, 10, z, 8, 20, 8); b.add(G.cyl, '#a9b2bd', x, 20.5, z, 8.5, 1.5, 8.5); }
      else b.add(G.rock, th.rock, x + s * 8, 5, z + s * 60, 26 + r() * 30, 20 + r() * 26, 22 + r() * 20, 0, r() * 3, 0);
    }
  }
  for (const w of walls) {             // ostacoli: filari di alberi (o rocce)
    const n = Math.max(2, Math.round((w.x2 - w.x) / 15));
    for (let i = 0; i <= n; i++) {
      const x = X(w.x + (w.x2 - w.x) * i / n), z = Z(w.y);
      if (theme === 'lava') b.add(G.rock, '#8b7d93', x, 7, z, 10, 11, 9, i, i * 2, 0);
      else if (theme === 'deserto') cactus(b, x, z, .75);
      else tree(b, x, z, .95, theme === 'neve', th.leaf);
    }
  }
  group.add(mesh(b));
  return group;
}

/* ciuffi, fiori e sassi sul campo, lontani da torri e mine */
function decor(theme, g) {
  const b = Builder(), r = rand(977 + g.towers.length * 31), th = THEME[theme];
  const tuft = { prato: '#6fb83c', neve: '#ffffff', lava: '#6b5570', deserto: '#d9ac5c', autunno: '#a98a2c', notte: '#2f574f', palude: '#5d7a3a', ciliegi: '#7fbf52' }[theme];
  const bloom = { prato: ['#ffffff', '#ffe14d'], ciliegi: ['#ff9ec4', '#ffffff'], autunno: ['#e8611a', '#ffc53d'], notte: ['#9ff5ff', '#d5b8ff'], palude: ['#d9f06a', '#ffffff'], lava: ['#ff8a1f', '#ffd23f'] }[theme];
  for (let i = 0; i < 380; i++) {
    const x = (r() - .5) * 620, z = -FH / 2 + 55 + r() * (FH - 100), k = r();
    if (g.towers.some(t => Math.hypot(X(t.x) - x, Z(t.y) - z) < 46) || g.mines.some(m => Math.hypot(X(m.x) - x, Z(m.y) - z) < 16)) continue;
    if (k < .6) for (let j = -1; j <= 1; j++) b.add(G.cone, tuft, x + j * 2.6, 2.6 - Math.abs(j), z + (j ? 1 : 0), 1.4, 6 - Math.abs(j) * 2, 1.4, 0, 0, -j * .35);
    else if (k < .82 && bloom) { const c = bloom[i % 2]; b.add(G.ball, c, x, 2, z, 2.4, 1.2, 2.4); b.add(G.ball, c, x + 5, 1.6, z + 3, 1.8, 1, 1.8); }
    else b.add(G.rock, th.rock, x, 1, z, 2 + r() * 3, 1.5 + r() * 2, 2 + r() * 3, r(), r(), 0);
  }
  return mesh(b, false);
}

/* ---- scena ---- */
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 50, 6000);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a8f9c', 2.0));
  const sun = new THREE.DirectionalLight('#fff4de', 1.5);
  sun.position.set(-260, 620, 220); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 640, bottom: -640, near: 100, far: 1900 });
  scene.add(sun);

  const units = [], mans = [], tanks = [], legs = [], MAX = 400;
  for (let o = 1; o <= 3; o++) {
    for (const [list, geo, n] of [[mans, manGeo(o), MAX], [tanks, tankGeo(o), MAX], [legs, legGeo(o), MAX * 2]]) {
      const im = new THREE.InstancedMesh(geo, MAT, n);
      im.count = 0; im.castShadow = true; im.frustumCulled = false; scene.add(im); list[o] = im; units.push(im);
    }
  }
  const mineB = Builder();
  mineB.add(G.cyl, '#2b2f36', 0, 3, 0, 8, 6, 8); mineB.add(G.dome, '#3b414b', 0, 6, 0, 6, 4, 6);
  for (let i = 0; i < 6; i++) mineB.add(G.box, '#2b2f36', Math.cos(i) * 8, 3, Math.sin(i) * 8, 4, 3, 4, 0, -i, 0);
  const mineGeo = mineB.build();
  const lampGeo = new THREE.SphereGeometry(2.8, 8, 6), lampMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b' });
  const roadGeo = new THREE.BoxGeometry(1, 1, 1), stripeGeo = new THREE.ShapeGeometry(new THREE.Shape([[-5, -3], [0, 2], [5, -3], [5, 0], [0, 5], [-5, 0]].map(v => new THREE.Vector2(v[0], v[1])))).rotateX(Math.PI / 2);
  const roadMat = COL.map(p => new THREE.MeshBasicMaterial({ color: p[0], transparent: true, opacity: .62, depthWrite: false }));
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide });
  const ringGeo = new THREE.RingGeometry(.88, 1, 48), discGeo = new THREE.CircleGeometry(1, 48);
  const flat = (geo, colorHex, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; return m; };

  let world = null, env = null, game = null, theme = 'prato';
  const roads = new Map(), towers = [], mines = [], clouds = [], lane = new WeakMap();
  let spawned = 0;

  /* colore scelto in bottega: rifa omini, carri e strade del giocatore */
  let skin = 'soldato', manSize = 1, tankSize = 1;
  function setPlayerColor(pal, look, man, tank) {
    COL[1] = pal; skin = look || 'soldato';
    manSize = man ? man.size : 1; tankSize = tank ? tank.size : 1;
    mans[1].geometry.dispose(); mans[1].geometry = manGeo(1, skin, man && man.id);
    legs[1].geometry.dispose(); legs[1].geometry = legGeo(1);
    tanks[1].geometry.dispose(); tanks[1].geometry = tankGeo(1, tank && tank.id);
    roadMat[1].color.set(pal[0]);
    for (const w of towers) w.key = '';
  }

  function load(g, themeName) {
    if (world) { scene.remove(world); world.traverse(o => { if (o.isMesh && o.geometry !== roadGeo && o.geometry !== stripeGeo && o.geometry !== ringGeo && o.geometry !== discGeo && o.geometry !== mineGeo && o.geometry !== lampGeo) o.geometry.dispose(); }); }
    game = g; theme = themeName;
    world = new THREE.Group(); scene.add(world);
    scene.background = new THREE.Color(THEME[theme].g);
    env = environment(theme, g.walls); world.add(env); world.add(decor(theme, g));
    clouds.length = 0;
    for (let i = 0; i < 3; i++) { const c = flat(discGeo, '#10202f', .07); c.scale.set(90 + i * 25, 45 + i * 12, 1); c.position.set(-300 + i * 260, 2.4, -200 + i * 200); world.add(c); clouds.push(c); }
    roads.clear(); towers.length = 0; mines.length = 0;
    for (const t of g.towers) {
      const holder = new THREE.Group(); holder.position.set(X(t.x), 0, Z(t.y)); world.add(holder);
      const smoke = [];
      if (t.type === 'f') for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(G.ball, new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true })); holder.add(s); smoke.push(s); }
      towers.push({ t, holder, smoke, key: '', model: null, gun: null, range: null, pop: 1 });
    }
    for (const m of g.mines) {
      const node = new THREE.Group(); node.position.set(X(m.x), 0, Z(m.y));
      const body = new THREE.Mesh(mineGeo, MAT); body.castShadow = true;
      const lamp = new THREE.Mesh(lampGeo, lampMat); lamp.position.y = 11;
      node.add(body, lamp); world.add(node); mines.push({ m, node, lamp });
    }
    units.forEach(u => u.count = 0);
  }

  function syncTower(w, time, tier) {
    const t = w.t, level = tier(t), key = t.o + t.type + level;
    if (key !== w.key) {
      if (w.model) { w.holder.remove(w.model); w.model.traverse(o => o.geometry && o.geometry.dispose()); }
      if (w.gun) { w.holder.remove(w.gun); w.gun.geometry.dispose(); w.gun = null; }
      if (w.range) { w.holder.remove(w.range); w.range = null; }
      w.model = towerModel(t.o, t.type, level); w.holder.add(w.model);
      if (t.type === 'a') {
        const b = Builder();
        b.add(G.ball, DARK, 0, 0, 0, 11, 9, 11); b.add(G.cyl, DARK, 0, 1, 15, 4.5, 26, 4.5, Math.PI / 2, 0, 0); b.add(G.cyl, '#20242a', 0, 1, 28, 5.5, 4, 5.5, Math.PI / 2, 0, 0);
        w.gun = mesh(b); w.gun.position.y = 46; w.holder.add(w.gun);
        if (t.o) {
          w.range = new THREE.Group();
          const d = flat(discGeo, '#ffffff', .14), r = flat(ringGeo, COL[t.o][0], .9);
          d.scale.set(120, 120, 1); r.scale.set(123, 123, 1); d.position.y = .6; r.position.y = .9; w.range.add(d, r); w.holder.add(w.range);
        }
      }
      if (w.key) w.pop = 0;
      w.key = key;
    }
    w.pop = Math.min(1, w.pop + .07);
    const bounce = 1 + Math.sin(w.pop * Math.PI) * .22 + (t.flash > 0 ? t.flash * .35 : 0);
    w.model.scale.set(bounce * .9, .9 / Math.sqrt(bounce), bounce * .9);
    const flag = w.model.userData.flag;
    if (flag) flag.rotation.y = Math.sin(time * 3.2 + t.id) * .45 + Math.sin(time * 7 + t.id) * .1;
    if (w.gun) w.gun.rotation.y = w.aim !== undefined ? w.aim : time * .6;
    w.smoke.forEach((s, i) => {
      const k = (time * .6 + i / 3) % 1;
      s.position.set(14 + k * 12, 80 + k * 34, -11); s.scale.setScalar(4 + k * 8); s.material.opacity = .75 * (1 - k); s.visible = t.o > 0;
    });
  }

  function syncRoads(time, dt) {
    const alive = new Set(game.links);
    for (const [l, r] of roads) if (!alive.has(l)) { world.remove(r.node); roads.delete(l); }
    for (const l of game.links) {
      const A = game.towers[l.a], B = game.towers[l.b];
      let r = roads.get(l);
      if (!r) {
        const node = new THREE.Group(), base = new THREE.Mesh(roadGeo, roadMat[A.o]), stripes = [];
        node.add(base); world.add(node);
        r = { node, base, stripes, grow: 0 }; roads.set(l, r);
      }
      r.grow = Math.min(1, r.grow + dt * 4);
      const back = game.hasLink(l.b, l.a), dx = B.x - A.x, dz = B.y - A.y, len = Math.hypot(dx, dz);
      const L = len * (back ? .5 : 1) * r.grow;
      r.node.position.set(X(A.x), 0, Z(A.y)); r.node.rotation.y = Math.atan2(dx, dz);
      r.base.material = roadMat[A.o];
      r.base.scale.set(17, 1.6, Math.max(1, L)); r.base.position.set(0, 1.6 + l.a * .01, L / 2);
      const n = Math.floor(L / 20);
      while (r.stripes.length < n) { const s = new THREE.Mesh(stripeGeo, stripeMat); r.node.add(s); r.stripes.push(s); }
      r.stripes.forEach((s, i) => { s.visible = i < n; s.position.set(0, 3, (i * 20 + time * 30) % Math.max(20, n * 20)); });
    }
  }

  const body = new THREE.Object3D(), leg = new THREE.Object3D(), M = new THREE.Matrix4();
  function syncUnits() {
    units.forEach(u => u.count = 0);
    for (const u of game.units) {
      const A = game.towers[u.a], B = game.towers[u.b], p = game.pos(u), im = (u.tank ? tanks : mans)[u.o];
      if (im.count >= MAX) continue;
      if (!lane.has(u)) lane.set(u, (spawned++ % 2 ? 1 : -1) * 1.6);
      const dx = B.x - A.x, dz = B.y - A.y, len = Math.hypot(dx, dz) || 1;
      // ognuno tiene la destra, con un piccolo scarto; escono ed entrano dalle torri in modo morbido
      const off = u.tank ? 2 : 3 + lane.get(u), grow = Math.max(0, Math.min(1, (u.d - 8) / 22, (len - u.d - 6) / 18));
      const phase = u.d * .42, bob = u.tank ? 0 : (1 - Math.cos(phase * 2)) * .8;
      const kind = u.o !== 1 ? 1 : u.tank ? tankSize : manSize;
      const size = (u.tank ? .7 + .3 * u.hp / u.max : 1.12) * kind * (.35 + .65 * grow);
      body.position.set(X(p.x) - dz / len * off, 1.5 + bob, Z(p.y) + dx / len * off);
      body.rotation.set(u.tank ? 0 : .1, Math.atan2(dx, dz), u.tank ? 0 : Math.sin(phase) * .06, 'YXZ');
      body.scale.setScalar(size); body.updateMatrix();
      im.setMatrixAt(im.count++, body.matrix);
      if (u.tank) continue;
      const L = legs[u.o];
      for (const side of [-1, 1]) {
        leg.position.set(side * 2.8, 7.4, 0); leg.rotation.set(Math.sin(phase) * .75 * side, 0, 0); leg.updateMatrix();
        L.setMatrixAt(L.count++, M.multiplyMatrices(body.matrix, leg.matrix));
      }
    }
    units.forEach(u => u.instanceMatrix.needsUpdate = true);
  }

  /* particelle per scoppi, conquiste e spari */
  const parts = [], partMat = new Map();
  const mat = c => { if (!partMat.has(c)) partMat.set(c, new THREE.MeshBasicMaterial({ color: c })); return partMat.get(c); };
  function burst(x, y, c, n, h) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(G.box, mat(c)); m.position.set(X(x), h || 14, Z(y)); m.scale.setScalar(2.5 + Math.random() * 3.5);
      scene.add(m); parts.push({ m, v: [(Math.random() - .5) * 130, 50 + Math.random() * 110, (Math.random() - .5) * 130], t: 0, life: .65 });
    }
  }
  function ring(x, y, c) {
    const m = flat(ringGeo, c, 1); m.position.set(X(x), 4, Z(y)); scene.add(m);
    parts.push({ m, ring: true, t: 0, life: .6 });
  }
  function shot(x, y, x2, y2) {
    const m = new THREE.Mesh(G.ball, mat('#ffe14d')); m.scale.setScalar(5); scene.add(m);
    parts.push({ m, from: new THREE.Vector3(X(x), 48, Z(y)), to: new THREE.Vector3(X(x2), 12, Z(y2)), t: 0, life: .16 });
    for (const w of towers) if (w.t.x === x && w.t.y === y) w.aim = Math.atan2(x2 - x, y2 - y);
  }
  function syncParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) { scene.remove(p.m); if (p.ring) p.m.material.dispose(); parts.splice(i, 1); continue; }
      if (p.ring) { p.m.scale.set(30 + k * 45, 30 + k * 45, 1); p.m.material.opacity = 1 - k; }
      else if (p.from) p.m.position.lerpVectors(p.from, p.to, k);
      else { p.v[1] -= 320 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt; }
    }
  }

  /* inquadratura: tutto il campo deve stare tra top e bottom (pixel) */
  let vw = 1, vh = 1, ratio = 2, frames = 0, spent = 0;
  const v = new THREE.Vector3();
  function project(x, y, h) {
    v.set(X(x), h || 0, Z(y)).project(cam);
    return { x: (v.x + 1) / 2 * vw, y: (1 - v.y) / 2 * vh };
  }
  function resize(w, h, dpr, top) {
    vw = w; vh = h;
    renderer.setPixelRatio(Math.min(ratio, dpr)); renderer.setSize(w, h);
    cam.aspect = w / h; cam.clearViewOffset();
    const elev = 47 * Math.PI / 180;
    const pts = [[28, 100, 80], [FW - 28, 100, 80], [28, FH - 80, 0], [FW - 28, FH - 80, 0]];
    let lo = 500, hi = 5000, box;
    for (let i = 0; i < 28; i++) {
      const d = (lo + hi) / 2;
      cam.position.set(0, Math.sin(elev) * d, Math.cos(elev) * d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const q = pts.map(p => project(p[0], p[1], p[2]));
      box = { x0: Math.min(...q.map(p => p.x)), x1: Math.max(...q.map(p => p.x)), y0: Math.min(...q.map(p => p.y)), y1: Math.max(...q.map(p => p.y)) };
      if (box.x1 - box.x0 > w || box.y1 - box.y0 > h - top - 16) lo = d; else hi = d;
    }
    cam.setViewOffset(w, h, 0, (box.y0 + box.y1) / 2 - (top + h - 16) / 2, w, h);
    cam.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function unproject(px, py) {
    ray.setFromCamera(new THREE.Vector2(px / vw * 2 - 1, 1 - py / vh * 2), cam);
    ray.ray.intersectPlane(ground, hit);
    return { x: hit.x + FW / 2, y: hit.z + FH / 2 };
  }
  function render(dt, time, tier) {
    if (!game) return;
    for (const w of towers) syncTower(w, time, tier);
    for (const q of mines) { q.node.visible = !q.m.dead; q.lamp.visible = Math.sin(time * 6 + q.m.x) > -.2; }
    syncRoads(time, dt); syncUnits(); syncParts(dt); adapt(dt);
    clouds.forEach((c, i) => { c.position.x = ((time * (9 + i * 3) + i * 260) % 760) - 380; });
    renderer.render(scene, cam);
  }
  /* se il telefono fatica, abbassa un poco la risoluzione e infine le ombre */
  function adapt(dt) {
    if (dt <= 0) return;
    spent += dt; if (++frames < 100) return;
    const slow = spent / frames > 1 / 48; frames = 0; spent = 0;
    if (!slow) return;
    if (ratio > 1.25) { ratio = ratio > 1.5 ? 1.5 : 1.25; renderer.setPixelRatio(Math.min(ratio, window.devicePixelRatio || 1)); renderer.setSize(vw, vh); }
    else if (sun.castShadow) sun.castShadow = false;
  }
  const height = i => towers[i].model ? towers[i].model.userData.h : 60;
  return { setPlayerColor, load, render, resize, project, unproject, burst, ring, shot, height };
}
