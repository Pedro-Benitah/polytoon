// Kit 3D poligonal — núcleo (three.js r150+; testado no r187).
// Estilo: low-poly facetado (normal por face, ±5% de tom por face na cor do vértice), cores chapadas sem textura e
// contorno escuro por casco invertido em cada peça fechada. Sem texturas: o GLB abre igual em three.js, Blender,
// Godot e Unity. Tudo é montado como "malha mínima" { P: Vector3[], T: [a, b, c][] } e só no fim vira BufferGeometry.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export function criarRng(semente = 1) { let s = semente >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ======================================================================== malha mínima
export function juntar(...ms) { const out = { P: [], T: [] }; for (const m of ms.flat().filter(Boolean)) { const o = out.P.length; out.P.push(...m.P); for (const t of m.T) out.T.push([t[0] + o, t[1] + o, t[2] + o]); } return out; }
export function clonar(m) { return { ...m, P: m.P.map((p) => p.clone()), T: m.T.map((t) => [...t]) }; }
export function aplicarM(m, M) { for (const p of m.P) p.applyMatrix4(M); if (M.determinant() < 0) m.T = m.T.map(([a, b, c]) => [a, c, b]); return m; }
export function volume(m) { let v = 0; for (const [a, b, c] of m.T) v += m.P[a].dot(m.P[b].clone().cross(m.P[c])); return v / 6; }
export function orientarFora(m) { if (volume(m) < 0) m.T = m.T.map(([a, b, c]) => [a, c, b]); return m; }
// BufferGeometry → malha mínima (vértices soldados por posição; triângulos degenerados descartados).
export function deGeo(geo) {
  const g = geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
  const s = mergeVertices(g, 1e-6); const p = s.attributes.position; const P = []; for (let i = 0; i < p.count; i++) P.push(V().fromBufferAttribute(p, i));
  const ix = s.index.array; const T = []; for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) T.push([ix[i], ix[i + 1], ix[i + 2]]);
  return orientarFora({ P, T });
}
export const em = (m, pos, quat = null, esc = null) => aplicarM(m, new THREE.Matrix4().compose(pos || V(), quat || new THREE.Quaternion(), esc || V(1, 1, 1)));
export const qDe = (de, para) => new THREE.Quaternion().setFromUnitVectors(de.clone().normalize(), para.clone().normalize());
export const qE = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));

