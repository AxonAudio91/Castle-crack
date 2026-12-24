/* Castle Crack - scena 3D (three.js). Licenza MIT. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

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
      let y0 = 1e9, y1 = -1e9;
      for (let i = 1; i < p.length; i += 3) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
      for (let i = 0; i < p.length; i += 3) {   // ogni pezzo e' un po' piu' scuro in basso
        const k = .8 + .26 * (y1 > y0 ? (p[i + 1] - y0) / (y1 - y0) : 1);
        pos.push(p[i], p[i + 1], p[i + 2]); nor.push(q[i], q[i + 1], q[i + 2]); col.push(color.r * k, color.g * k, color.b * k);
      }
      n.dispose();
    },
    build() {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      b.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      // normali medie per punto: servono al contorno, cosi' non si apre sugli spigoli
      const sum = new Map(), keys = [];
      for (let i = 0; i < pos.length; i += 3) {
        const key = Math.round(pos[i] * 20) + ',' + Math.round(pos[i + 1] * 20) + ',' + Math.round(pos[i + 2] * 20);
        keys.push(key);
        const a = sum.get(key) || [0, 0, 0]; a[0] += nor[i]; a[1] += nor[i + 1]; a[2] += nor[i + 2]; sum.set(key, a);
      }
      const on = [];
      for (const key of keys) { const a = sum.get(key), l = Math.hypot(a[0], a[1], a[2]) || 1; on.push(a[0] / l, a[1] / l, a[2] / l); }
      b.setAttribute('onormal', new THREE.Float32BufferAttribute(on, 3));
      return b;
    }
  };
}
const MAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: '#2a2a2a' });
function mesh(b, cast) { const m = new THREE.Mesh(b.build(), MAT); m.castShadow = cast !== false; m.receiveShadow = true; return m; }
/* contorno scuro (guscio rovesciato), come nei giochi a cartoni */
function outlineMat(thick) {
  const m = new THREE.MeshBasicMaterial({ color: '#1c2433', side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 onormal;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += onormal * ' + thick.toFixed(2) + ';');
  };
  m.customProgramCacheKey = () => 'contorno' + thick;
  return m;
}
const LINE = outlineMat(.9), LINE_UNIT = outlineMat(.42);
const lines = [];
function outlined(m) { const o = new THREE.Mesh(m.geometry, LINE); o.userData.line = true; m.add(o); return m; }

/* ---- forme arrotondate ---- */
const boxes = new Map();
function rbox(w, h, d, r) {
  const key = [w, h, d, r].join();
  if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)));
  return boxes.get(key);
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(v => new THREE.Vector2(v[0], v[1])), seg || 24);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 10);
const ARCH = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);