// ======================================================================== construtores
// Anel poligonal: centro c, eixo lateral X e frontal Z (unitários); j = 0 no meio da frente; k = multiplicador por vértice.
export function anelPts(c, X, Z, n, rx, rzF, rzB = rzF, k = null, fase = 0) {
  const pts = [];
  for (let j = 0; j < n; j++) { const a = (j / n) * 2 * PI + fase; const s = Math.sin(a), co = Math.cos(a); const m = k ? k[j % k.length] : 1; pts.push(c.clone().addScaledVector(X, s * rx * m).addScaledVector(Z, co * (co >= 0 ? rzF : rzB) * m)); }
  return pts;
}
const distSeg = (p, a, b) => { const ab = b.clone().sub(a); const t = clamp(p.clone().sub(a).dot(ab) / Math.max(1e-12, ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
// Costura anéis de mesmo número de lados (diagonal que deixa a silhueta convexa); tampas em leque; orientação pelo volume.
export function costurar(aneis, { tampaIni = true, tampaFim = true, fecharV = false, fechada = true } = {}) {
  const m = { P: [], T: [] }; const n = aneis[0].length; const base = []; const NA = aneis.length;
  for (const a of aneis) { base.push(m.P.length); m.P.push(...a.map((p) => p.clone())); }
  const centro = (i) => aneis[i].reduce((s, p) => s.add(p), V()).divideScalar(n);
  for (let i = 0; i < (fecharV ? NA : NA - 1); i++) {
    const i2 = (i + 1) % NA; const ca = centro(i), cb = centro(i2);
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n; const a0 = base[i] + j, a1 = base[i] + j2, b0 = base[i2] + j, b1 = base[i2] + j2;
      const d1 = distSeg(m.P[a0].clone().add(m.P[b1]).multiplyScalar(0.5), ca, cb), d2 = distSeg(m.P[a1].clone().add(m.P[b0]).multiplyScalar(0.5), ca, cb);
      if (d1 >= d2) m.T.push([a0, a1, b1], [a0, b1, b0]); else m.T.push([a0, a1, b0], [a1, b1, b0]);
    }
  }
  if (!fecharV && tampaIni) { const c = m.P.length; m.P.push(centro(0)); for (let j = 0; j < n; j++) m.T.push([c, base[0] + (j + 1) % n, base[0] + j]); }
  if (!fecharV && tampaFim) { const c = m.P.length; m.P.push(centro(NA - 1)); for (let j = 0; j < n; j++) m.T.push([c, base[NA - 1] + j, base[NA - 1] + (j + 1) % n]); }
  return fechada ? orientarFora(m) : m;
}
// Tubo ao longo de pontos (eixo), com raio por ponto [rx, rz?]; "frente" orienta o vértice 0.
export function tubo(pts, raios, { n = 8, frente = V(0, 0, 1), k = null, tampaIni = true, tampaFim = true } = {}) {
  const aneis = pts.map((c, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const Y = b.clone().sub(a).normalize();
    let Z = frente.clone().addScaledVector(Y, -frente.dot(Y)); if (Z.lengthSq() < 1e-8) Z = Math.abs(Y.x) < 0.9 ? V(1, 0, 0) : V(0, 0, 1); Z.normalize(); const X = Y.clone().cross(Z).normalize();
    const r = raios[i]; const rx = Array.isArray(r) ? r[0] : r, rz = Array.isArray(r) ? r[1] ?? r[0] : r; return anelPts(c, X, Z, n, rx, rz, rz, k);
  });
  return costurar(aneis, { tampaIni, tampaFim });
}
// Placa (sólido fino) a partir de uma grade de pontos grade[i][j], espessura esp centrada na grade.
export function placa(grade, esp, { fecharU = false } = {}) {
  const R = grade.length, C = grade[0].length; const nrm = [];
  for (let i = 0; i < R; i++) { nrm.push([]); for (let j = 0; j < C; j++) {
    const jp = fecharU ? (j + 1) % C : Math.min(C - 1, j + 1), jm = fecharU ? (j - 1 + C) % C : Math.max(0, j - 1);
    const du = grade[i][jp].clone().sub(grade[i][jm]); const dv = grade[Math.min(R - 1, i + 1)][j].clone().sub(grade[Math.max(0, i - 1)][j]); const n = du.cross(dv); nrm[i].push(n.lengthSq() > 1e-16 ? n.normalize() : V(0, 0, 1));
  } }
  const m = { P: [], T: [] }; const id = (lado, i, j) => lado * R * C + i * C + j;
  for (const lado of [0, 1]) for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) m.P.push(grade[i][j].clone().addScaledVector(nrm[i][j], (lado ? -0.5 : 0.5) * esp));
  const quad = (a, b, c, d) => m.T.push([a, b, c], [a, c, d]); const CJ = fecharU ? C : C - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < CJ; j++) { const j2 = (j + 1) % C; quad(id(0, i, j), id(0, i + 1, j), id(0, i + 1, j2), id(0, i, j2)); quad(id(1, i, j), id(1, i, j2), id(1, i + 1, j2), id(1, i + 1, j)); }
  for (let j = 0; j < CJ; j++) { const j2 = (j + 1) % C; quad(id(0, 0, j), id(0, 0, j2), id(1, 0, j2), id(1, 0, j)); quad(id(0, R - 1, j), id(1, R - 1, j), id(1, R - 1, j2), id(0, R - 1, j2)); }
  if (!fecharU) for (let i = 0; i < R - 1; i++) { quad(id(0, i, 0), id(1, i, 0), id(1, i + 1, 0), id(0, i + 1, 0)); quad(id(0, i, C - 1), id(0, i + 1, C - 1), id(1, i + 1, C - 1), id(1, i, C - 1)); }
  return orientarFora(m);
}
// Faixa fechada em volta de um laço de pontos (cinto, gola, aro): perfil h × esp, afastada "sai" do centro.
export function faixaLaco(pts, h, esp, { centro = null, cima = V(0, 1, 0), sai = 0 } = {}) {
  const c = centro || pts.reduce((s, p) => s.add(p), V()).divideScalar(pts.length);
  const nr = pts.map((p) => { const d = p.clone().sub(c); d.addScaledVector(cima, -d.dot(cima)); return d.normalize(); });
  const L = (dz, dy) => pts.map((p, j) => p.clone().addScaledVector(nr[j], sai + dz).addScaledVector(cima, dy));
  return costurar([L(0, -h / 2), L(esp, -h / 2), L(esp, h / 2), L(0, h / 2)], { fecharV: true });
}
// Primitivas low-poly (já como malha mínima). Construídas com a base em y = 0 quando indicado "base".
export function prisma(perfil, esp) { const s = new THREE.Shape(perfil.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -esp / 2); return deGeo(g); }
export const caixa = (w, h, d) => deGeo(new THREE.BoxGeometry(w, h, d));
// Caixa chanfrada (8 cantos cortados): a "caixa" do estilo poligonal.
export function caixaC(w, h, d, c = Math.min(w, h, d) * 0.18) {
  const x = w / 2, y = h / 2, z = d / 2; c = Math.min(c, x * 0.9, y * 0.9, z * 0.9);
  const sec = (yy, enc) => [V(-x + c, yy, z - enc), V(x - c, yy, z - enc), V(x - enc, yy, z - c), V(x - enc, yy, -z + c), V(x - c, yy, -z + enc), V(-x + c, yy, -z + enc), V(-x + enc, yy, -z + c), V(-x + enc, yy, z - c)];
  return costurar([sec(-y, c), sec(-y + c, 0), sec(y - c, 0), sec(y, c)]);
}
export const cilindro = (r1, r2, h, n = 8) => { const m = deGeo(new THREE.CylinderGeometry(r2, r1, h, n, 1)); return em(m, V(0, h / 2, 0)); }; // base em y = 0
export const esfera = (r, w = 8, h = 6) => deGeo(new THREE.SphereGeometry(r, w, h));
export const ico = (r, d = 0) => deGeo(new THREE.IcosahedronGeometry(r, d));
export const octa = (r) => deGeo(new THREE.OctahedronGeometry(r, 0));
export const toro = (R, r, nR = 12, nr = 5) => deGeo(new THREE.TorusGeometry(R, r, nr, nR)); // no plano XY
export const cone = (r, h, n = 8) => cilindro(r, 0.0001, h, n);
// Torno: perfil [[raio, y], …] de baixo para cima, n lados.
export function torno(perfil, n = 10) { return deGeo(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), n)); }
// Peça ao longo do segmento a → b (geometria construída em +Y com base em y = 0).
export function entre(m, a, b) { const d = b.clone().sub(a); const L = d.length(); const box = new THREE.Box3().setFromPoints(m.P); const h = box.max.y - box.min.y || 1; aplicarM(m, new THREE.Matrix4().makeScale(1, L / h, 1)); return em(m, a, qDe(V(0, 1, 0), d)); }
export function haste(a, b, r1, r2 = r1, n = 6) { return entre(cilindro(r1, r2, 1, n), a, b); }
// Raio contra uma malha (para assentar peças e decalques na superfície).
export function acertar(m, origem, dir) {
  const ray = new THREE.Ray(origem, dir.clone().normalize()); let melhor = null; const hit = V();
  for (const [a, b, c] of m.T) { const h = ray.intersectTriangle(m.P[a], m.P[b], m.P[c], false, hit); if (h) { const d = h.distanceTo(origem); if (!melhor || d < melhor.d) melhor = { d, p: h.clone(), n: m.P[b].clone().sub(m.P[a]).cross(m.P[c].clone().sub(m.P[a])).normalize() }; } }
  return melhor;
}
// Polígono plano projetado numa malha ao longo de "dir" (olhos, bocas, emblemas): leque a partir do centro, a "sai" da superfície.
export function decalPoligono(alvo, pts2, mapa, { dir = V(0, 0, -1), sai = 0.0008, esp = 0.0004 } = {}) {
  const proj = (q) => { const h = acertar(alvo, q.clone().addScaledVector(dir, -0.5), dir); return h ? h.p.addScaledVector(h.n, sai) : q; };
  const borda = pts2.map(([u, v]) => proj(mapa(u, v))); const c2 = pts2.reduce((s, [u, v]) => [s[0] + u / pts2.length, s[1] + v / pts2.length], [0, 0]); const c = proj(mapa(c2[0], c2[1]));
  const n = borda.length; const de = dir.clone().multiplyScalar(-1); const m = { P: [c, ...borda, c.clone().addScaledVector(de, -esp), ...borda.map((p) => p.clone().addScaledVector(de, -esp))], T: [] };
  for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + ((i + 1) % n); m.T.push([0, a, b], [n + 1, n + 1 + b, n + 1 + a], [a, n + 1 + a, n + 1 + b], [a, n + 1 + b, b]); }
  return orientarFora(m);
}

// ======================================================================== saída: facetas e contorno
// Facetas: não indexado, normal por face, tom por face (cor do vértice = multiplicador cinza sobre a cor do material;
// com m.cor, a cor inteira vai no vértice — modo corNoVertice).
export function facetada(malhas, rng, amp = 0.05) {
  let n = 0; for (const m of malhas) n += m.T.length;
  const pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), cor = new Float32Array(n * 9); const e1 = V(), e2 = V(), f = V(); let i = 0;
  for (const m of malhas) { const tom = m.tom ?? 1; const cr = m.cor ? m.cor.r : 1, cg = m.cor ? m.cor.g : 1, cb = m.cor ? m.cor.b : 1; for (const [a, b, c] of m.T) {
    const A = m.P[a], B = m.P[b], C = m.P[c]; e1.subVectors(B, A); e2.subVectors(C, A); f.crossVectors(e1, e2); if (f.lengthSq() > 1e-24) f.normalize(); else f.set(0, 1, 0);
    const k = tom * (1 - amp * rng());
    [A, B, C].forEach((P, q) => { const o = i * 9 + q * 3; pos[o] = P.x; pos[o + 1] = P.y; pos[o + 2] = P.z; nor[o] = f.x; nor[o + 1] = f.y; nor[o + 2] = f.z; cor[o] = cr * k; cor[o + 1] = cg * k; cor[o + 2] = cb * k; }); i++;
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); return g;
}
// Casco invertido: normais soldadas por posição, ponderadas por ângulo; deslocamento w; triângulos invertidos.
export function casco(m, w, cor = null) {
  const chave = new Map(); const id = m.P.map((p) => { const k = Math.round(p.x * 1e4) + ',' + Math.round(p.y * 1e4) + ',' + Math.round(p.z * 1e4); if (!chave.has(k)) chave.set(k, chave.size); return chave.get(k); });
  const N = Array.from({ length: chave.size }, () => V()); const ang = (u, v) => Math.acos(clamp(u.clone().normalize().dot(v.clone().normalize()), -1, 1));
  for (const [a, b, c] of m.T) { const e1 = m.P[b].clone().sub(m.P[a]), e2 = m.P[c].clone().sub(m.P[a]); const f = e1.clone().cross(e2); if (f.lengthSq() < 1e-24) continue; f.normalize();
    N[id[a]].addScaledVector(f, ang(e1, e2)); N[id[b]].addScaledVector(f, ang(m.P[c].clone().sub(m.P[b]), m.P[a].clone().sub(m.P[b]))); N[id[c]].addScaledVector(f, ang(m.P[a].clone().sub(m.P[c]), m.P[b].clone().sub(m.P[c]))); }
  N.forEach((n) => (n.lengthSq() > 0 ? n.normalize() : n.set(0, 1, 0)));
  const pos = new Float32Array(m.T.length * 9); let o = 0;
  for (const [a, b, c] of m.T) for (const i of [a, c, b]) { const p = m.P[i], n = N[id[i]]; pos[o++] = p.x + n.x * w; pos[o++] = p.y + n.y * w; pos[o++] = p.z + n.z * w; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (cor) { const c = new Float32Array(pos.length); for (let i = 0; i < c.length; i += 3) { c[i] = cor.r; c[i + 1] = cor.g; c[i + 2] = cor.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  g.computeVertexNormals(); return g;
}
export function larguraContorno(m, wMin, wMax) { const b = new THREE.Box3().setFromPoints(m.P); const s = b.getSize(V()); const d = [s.x, s.y, s.z].sort((x, y) => x - y); return clamp(0.11 * d[1], wMin, wMax); }

// ======================================================================== materiais
// mat(nome, cor, opções): MeshStandard com vertexColors (o tom por face multiplica a cor). Opções: metal, rug,
// emissivo, emInt, transparente, opacidade, contorno (cor fixa do contorno), semContorno, jitter, lados.
export function criarMateriais() {
  const cache = new Map(), contornos = new Map();
  const mat = (nome, cor, o = {}) => {
    if (cache.has(nome)) return cache.get(nome);
    const m = new THREE.MeshStandardMaterial({ color: cor, vertexColors: true, metalness: o.metal ?? 0, roughness: o.rug ?? 0.75, transparent: !!o.transparente, opacity: o.opacidade ?? 1, side: o.lados ?? THREE.FrontSide, depthWrite: o.transparente ? false : true });
    if (o.emissivo != null) { m.emissive.set(o.emissivo); m.emissiveIntensity = o.emInt ?? 1; }
    m.name = nome; m.userData = { contorno: o.contorno ?? null, semContorno: !!o.semContorno || !!o.transparente, jitter: o.jitter ?? 0.05 }; cache.set(nome, m); return m;
  };
  mat.contorno = (m) => {
    const c = new THREE.Color(); if (m.userData.contorno != null) c.set(m.userData.contorno); else { c.copy(m.color); const h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * 1.1 + 0.05), h.l * 0.4); }
    const k = c.getHexString(); if (!contornos.has(k)) { const mc = new THREE.MeshBasicMaterial({ color: c }); mc.name = 'Contorno #' + k; mc.userData.corContorno = [c.r, c.g, c.b]; contornos.set(k, mc); } return contornos.get(k);
  };
  mat.contornoVertice = () => { if (!contornos.has('vertice')) { const mc = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }); mc.name = 'Contorno (cor no vértice)'; mc.userData.corContornoVertice = true; contornos.set('vertice', mc); } return contornos.get('vertice'); };
  return mat;
}