/* ---- modelli ---- */
const GOLD = '#ffd23f';
const STONE = '#f1ebdf', STONE2 = '#cfc6b4', DARK = '#3d434d';
const WOOD = '#8a5a34', WOOD2 = '#6b4226', NIGHT = '#2b3242', GLOW = '#ffdf8a';
/* apertura ad arco, rivolta verso l'angolo a */
function arch(b, a, r, y, w, h, fill) {
  const s = Math.sin(a), c = Math.cos(a), at = d => [s * (r + d), c * (r + d)];
  let [x, z] = at(0);
  b.add(G.box, STONE2, x, y + h / 2, z, w + 3, h, 2.4, 0, a, 0); b.add(ARCH, STONE2, x, y + h, z, w / 2 + 1.5, w / 2 + 1.5, 2.4, 0, a, 0);
  [x, z] = at(.8);
  b.add(G.box, fill, x, y + h / 2, z, w, h, 1.8, 0, a, 0); b.add(ARCH, fill, x, y + h, z, w / 2, w / 2, 1.8, 0, a, 0);
  [x, z] = at(1.6);
  b.add(rbox(w + 5, 2, 3, .8), STONE, x, y, z, 1, 1, 1, 0, a, 0);
}
function merlons(b, r, y, n, c) {
  for (let i = 0; i < n; i++) { const a = (i + .5) * Math.PI * 2 / n; b.add(rbox(7, 8, 5, 1.4), c, Math.sin(a) * r, y + 3.5, Math.cos(a) * r, 1, 1, 1, 0, a, 0); }
}
function towerModel(o, type, level) {
  const p = COL[o], b = Builder();
  let h;
  // basamento di pietra con bordo colorato
  b.add(lathe([[0, 0], [36, 0], [36, 3], [33, 5.5], [0, 5.5]], 12), STONE2, 0, 0, 0, 1, 1, 1);
  b.add(lathe([[0, 5], [31, 5], [31, 7.5], [29, 8.5], [0, 8.5]], 12), p[1], 0, 0, 0, 1, 1, 1);
  if (type === 'f') {
    b.add(rbox(48, 28, 40, 3), STONE, 0, 21, 0, 1, 1, 1);
    for (const x of [-24, 24]) for (const z of [-20, 20]) b.add(rbox(8, 32, 8, 2), STONE2, x, 23, z, 1, 1, 1);
    // tetto a falde
    b.add(rbox(54, 4, 46, 1.6), p[2], 0, 36.5, 0, 1, 1, 1);
    const roof = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
    b.add(roof, p[0], 0, 43, 0, 50, 13, 24); b.add(rbox(52, 3, 4, 1.2), p[2], 0, 56, 0, 1, 1, 1);
    arch(b, 0, 20, 7, 19, 12, WOOD);
    for (const x of [-17, 17]) b.add(rbox(8, 9, 2, 1), GLOW, x, 24, 20.4, 1, 1, 1);
    b.add(G.tyre, GOLD, 0, 33, 21.5, 3.6, 3.6, 2.2);
    for (const dx of [7, 19]) {
      b.add(lathe([[0, 0], [5.6, 0], [4.6, 34], [0, 34]], 14), '#a4503c', dx, 38, -13, 1, 1, 1);
      b.add(G.cyl, STONE, dx, 72, -13, 6, 4, 6); b.add(G.cyl, NIGHT, dx, 74.2, -13, 3.8, 1, 3.8);
    }
    h = 68;
  } else if (type === 'a') {
    b.add(lathe([[0, 8], [27, 8], [22, 17], [21, 30], [26, 34], [0, 34]], 16), STONE, 0, 0, 0, 1, 1, 1);
    b.add(lathe([[0, 34], [28, 34], [28, 39], [0, 39]], 16), p[1], 0, 0, 0, 1, 1, 1);
    merlons(b, 24.5, 38, 9, STONE);
    for (let i = 0; i < 4; i++) arch(b, i * Math.PI / 2 + Math.PI / 4, 20.5, 15, 7, 7, NIGHT);
    h = 54;
  } else {
    let y = 8;
    for (let i = 0; i < level; i++) {
      const r = 22 - i * 2;
      b.add(lathe([[0, 0], [r + 2.5, 0], [r + .5, 4], [r - .5, 21], [r + 1.5, 24], [0, 24]]), STONE, 0, y, 0, 1, 1, 1);
      // qualche blocco di pietra in rilievo
      for (let k = 0; k < 7; k++) { const a = k * 2.39 + i, hh = 5 + (k * 7) % 15; b.add(rbox(6, 3.2, 2, .9), STONE2, Math.sin(a) * (r + .1), y + hh, Math.cos(a) * (r + .1), 1, 1, 1, 0, a, 0); }
      if (i === 0) arch(b, 0, r - .4, y, 10, 11, WOOD);
      for (const a of i === 0 ? [-.95, .95] : [-.6, .6]) arch(b, a, r - 1, y + 8, 5, 6, i % 2 ? GLOW : NIGHT);
      b.add(lathe([[0, 23], [r + 4, 23], [r + 5.5, 25], [r + 5.5, 29], [r + 3.5, 30.5], [0, 30.5]]), p[1], 0, y, 0, 1, 1, 1);
      b.add(G.cyl, p[0], 0, y + 30.8, 0, r + 2.6, 1.2, r + 2.6);
      y += 29;
    }
    const r = 22 - level * 2 + 2;
    merlons(b, r + 3, y + 1, 10, STONE);
    b.add(G.cyl, STONE2, 0, y + 5, 0, r - 2.5, 8, r - 2.5);
    // tetto a cono con la punta curva
    b.add(lathe([[0, 0], [r + 1.5, 0], [r + 2, 2], [r - 3, 6], [r * .48, 15], [r * .2, 24], [0, 30]]), p[0], 0, y + 8, 0, 1, 1, 1);
    b.add(G.cyl, p[2], 0, y + 9.2, 0, r + 1.4, 1.8, r + 1.4);
    b.add(G.cyl, WOOD2, 0, y + 42, 0, 1, 12, 1);
    b.add(G.ball, GOLD, 0, y + 37.5, 0, 2.6, 2.6, 2.6); b.add(G.ball, GOLD, 0, y + 48.5, 0, 1.8, 1.8, 1.8);
    h = y + 34;
  }
  const m = outlined(mesh(b)); m.userData.h = h + 12;
  if (type === 't') {   // bandiera a coda di rondine
    const f = Builder();
    const cloth = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [17, 0], [12, 5], [17, 10], [0, 10]].map(v => new THREE.Vector2(v[0], v[1]))), { depth: 1.2, bevelEnabled: false });
    f.add(cloth, p[0], 1, -5, -.6, 1, 1, 1); f.add(G.ball, '#ffffff', 7, 0, 0, 2.2, 2.2, 1.2);
    const flag = outlined(mesh(f)); flag.position.y = h + 8; m.add(flag); m.userData.flag = flag;
  }
  return m;
}
/* copricapi delle skin (solo per i tuoi omini) */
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
  else if (kind === 'titano') { pads('#e3e8f0'); for (const s of [-1, 1]) b.add(G.cone, '#f4f7fb', s * 8, 20, 0, 1.8, 6, 1.8); b.add(G.box, '#e3e8f0', 0, 12, 4.8, 8, 7, 2); b.add(G.cyl, '#8a5a32', 8, 13, 5, 1, 16, 1); b.add(rbox(6.5, 5.5, 6.5, 1.4), '#aeb8c6', 8, 23, 5, 1, 1, 1); }
}
const SKIN = '#ffd3a8', STEEL = '#dfe5ee';
function manGeo(o, skin, kind) {
  const p = COL[o], b = Builder();
  // tunica, cintura, fibbia
  b.add(lathe([[0, 6.6], [6, 6.8], [5.2, 9.5], [4.7, 12.5], [4.3, 15], [2.6, 16.4], [0, 16.6]], 12), p[1], 0, 0, 0, 1, 1, 1);
  b.add(G.cyl, WOOD2, 0, 9.6, 0, 5.35, 1.7, 5.35); b.add(rbox(3, 2.4, 1.2, .5), GOLD, 0, 9.6, 5.3, 1, 1, 1);
  b.add(rbox(5, 4.6, 1.2, .6), p[0], 0, 13, 4.3, 1, 1, 1);
  for (const x of [-6, 6]) {   // spalle, braccia, mani
    b.add(G.ball, p[0], x * .9, 14.6, 0, 2.5, 2.2, 2.5);
    b.add(capsule(1.6, 4), p[1], x, 12.4, 1.3, 1, 1, 1, -.6);
    b.add(G.ball, SKIN, x, 9.9, 3.3, 1.9, 1.9, 1.9);
  }
  // testa con occhi e guance
  b.add(G.ball, SKIN, 0, 20.3, 0, 5.4, 5.2, 5.2);
  for (const x of [-1.9, 1.9]) { b.add(G.ball, '#ffffff', x, 20.6, 4.5, 1.35, 1.6, .9); b.add(G.ball, '#2b1a05', x, 20.5, 5.2, .75, .95, .5); b.add(G.ball, '#ff9c8a', x * 1.8, 18.6, 4, .9, .7, .6); }
  if (skin === 'soldato') {   // elmo con cimiero
    b.add(lathe([[0, 6.8], [4.2, 5.6], [6, 3], [6.3, 0], [0, 0]], 14), p[0], 0, 21.6, -.3, 1, 1, 1);
    b.add(G.cyl, STEEL, 0, 22, -.3, 6.7, 1.3, 6.7);
    b.add(rbox(1.6, 4.5, 8, .7), p[2], 0, 28.6, -.8, 1, 1, 1); b.add(G.ball, GOLD, 0, 28.6, 0, 1.3, 1.3, 1.3);
  } else hat(b, skin, p);
  gear(b, kind, p);
  if (kind !== 'lanciere' && kind !== 'titano') {   // spada
    b.add(G.cyl, WOOD2, 6, 9.6, 4.6, .8, 3, .8, .5); b.add(rbox(4.6, 1.1, 1.4, .4), GOLD, 6, 11.3, 5.5, 1, 1, 1, .5);
    b.add(rbox(1.7, 10, .8, .3), STEEL, 6, 16.2, 8.1, 1, 1, 1, .5); b.add(G.cone, STEEL, 6, 21.7, 11.1, .85, 2.4, .5, .5);
  }
  return b.build();
}
function legGeo(o) {   // perno sull'anca: l'origine e' in cima alla gamba
  const p = COL[o], b = Builder();
  b.add(capsule(2, 3), p[2], 0, -2.6, 0, 1, 1, 1); b.add(rbox(4.6, 3, 6.6, 1.3), '#4a3527', 0, -6.2, 1.2, 1, 1, 1);
  return b.build();
}
/* ---- carri armati ---- */
function tankGeo(o, kind) {
  const p = COL[o], b = Builder(), TRACK = '#3a404c', HUB = '#b9c2cf';
  const big = kind === 'pesante' || kind === 'mammut', w = big ? 11 : 9.5, len = big ? 32 : 28;
  for (const x of [-w, w]) {   // cingoli con ruote
    b.add(rbox(6.4, 9, len, 4.4), TRACK, x, 4.6, 0, 1, 1, 1);
    for (let i = 0; i < 4; i++) {
      const z = -len / 2 + 4.6 + i * (len - 9.2) / 3, side = x + Math.sign(x) * 3.4;
      b.add(G.cyl, HUB, side, 4.4, z, 2.9, .9, 2.9, 0, 0, Math.PI / 2); b.add(G.ball, p[2], side + Math.sign(x) * .5, 4.4, z, 1.1, 1.1, 1.1);
    }
    b.add(rbox(7.6, 1.8, len - 3, .8), p[2], x, 9.6, 0, 1, 1, 1);
  }
  b.add(rbox(w * 2 - 3, 7, len - 3, 2.6), p[1], 0, 10, 0, 1, 1, 1);
  b.add(rbox(w * 2 - 5, 3, 8, 1.2), p[0], 0, 12.8, len / 2 - 6, 1, 1, 1, .32);
  for (const x of [-4.5, 4.5]) b.add(G.ball, GLOW, x, 10.5, len / 2 - 1.2, 1.5, 1.5, 1);
  const r = big ? 10 : 8.4;
  b.add(lathe([[0, 0], [r + .6, 0], [r + .2, 2.2], [r - 1.4, 5.8], [r * .5, 7.6], [0, 8]], 16), p[0], 0, 13, -2, 1, 1, 1);
  b.add(G.cyl, p[2], 0, 13.6, -2, r + 1, 1.4, r + 1);
  b.add(G.cyl, p[1], 2.5, 21.2, -4, 3, 1.4, 3); b.add(G.ball, GOLD, 2.5, 22.1, -4, 1, .7, 1);
  b.add(G.cyl, WOOD2, -4.5, 24, -7, .35, 9, .35); b.add(G.ball, '#ff5a5a', -4.5, 28.6, -7, .9, .9, .9);
  const barrel = (x, l, rad) => {
    b.add(G.ball, p[2], x, 16.6, r - 3.4, rad + 1.6, rad + 1.4, rad + 1.2);
    b.add(G.cyl, TRACK, x, 16.6, r - 3 + l / 2, rad, l, rad, Math.PI / 2);
    b.add(G.cyl, p[2], x, 16.6, r - 2.6 + l, rad + .8, 3.2, rad + .8, Math.PI / 2);
  };
  if (kind === 'doppio' || kind === 'mammut') { barrel(-3.4, 17, 1.6); barrel(3.4, 17, 1.6); }
  else barrel(0, kind === 'lampo' ? 22 : 16, kind === 'lampo' ? 1.3 : big ? 2.6 : 1.9);
  if (kind === 'corazzato' || big) for (const x of [-w - 3.8, w + 3.8]) for (const z of [-len / 3.2, 0, len / 3.2]) b.add(rbox(1.8, 6.5, len / 3.6, .7), '#9aa5b5', x, 8.2, z, 1, 1, 1);
  if (kind === 'lampo') { for (const x of [-6, 6]) b.add(rbox(2, 1.2, 16, .5), GOLD, x, 13.9, -5, 1, 1, 1); b.add(rbox(17, 1.6, 4.5, .7), GOLD, 0, 18, -len / 2 + 1, 1, 1, 1); for (const x of [-6, 6]) b.add(G.box, TRACK, x, 15, -len / 2 + 1, 1.2, 5, 2); }
  if (kind === 'pesante') { b.add(G.dome, '#9aa5b5', 0, 20.4, -1, 4.5, 3.5, 4.5); b.add(rbox(21, 6, 3.5, 1.2), '#9aa5b5', 0, 7.5, len / 2 + .5, 1, 1, 1); }
  if (kind === 'mammut') {
    b.add(G.dome, GOLD, 0, 20.4, -1, 5.6, 4.6, 5.6); b.add(G.cone, GOLD, 0, 27, -1, 1.6, 5, 1.6);
    for (const x of [-7.5, 7.5]) b.add(G.cone, '#fff3d6', x, 8, len / 2 + 5, 2.4, 11, 2.4, Math.PI / 2);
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
      const edge = new THREE.InstancedMesh(geo, LINE_UNIT, n);
      edge.instanceMatrix = im.instanceMatrix; edge.count = 0; edge.frustumCulled = false; scene.add(edge); lines.push([edge, im]); im.userData.edge = edge;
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
  let spawned = 0, edgesOn = true;

  /* colore scelto in bottega: rifa omini, carri e strade del giocatore */
  let skin = 'soldato', manSize = 1, tankSize = 1;
  function setPlayerColor(pal, look, man, tank) {
    COL[1] = pal; skin = look || 'soldato';
    manSize = man ? man.size : 1; tankSize = tank ? tank.size : 1;
    mans[1].geometry.dispose(); mans[1].geometry = manGeo(1, skin, man && man.id);
    legs[1].geometry.dispose(); legs[1].geometry = legGeo(1);
    tanks[1].geometry.dispose(); tanks[1].geometry = tankGeo(1, tank && tank.id);
    for (const [edge, im] of lines) edge.geometry = im.geometry;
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
    for (const [edge] of lines) edge.count = 0;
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
        b.add(G.ball, '#4a5261', 0, 0, 0, 11, 9.5, 11); b.add(G.cyl, '#3a404c', 0, 1, 15, 4.6, 26, 4.6, Math.PI / 2, 0, 0);
        for (const z of [11, 27]) b.add(G.cyl, z > 20 ? GOLD : '#8d96a6', 0, 1, z, 5.8, 3.4, 5.8, Math.PI / 2, 0, 0);
        for (const x of [-11, 11]) { b.add(G.cyl, WOOD, x, -4, -1, 6.5, 2.4, 6.5, 0, 0, Math.PI / 2); b.add(G.ball, GOLD, x * 1.12, -4, -1, 1.8, 1.8, 1.8); }
        w.gun = outlined(mesh(b)); w.gun.position.y = 46; w.holder.add(w.gun);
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
      const size = (u.tank ? .7 + .3 * u.hp / u.max : 1.2) * kind * (.35 + .65 * grow);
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
    for (const [edge, im] of lines) edge.count = edgesOn ? im.count : 0;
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
    else if (edgesOn) edgesOn = false;
    else if (sun.castShadow) sun.castShadow = false;
  }
  const height = i => towers[i].model ? towers[i].model.userData.h : 60;
  return { setPlayerColor, load, render, resize, project, unproject, burst, ring, shot, height };
}