// ======================================================================== montagem
// Ossos/pivôs: grupos com o pivô em coordenadas de mundo de repouso (userData.pivoW). As peças são modeladas em
// coordenadas de repouso e o montador as desloca para o espaço do grupo; girar o grupo anima a peça (modo articulado).
export function osso(nome, pai, pivoW) { const g = new THREE.Group(); g.name = nome; g.userData.pivoW = pivoW.clone(); const pp = pai?.userData?.pivoW || V(); g.position.copy(pivoW.clone().sub(pp)); if (pai) pai.add(g); return g; }
// Montador: add(grupo, material, nome, ...malhas) acumula; montar() cria uma malha facetada por (grupo, material, nome)
// e, se contorno, o casco de cada peça fechada. Opções: contorno, wMin/wMax (largura do contorno, m), semente, amp.
// wMax padrão = 0,35% da maior dimensão do objeto (entre 2 mm e 3 cm; 6 mm numa pessoa de 1,75 m); wMin = 12% de wMax.
// corNoVertice: a cor do material vai inteira para a cor do vértice e as peças opacas sem brilho dividem UM material por
// classe (metal/rugosidade arredondados) — e os cascos, um material só. Corta as chamadas de desenho (multidões).
// Emissivos e transparentes continuam com material próprio.
export function criarMontador(mat, { contorno = true, wMin = null, wMax = null, semente = 1, amp = 0.05, corNoVertice = false } = {}) {
  const baldes = new Map(); const rng = criarRng(semente);
  const add = (grupo, material, nome, ...malhas) => { const k = grupo.uuid + '|' + material.uuid + '|' + nome; if (!baldes.has(k)) baldes.set(k, { grupo, material, nome, ms: [] }); for (const m of malhas.flat()) if (m && m.T.length) baldes.get(k).ms.push(m); };
  const montar = () => {
    if (wMax == null) { const b = new THREE.Box3(); for (const { ms } of baldes.values()) for (const m of ms) for (const p of m.P) b.expandByPoint(p); const sz = b.getSize(V()); wMax = clamp(0.0035 * Math.max(sz.x, sz.y, sz.z), 0.002, 0.03); }
    if (wMin == null) wMin = 0.12 * wMax;
    if (corNoVertice) return montarCorNoVertice();
    for (const { grupo, material, nome, ms } of baldes.values()) {
      if (!ms.length) continue; const piv = grupo.userData.pivoW || V(); const T = new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z);
      const partes = ms.map((m) => { const c = aplicarM(clonar(m), T); c.semContorno = m.semContorno; c.tom = m.tom; return c; });
      const me = new THREE.Mesh(facetada(partes, rng, material.userData.jitter ?? amp), material); me.name = nome; me.castShadow = !material.transparent; me.receiveShadow = true; grupo.add(me);
      if (!contorno || material.userData.semContorno || material.isMeshBasicMaterial) continue;
      const cs = partes.filter((p) => !p.semContorno).map((p) => casco(p, larguraContorno(p, wMin, wMax)));
      if (cs.length) { const mc = new THREE.Mesh(mergeGeometries(cs, false), mat.contorno(material)); mc.name = 'Contorno'; mc.userData.contorno = true; grupo.add(mc); }
    }
    baldes.clear();
  };
  const proprio = (m) => m.transparent || m.isMeshBasicMaterial || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0);
  function montarCorNoVertice() {
    const porGrupo = new Map(); // grupo → classe → { material, partes, cascos }
    for (const { grupo, material, ms } of baldes.values()) {
      if (!ms.length) continue; const piv = grupo.userData.pivoW || V(); const T = new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z);
      const pr = proprio(material); const metal = Math.round((material.metalness ?? 0) * 5) / 5, rug = Math.round((material.roughness ?? 0.75) * 5) / 5;
      const alvo = pr ? material : mat(`Poligonal m${metal} r${rug}`, 0xffffff, { metal, rug });
      if (!porGrupo.has(grupo)) porGrupo.set(grupo, new Map()); const cl = porGrupo.get(grupo);
      if (!cl.has(alvo)) cl.set(alvo, { partes: [], cascos: [], amp: pr ? material.userData.jitter ?? amp : amp });
      const b = cl.get(alvo); const cc = mat.contorno(material).color;
      for (const m of ms) { const c = aplicarM(clonar(m), T); c.tom = m.tom; if (!pr) c.cor = material.color; b.partes.push(c);
        if (contorno && !material.userData.semContorno && !m.semContorno && !material.isMeshBasicMaterial) b.cascos.push(casco(c, larguraContorno(c, wMin, wMax), cc)); }
    }
    const basico = mat.contornoVertice();
    for (const [grupo, cl] of porGrupo) {
      const cascos = [];
      for (const [alvo, b] of cl) { const me = new THREE.Mesh(facetada(b.partes, rng, b.amp), alvo); me.name = alvo.name; me.castShadow = !alvo.transparent; me.receiveShadow = true; grupo.add(me); cascos.push(...b.cascos); }
      if (cascos.length) { const mc = new THREE.Mesh(mergeGeometries(cascos, false), basico); mc.name = 'Contorno'; mc.userData.contorno = true; grupo.add(mc); }
    }
    baldes.clear();
  }
  return { add, montar };
}
// Funde um objeto (já posado) numa malha por material, em coordenadas do objeto raiz: multidões e cenas estáticas.
export function fundir(raiz) {
  raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(); const porMat = new Map();
  raiz.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (!porMat.has(o.material)) porMat.set(o.material, []); porMat.get(o.material).push(g); });
  const out = new THREE.Group(); out.name = raiz.name + ' (fundido)'; out.userData = { ...raiz.userData, fundido: true };
  for (const [m, gs] of porMat) { const me = new THREE.Mesh(mergeGeometries(gs, false), m); me.name = m.name.startsWith('Contorno') ? 'Contorno' : m.name; me.userData.contorno = m.name.startsWith('Contorno'); me.castShadow = !me.userData.contorno && !m.transparent; me.receiveShadow = true; out.add(me); }
  return out;
}
// Ajuste geral: pé no chão (min y = 0) contando só peças sólidas.
export function aoChao(g) { const b = new THREE.Box3(); g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && !o.userData.contorno && !o.userData.flutua) b.expandByObject(o); }); if (isFinite(b.min.y)) g.position.y -= b.min.y; return g; }
