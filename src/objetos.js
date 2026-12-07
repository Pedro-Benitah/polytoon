// Kit 3D poligonal — objetos e cenários: naves, ilha, tecnologia (atompunk/futurista), easter eggs.
// Todos: criarX(opções) → THREE.Group com a base em y = 0, frente para +Z, medidas em metros, e userData.tipo.
// Opções comuns: mat (materiais compartilhados entre objetos: criarMateriais()), tema ('atompunk' | 'futurista'),
// semente (variação determinística), contorno (false desliga o casco), cores (sobrescreve a paleta do tema).
import * as THREE from 'three';
import { V, PI, clamp, lerp, criarRng, aplicarM, em, qE, qDe, anelPts, costurar, tubo, placa, prisma, caixa, caixaC, cilindro, esfera, ico, toro, cone, torno, haste, octa, criarMateriais, criarMontador, fundir } from './nucleo.js';
import { PALETAS } from './paletas.js';

const hex = (c) => '#' + new THREE.Color(c).getHexString();
// Monta um objeto estático: corpo(add, cor, rng) adiciona peças com add(materialOuCor, nome, ...malhas).
function objeto(nomeObj, o, corpo) {
  const mat = o.mat || criarMateriais(); const raiz = new THREE.Group(); raiz.name = nomeObj; raiz.userData.pivoW = V();
  const M = criarMontador(mat, { contorno: o.contorno !== false, semente: o.semente ?? 1, wMax: o.wMax ?? null, corNoVertice: !!o.corNoVertice });
  const rng = criarRng(o.semente ?? 1);
  // cor(nome, hex, opções) → material; add(material, nomeDaPeça, ...malhas)
  const cor = (nome, c, op = {}) => mat(nome + ' ' + hex(c), c, op);
  const add = (m, nome, ...ms) => M.add(raiz, m, nome, ...ms);
  corpo(add, cor, rng, mat); M.montar(); raiz.userData.tipo = nomeObj; return raiz;
}
// Tema → paleta completa: cada tema responde também pelos nomes do outro (creme ↔ branco, turquesa ↔ ciano…),
// então qualquer objeto funciona em qualquer tema. o.cores sobrescreve chaves avulsas.
const ALIAS_FUT = { creme: 'branco', turquesa: 'ciano', turquesaEsc: 'grafite', vermelho: 'magenta', laranja: 'ambar', mostarda: 'ambar', cromo: 'gelo', menta: 'verde', baquelite: 'preto' };
const ALIAS_ATOM = { branco: 'creme', gelo: 'creme', ciano: 'turquesa', magenta: 'vermelho', ambar: 'mostarda', verde: 'menta', cinza: 'cromo', preto: 'baquelite', violeta: 'turquesaEsc' };
const ALIAS_NEON = { branco: 'cinza', creme: 'cinza', gelo: 'cinza', grafite: 'noite', preto: 'noite', turquesa: 'ciano', turquesaEsc: 'roxo', vermelho: 'rosa', magenta: 'rosa', laranja: 'amarelo', mostarda: 'amarelo', ambar: 'amarelo', cromo: 'cinza', menta: 'ciano', verde: 'ciano', violeta: 'roxo', baquelite: 'noite' };
const comAlias = (base, al) => { const out = { ...base }; for (const [k, v] of Object.entries(al)) if (out[k] == null) out[k] = base[v]; return out; };
const tema = (o) => { const t = o.tema === 'futurista' ? comAlias(PALETAS.futurista, ALIAS_FUT) : o.tema === 'neon' ? comAlias(PALETAS.neon, ALIAS_NEON) : comAlias(PALETAS.atompunk, ALIAS_ATOM); return { ...t, ...(o.cores || {}) }; };
const brilho = (c, k = 1.3) => ({ emissivo: c, emInt: k, rug: 0.4, semContorno: true, jitter: 0 });
const deitado = (m) => aplicarM(m, new THREE.Matrix4().makeRotationX(-PI / 2)); // perfil XY → plano XZ (y vira −z)
const emPe = (m, a) => aplicarM(m, new THREE.Matrix4().makeRotationY(a));

// ======================================================================== naves
// Foguete atompunk (anos 50): corpo torneado creme, ogiva e aletas vermelhas, janela redonda cromada. Altura ~3,2 m.
export function criarFoguete(o = {}) {
  const P = tema(o);
  return objeto('Foguete atompunk', o, (add, cor) => {
    const corpo = cor('Casco do foguete', o.corCorpo ?? P.creme, { rug: 0.55 }), ogiva = cor('Ogiva', o.corDestaque ?? P.vermelho, { rug: 0.5 }), cromo = cor('Cromo', P.cromo, { metal: 0.7, rug: 0.3 });
    const R = 0.55;
    add(corpo, 'Casco', torno([[0, 0.3], [0.34, 0.3], [0.5, 0.6], [R, 1.15], [0.53, 1.7], [0.44, 2.15], [0, 2.15]], 12));
    add(ogiva, 'Ogiva', torno([[0, 2.14], [0.44, 2.14], [0.36, 2.5], [0.2, 2.85], [0.07, 3.02], [0, 3.06]], 12));
    add(cor('Bocal', P.grafite, { metal: 0.4 }), 'Bocal', torno([[0, 0.32], [0.3, 0.32], [0.34, 0.1], [0.3, 0.05], [0, 0.18]], 10));
    add(cromo, 'Faixa', em(toro(0.535, 0.03, 12, 4), V(0, 1.75, 0), qE(PI / 2, 0, 0)), em(toro(0.5, 0.03, 12, 4), V(0, 0.6, 0), qE(PI / 2, 0, 0)));
    // janela: aro cromado + vidro escuro com reflexo
    const zJ = 0.548; add(cromo, 'Janela', em(toro(0.15, 0.035, 12, 5), V(0, 1.3, zJ), qE(-0.05, 0, 0)));
    add(cor('Vidro da janela', P.turquesaEsc, { rug: 0.15, emissivo: P.turquesa, emInt: 0.25 }), 'Janela', em(cilindro(0.15, 0.15, 0.04, 12), V(0, 1.3, zJ - 0.02), qE(PI / 2 - 0.05, 0, 0)));
    // 3 aletas (trem de pouso): perfil no plano XY, para fora em +X
    const aleta = [[0, 0.95], [0.08, 1.15], [0.42, 0.62], [0.95, -0.05], [0.95, -0.12], [0.62, -0.12], [0.3, 0.32], [0, 0.32]];
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + PI / 6; const m = prisma(aleta.map(([x, y]) => [x + 0.36, y + 0.12]), 0.07); add(ogiva, 'Aleta', emPe(m, a)); add(cromo, 'Pé', emPe(em(cilindro(0.06, 0.08, 0.06, 8), V(1.24, 0.0, 0)), a)); }
    add(cromo, 'Antena', haste(V(0, 3.0, 0), V(0, 3.32, 0), 0.015, 0.01, 5), em(esfera(0.04, 6, 4), V(0, 3.34, 0)));
    if (o.chama) add(cor('Chama', 0xffa53a, brilho(0xff7a1a, 2.5)), 'Chama', aplicarM(cone(0.26, 1.1, 8), new THREE.Matrix4().makeTranslation(0, 0.2, 0).multiply(new THREE.Matrix4().makeRotationX(PI))));
  });
}
// Disco voador: casco torneado cromado, cúpula de vidro, luzes no aro, 3 pernas. Diâmetro ~3,2 m.
export function criarDisco(o = {}) {
  const P = tema(o);
  return objeto('Disco voador', o, (add, cor) => {
    const casco = cor('Casco do disco', o.corCorpo ?? P.cromo ?? 0xc9d6df, { metal: 0.55, rug: 0.35 }), faixa = cor('Faixa do disco', o.corDestaque ?? P.turquesa ?? 0x2ad4ff);
    const y0 = 0.62;
    add(casco, 'Casco', torno([[0, y0 - 0.14], [0.55, y0 - 0.12], [1.35, y0 - 0.01], [1.6, y0 + 0.05], [1.45, y0 + 0.13], [0.75, y0 + 0.26], [0, y0 + 0.29]], 16));
    add(faixa, 'Faixa', em(toro(1.5, 0.045, 16, 4), V(0, y0 + 0.07, 0), qE(PI / 2, 0, 0)));
    add(cor('Cúpula', o.corCupula ?? 0x9fe3ff, { rug: 0.1, metal: 0.1, emissivo: 0x2ad4ff, emInt: 0.15 }), 'Cúpula', torno([[0, y0 + 0.24], [0.66, y0 + 0.24], [0.62, y0 + 0.5], [0.44, y0 + 0.72], [0.0, y0 + 0.82]], 12));
    const luz = cor('Luz do disco', o.corLuz ?? 0xffe14d, brilho(o.corLuz ?? 0xffe14d, 2));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; add(luz, 'Luzes', em(esfera(0.055, 6, 4), V(Math.sin(a) * 1.25, y0 - 0.03, Math.cos(a) * 1.25))); }
    add(cor('Raio de abdução', 0x9ff7ff, brilho(0x6ff0ff, 1.8)), 'Lâmpada', em(cilindro(0.22, 0.3, 0.06, 10), V(0, y0 - 0.17, 0)));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; const s = V(Math.sin(a), 0, Math.cos(a)); add(casco, 'Perna', haste(s.clone().multiplyScalar(0.55).setY(y0 - 0.1), s.clone().multiplyScalar(0.95).setY(0.04), 0.035, 0.03, 6), em(cilindro(0.12, 0.1, 0.05, 8), s.clone().multiplyScalar(0.95))); }
  });
}
// Nave futurista (caça/transporte): fuselagem hexagonal afilada, asa delta, cabine escura, motores com brilho. ~4,4 m.
export function criarNave(o = {}) {
  const P = { ...PALETAS.futurista, ...(o.cores || {}) };
  return objeto('Nave futurista', o, (add, cor) => {
    const casco = cor('Casco da nave', o.corCorpo ?? P.branco, { rug: 0.45, metal: 0.15 }), esc = cor('Casco escuro', P.grafite, { metal: 0.3, rug: 0.5 }), luz = cor('Luz da nave', o.corLuz ?? P.ciano, brilho(o.corLuz ?? P.ciano, 2.2)), dest = cor('Destaque da nave', o.corDestaque ?? P.magenta);
    const yC = 0.95; // altura do eixo
    const sec = [[-2.0, 0.55, 0.36], [-1.2, 0.68, 0.44], [0.3, 0.6, 0.42], [1.3, 0.36, 0.28], [2.05, 0.1, 0.07], [2.3, 0.02, 0.02]];
    add(casco, 'Fuselagem', costurar(sec.map(([z, rx, ry]) => anelPts(V(0, yC, z), V(1, 0, 0), V(0, 1, 0), 6, rx, ry, ry * 0.8))));
    add(esc, 'Cabine', em(esfera(0.3, 8, 5), V(0, yC + 0.3, 0.75), null, V(0.95, 0.55, 2.0)));
    add(luz, 'Cabine', em(caixaC(0.42, 0.03, 0.5, 0.01), V(0, yC + 0.465, 0.6), qE(-0.08, 0, 0)));
    // asa delta (perfil no plano XZ) e pontas com luz
    const asa = [[-0.5, 0.7], [-2.25, -1.25], [-2.2, -1.65], [2.2, -1.65], [2.25, -1.25], [0.5, 0.7]];
    add(casco, 'Asa', em(deitado(prisma(asa.map(([x, z]) => [x, -z]), 0.09)), V(0, yC - 0.12, 0)));
    add(dest, 'Faixa da asa', em(deitado(prisma([[-1.9, 1.45], [-1.4, 0.75], [-1.25, 0.75], [-1.75, 1.45]], 0.1)), V(0, yC - 0.12, 0)), em(deitado(prisma([[1.9, 1.45], [1.4, 0.75], [1.25, 0.75], [1.75, 1.45]], 0.1)), V(0, yC - 0.12, 0)));
    for (const s of [-1, 1]) {
      add(esc, 'Deriva', em(emPe(prisma([[-1.65, 0], [-1.2, 0], [-1.45, 0.55], [-1.75, 0.6]].map(([z, y]) => [z, y]), 0.06), -PI / 2), V(s * 2.18, yC - 0.1, 0)));
      add(luz, 'Luz da asa', em(caixaC(0.08, 0.05, 0.3, 0.015), V(s * 2.2, yC - 0.1, -1.45)));
      add(esc, 'Motor', aplicarM(cilindro(0.2, 0.24, 0.9, 8), new THREE.Matrix4().makeTranslation(s * 0.5, yC - 0.05, -2.15).multiply(new THREE.Matrix4().makeRotationX(PI / 2))));
      add(luz, 'Exaustão', aplicarM(cilindro(0.17, 0.17, 0.05, 8), new THREE.Matrix4().makeTranslation(s * 0.5, yC - 0.05, -2.18).multiply(new THREE.Matrix4().makeRotationX(PI / 2))));
    }
    add(esc, 'Deriva', em(emPe(prisma([[-1.9, 0], [-1.0, 0], [-1.55, 0.5], [-2.0, 0.62]], 0.07), -PI / 2), V(0, yC + 0.3, 0)));
    // trem de pouso
    for (const [x, z] of [[0, 1.2], [-0.7, -0.9], [0.7, -0.9]]) add(esc, 'Trem de pouso', haste(V(x, yC - 0.25, z), V(x, 0.08, z), 0.04, 0.04, 6), em(cilindro(0.1, 0.1, 0.08, 8), V(x, 0, z)));
  });
}

// ======================================================================== ilha
// Ilha tropical low-poly: base de pedra, faixa de areia, topo de grama em degraus, palmeiras, pedras e arbustos.
// Opções: raio (m, padrão 6), palmeiras (n), pedras, arbustos, mar (disco de água), altura.
const FORMA = (s) => (a) => 1 + 0.12 * Math.sin(3 * a + s) + 0.07 * Math.sin(5 * a + 2 * s) + 0.04 * Math.sin(9 * a + 3 * s);
export function criarIlha(o = {}) {
  const P = { ...PALETAS.praia, ...(o.cores || {}) }; const R = o.raio ?? 6, H = o.altura ?? 2.2, N = 22;
  return objeto('Ilha', o, (add, cor, rng) => {
    const f = FORMA((o.semente ?? 1) * 1.7);
    const anel = (rr, y, j = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI; const k = f(a) * (1 + j * (rng() - 0.5)); return V(Math.sin(a) * R * rr * k, y, Math.cos(a) * R * rr * k); });
    add(cor('Rocha da ilha', P.pedra, { rug: 0.9 }), 'Base', costurar([anel(0.82, -1.3), anel(1.0, -0.6, 0.04), anel(1.04, -0.08)]));
    add(cor('Areia', P.areia, { rug: 0.95, jitter: 0.04 }), 'Areia', costurar([anel(1.03, -0.1), anel(0.92, 0.12, 0.02), anel(0.78, 0.3, 0.02)]));
    const G = [[0.74, 0.34], [0.6, 0.34 + 0.18 * H], [0.42, 0.34 + 0.48 * H], [0.22, 0.34 + 0.82 * H], [0.06, 0.34 + 0.95 * H]]; // 1º anel por dentro da areia (sem lascas)
    add(cor('Grama', P.folha, { rug: 0.9, jitter: 0.08 }), 'Grama', costurar(G.map(([rr, y]) => anel(rr, y, 0.05))));
    const alturaEm = (x, z) => { const a = Math.atan2(x, z); const rr = Math.hypot(x, z) / (R * f(a)); if (rr > 0.74) return rr > 0.78 ? lerp(0.3, 0.12, clamp((rr - 0.78) / 0.14)) : 0.32; for (let i = 0; i < G.length - 1; i++) if (rr >= G[i + 1][0]) return lerp(G[i + 1][1], G[i][1], (rr - G[i + 1][0]) / (G[i][0] - G[i + 1][0])); return G[G.length - 1][1]; };
    const ponto = (rMin, rMax) => { const a = rng() * 2 * PI, rr = lerp(rMin, rMax, rng()); const x = Math.sin(a) * R * rr * f(a), z = Math.cos(a) * R * rr * f(a); return V(x, alturaEm(x, z), z); };
    const nP = o.palmeiras ?? 4; for (let i = 0; i < nP; i++) palmeira(add, cor, rng, ponto(0.25, 0.7), P);
    const pedra = cor('Pedra', P.pedra, { rug: 0.85 }); for (let i = 0; i < (o.pedras ?? 6); i++) { const p = ponto(0.7, 0.98); const r = lerp(0.25, 0.6, rng()); add(pedra, 'Pedras', em(ico(r, 0), p.setY(p.y - r * 0.35), qE(rng() * 3, rng() * 3, 0), V(1, lerp(0.5, 0.8, rng()), 1))); }
    const arb = cor('Arbusto', P.folhaEsc, { rug: 0.9, jitter: 0.08 }); for (let i = 0; i < (o.arbustos ?? 7); i++) { const p = ponto(0.15, 0.75); const r = lerp(0.3, 0.55, rng()); add(arb, 'Arbustos', em(ico(r, 0), p.setY(p.y + r * 0.35), qE(0, rng() * 3, 0), V(1, 0.75, 1))); }
    if (o.mar !== false) { const m = deitado(prisma(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI; return [Math.cos(a) * R * 1.9, Math.sin(a) * R * 1.9]; }), 0.1)); const d = em(m, V(0, -0.05, 0)); d.semContorno = true; add(cor('Mar', P.mar, { rug: 0.2, metal: 0.1, jitter: 0.1 }), 'Mar', d); }
  });
}
// Palmeira (dentro de outro objeto): tronco anelado inclinado, 7 folhas em V caídas, cocos.
function palmeira(add, cor, rng, base, P) {
  const h = lerp(2.6, 3.6, rng()), lean = lerp(0.3, 0.8, rng()), dir = rng() * 2 * PI; const L = V(Math.sin(dir), 0, Math.cos(dir));
  const pts = [], rs = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(base.clone().addScaledVector(L, lean * t * t).add(V(0, h * t - 0.15, 0))); rs.push(lerp(0.17, 0.1, t) * (i % 2 ? 0.88 : 1)); }
  add(cor('Tronco de palmeira', P.tronco, { rug: 0.9, jitter: 0.08 }), 'Tronco', tubo(pts, rs, { n: 6 }));
  const topo = pts[8].clone(); const folha = cor('Folha de palmeira', P.folha, { rug: 0.8, jitter: 0.07 });
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * 2 * PI + rng() * 0.4; const d = V(Math.sin(a), 0, Math.cos(a)); const lat = V(d.z, 0, -d.x); const Lf = lerp(1.4, 1.9, rng()); const g = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; const p = topo.clone().addScaledVector(d, Lf * t).add(V(0, 0.35 * t - 1.1 * t * t, 0)); const w = Math.max(0.03, 0.34 * Math.sin(PI * Math.min(1, t * 1.15))); g.push([p.clone().addScaledVector(lat, -w).add(V(0, -0.05 * w / 0.34, 0)), p.clone().add(V(0, 0.06 * w / 0.34, 0)), p.clone().addScaledVector(lat, w).add(V(0, -0.05 * w / 0.34, 0))]); }
    add(folha, 'Folhas', placa(g, 0.03));
  }
  add(cor('Coco', 0x6b4a2e, { rug: 0.7 }), 'Cocos', ...[0, 1, 2].map((i) => em(ico(0.1, 0), topo.clone().add(V(Math.sin(i * 2.1) * 0.13, -0.12, Math.cos(i * 2.1) * 0.13)))));
  add(cor('Tronco de palmeira', P.tronco, { rug: 0.9, jitter: 0.08 }), 'Tronco', em(ico(0.14, 0), topo.clone().add(V(0, 0.02, 0))));
}
export function criarPalmeira(o = {}) { return objeto('Palmeira', o, (add, cor, rng) => palmeira(add, cor, rng, V(0, 0.15, 0), { ...PALETAS.praia, ...(o.cores || {}) })); }

// ======================================================================== tecnologia
// Computador retrô (atompunk): gabinete creme arredondado, tela CRT verde, botões, teclado em cunha. ~0,7 m.
export function criarComputadorRetro(o = {}) {
  const P = tema(o);
  return objeto('Computador retrô', o, (add, cor) => {
    const gab = cor('Gabinete', o.corCorpo ?? P.creme, { rug: 0.6 }), esc = cor('Moldura', P.grafite ?? 0x2e3440, { rug: 0.6 }), dest = cor('Destaque', o.corDestaque ?? P.turquesa ?? 0x2ad4ff);
    const tela = o.corTela ?? (o.tema === 'futurista' ? 0x2ad4ff : 0x5dff8f);
    add(gab, 'Gabinete', em(caixaC(0.56, 0.46, 0.5, 0.07), V(0, 0.4, -0.05)));
    add(dest, 'Faixa', em(caixaC(0.58, 0.05, 0.52, 0.015), V(0, 0.2, -0.05)));
    add(esc, 'Moldura', em(caixaC(0.42, 0.32, 0.04, 0.03), V(0, 0.44, 0.2)));
    add(cor('Tela CRT', tela, { emissivo: tela, emInt: 1.1, rug: 0.25, semContorno: true, jitter: 0 }), 'Tela', em(esfera(0.2, 8, 6), V(0, 0.44, 0.212), null, V(0.85, 0.65, 0.22)) /* abaulada para fora da moldura */);
    for (let i = 0; i < 3; i++) add(cor('Botão ' + i, [P.vermelho ?? 0xff3ea5, P.mostarda ?? 0xffb020, P.turquesa ?? 0x2ad4ff][i]), 'Botões', em(cilindro(0.02, 0.02, 0.03, 8), V(-0.15 + i * 0.06, 0.24, 0.2), qE(PI / 2, 0, 0)));
    add(cor('Grade', P.grafite ?? 0x1f2933), 'Grade', ...[0, 1, 2, 3].map((i) => em(caixa(0.14, 0.012, 0.01), V(0.15, 0.22 + i * 0.025, 0.2))));
    add(gab, 'Pés', ...[[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.13], [0.22, 0.13]].map(([x, z]) => em(cilindro(0.03, 0.022, 0.17, 6), V(x, 0, z))));
    // teclado em cunha na frente, teclas em grade
    add(gab, 'Teclado', em(emPe(prisma([[0, 0], [0.24, 0], [0.24, 0.025], [0, 0.06]], 0.5), -PI / 2), V(0, 0, 0.24))); // perfil (z, y): alto atrás, baixo na frente
    const tecla = cor('Teclas', P.baquelite ?? P.grafite ?? 0x5a2e1e, { rug: 0.5 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const t = (0.05 + r * 0.06) / 0.24; add(tecla, 'Teclas', em(caixaC(0.04, 0.02, 0.045, 0.006), V(-0.2 + c * 0.05, 0.06 - 0.035 * t + 0.008, 0.29 + r * 0.06), qE(0.145, 0, 0))); }
  });
}
// Console/estação de trabalho: mesa com tampo inclinado, telas, botões e alavancas. Largura ~1,6 m.
export function criarConsole(o = {}) {
  const P = tema(o); const fut = o.tema === 'futurista' || o.tema === 'neon'; const W = o.largura ?? 1.6;
  return objeto('Console', o, (add, cor) => {
    const corpo = cor('Corpo do console', o.corCorpo ?? (fut ? P.branco ?? 0xeef2f5 : P.turquesa), { rug: 0.55 }), tampo = cor('Tampo do console', fut ? P.grafite ?? 0x1f2933 : P.creme, { rug: 0.6 }), aro = cor('Aro', fut ? P.cinza ?? 0x8e9aa6 : P.cromo, { metal: 0.6, rug: 0.35 });
    // perfil lateral (z, y) extrudado em X
    const perfil = [[-0.35, 0], [0.3, 0], [0.3, 0.72], [0.12, 0.98], [-0.35, 1.02]];
    add(corpo, 'Corpo', emPe(prisma(perfil, W), -PI / 2)); // −90° em Y: o x do perfil vira +Z
    // superfície inclinada: de (0.3, 0.72) a (0.12, 0.98) → normal para frente e para cima
    const sup = (u, v, sai = 0) => { const a = V(0, 0.72, 0.3), b = V(0, 0.98, 0.12); const n = V(0, 0.18, 0.26).normalize(); return a.clone().lerp(b, v).add(V(u, 0, 0)).addScaledVector(n, sai); };
    const qS = qDe(V(0, 1, 0), V(0, 0.18, 0.26)); // peças "deitadas" na superfície
    add(tampo, 'Tampo', em(caixaC(W * 0.94, 0.02, 0.3, 0.008), sup(0, 0.5, 0.005), qS));
    const telaC = o.corTela ?? (fut ? P.ciano : P.menta); const tela = cor('Tela do console', telaC, { emissivo: telaC, emInt: 1.0, rug: 0.3, semContorno: true, jitter: 0 });
    add(tela, 'Tela', em(caixa(W * 0.3, 0.012, 0.2), sup(-W * 0.24, 0.5, 0.02), qS), em(caixa(W * 0.2, 0.012, 0.2), sup(W * 0.22, 0.5, 0.02), qS));
    const cores = fut ? [P.magenta, P.ciano, P.ambar, P.verde] : [P.vermelho, P.mostarda, P.turquesa, P.laranja];
    for (let i = 0; i < 8; i++) { const c = cores[i % 4]; add(cor('Botão ' + (i % 4), c, { emissivo: c, emInt: fut ? 0.9 : 0.35, rug: 0.4 }), 'Botões', em(cilindro(0.022, 0.022, 0.025, 8), sup(-0.05 + (i % 4) * 0.055 - 0.08, 0.3 + Math.floor(i / 4) * 0.35, 0.01), qS)); }
    for (let i = 0; i < 3; i++) { const b = sup(W * 0.42 + 0.0, 0.25 + i * 0.25, 0.01); add(aro, 'Alavancas', haste(b, b.clone().add(V(0, 0.09, 0.03)), 0.008, 0.008, 5)); add(cor('Pomo', cores[i]), 'Alavancas', em(esfera(0.02, 6, 4), b.clone().add(V(0, 0.1, 0.033)))); }
    // tela vertical traseira
    add(aro, 'Suporte', haste(V(0, 1.0, -0.2), V(0, 1.18, -0.2), 0.03, 0.03, 6));
    add(tampo, 'Monitor', em(caixaC(W * 0.62, 0.42, 0.06, 0.02), V(0, 1.38, -0.2), qE(-0.08, 0, 0)));
    add(tela, 'Tela', em(caixa(W * 0.56, 0.36, 0.012), V(0, 1.38, -0.165), qE(-0.08, 0, 0)));
    add(aro, 'Rodapé', em(caixaC(W + 0.04, 0.06, 0.7, 0.015), V(0, 0.03, -0.025)));
  });
}
// Painel de parede: grade de luzes, mostradores redondos (atompunk) ou barras de LED (futurista), chaves. ~1,2 × 0,9 m.
export function criarPainel(o = {}) {
  const P = tema(o); const fut = o.tema === 'futurista' || o.tema === 'neon'; const W = o.largura ?? 1.2, H = o.altura ?? 0.9;
  return objeto('Painel', o, (add, cor, rng) => {
    const base = cor('Placa do painel', o.corCorpo ?? (fut ? P.grafite : P.turquesaEsc), { rug: 0.55, metal: 0.2 }), aro = cor('Aro', fut ? P.cinza : P.cromo, { metal: 0.65, rug: 0.3 });
    add(base, 'Placa', em(caixaC(W, H, 0.08, 0.02), V(0, H / 2, 0.04)));
    const z = 0.085; const cores = fut ? [P.ciano, P.magenta, P.ambar, P.verde] : [P.vermelho, P.mostarda, P.menta, P.laranja];
    if (!fut) { for (let i = 0; i < 3; i++) { const c = V(-W * 0.3 + i * W * 0.3, H * 0.66, z); add(aro, 'Mostradores', em(toro(0.11, 0.018, 14, 4), c)); add(cor('Mostrador', P.creme, { rug: 0.5 }), 'Mostradores', em(cilindro(0.11, 0.11, 0.015, 14), c.clone().add(V(0, 0, -0.012)), qE(PI / 2, 0, 0))); const a = -0.9 + rng() * 1.8; add(cor('Ponteiro', P.vermelho), 'Ponteiros', em(caixa(0.008, 0.085, 0.006), c.clone().add(V(Math.sin(a) * 0.035, Math.cos(a) * 0.035, 0.004)), qE(0, 0, -a))); } }
    else { for (let i = 0; i < 6; i++) { const h = lerp(0.08, 0.3, rng()); const c = cores[i % 4]; add(cor('Barra de LED ' + (i % 4), c, brilho(c, 1.6)), 'Barras', em(caixa(0.07, h, 0.012), V(-W * 0.35 + i * W * 0.14, H * 0.5 + h / 2, z))); } add(cor('Tela do painel', P.ciano, brilho(P.ciano, 0.9)), 'Tela', em(caixa(W * 0.8, 0.08, 0.012), V(0, H * 0.85, z))); }
    for (let i = 0; i < 10; i++) { const c = cores[i % 4]; add(cor('Lâmpada ' + (i % 4), c, brilho(c, rng() > 0.4 ? 1.4 : 0.15)), 'Lâmpadas', em(esfera(0.022, 6, 4), V(-W * 0.4 + (i % 5) * W * 0.2, H * (0.3 - Math.floor(i / 5) * 0.12), z))); }
    for (let i = 0; i < 4; i++) { const b = V(W * 0.12 * (i - 1.5), H * 0.1, z); add(aro, 'Chaves', em(caixaC(0.05, 0.07, 0.02, 0.006), b), haste(b, b.clone().add(V(0, 0.04 * (i % 2 ? 1 : -1), 0.05)), 0.007, 0.006, 5)); }
  });
}
// Rack/servidor (ou mainframe de fitas no atompunk): armário alto com luzes; no atompunk, dois rolos de fita.
export function criarRack(o = {}) {
  const P = tema(o); const fut = o.tema === 'futurista' || o.tema === 'neon';
  return objeto('Rack', o, (add, cor, rng) => {
    const gab = cor('Armário', o.corCorpo ?? (fut ? P.grafite : P.creme), { rug: 0.6 }), dest = cor('Frente do armário', fut ? P.preto : P.turquesa, { rug: 0.5 }), aro = cor('Aro', fut ? P.cinza : P.cromo, { metal: 0.6, rug: 0.3 });
    add(gab, 'Armário', em(caixaC(0.7, 1.9, 0.6, 0.04), V(0, 0.95, 0)));
    add(dest, 'Frente', em(caixaC(0.6, 1.7, 0.03, 0.01), V(0, 0.98, 0.3)));
    const cores = fut ? [P.ciano, P.verde, P.ambar, P.magenta] : [P.vermelho, P.mostarda, P.menta, P.laranja];
    if (!fut) { for (const y of [1.45, 0.95]) for (const x of [-0.14, 0.14]) { add(aro, 'Rolos', em(cilindro(0.11, 0.11, 0.025, 12), V(x, y, 0.315), qE(PI / 2, 0, 0))); add(cor('Fita', 0x3a2a20), 'Rolos', em(cilindro(0.075, 0.075, 0.03, 10), V(x, y, 0.32), qE(PI / 2, 0, 0))); } }
    else for (let r = 0; r < 12; r++) add(aro, 'Gavetas', em(caixa(0.56, 0.012, 0.01), V(0, 0.3 + r * 0.12, 0.318)));
    for (let i = 0; i < 18; i++) { const c = cores[i % 4]; add(cor('Lâmpada ' + (i % 4), c, brilho(c, rng() > 0.35 ? 1.5 : 0.1)), 'Lâmpadas', em(caixa(0.025, 0.018, 0.012), V(-0.2 + (i % 6) * 0.08, (fut ? 0.36 : 0.45) + Math.floor(i / 6) * (fut ? 0.48 : 0.12), 0.32))); }
  });
}
// Mesa simples (apoio para o computador e afins).
export function criarMesa(o = {}) {
  const P = tema(o); const W = o.largura ?? 1.2, D = o.prof ?? 0.7, H = o.altura ?? 0.75;
  return objeto('Mesa', o, (add, cor) => {
    const t = cor('Tampo da mesa', o.corCorpo ?? (o.tema === 'futurista' ? P.branco : P.laranja), { rug: 0.5 }), p = cor('Pé da mesa', o.tema === 'futurista' ? P.cinza : P.cromo, { metal: 0.6, rug: 0.3 });
    add(t, 'Tampo', em(caixaC(W, 0.05, D, 0.015), V(0, H - 0.025, 0)));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(p, 'Pés', haste(V(x * (W / 2 - 0.08), H - 0.05, z * (D / 2 - 0.08)), V(x * (W / 2 - 0.02), 0, z * (D / 2 - 0.02)), 0.025, 0.018, 6));
  });
}

// ======================================================================== easter eggs visuais (pequenos, para esconder no cenário)
// tipo: 'pato' (patinho de borracha), 'robo' (robô de lata), 'planeta' (planetinha com anel), 'disco' (mini disco voador),
// 'cristal' (cristal brilhante), 'gato' (gatinho sentado de origami). Tamanho ~10–25 cm; userData.easterEgg = tipo.
export function criarEasterEgg(tipo = 'pato', o = {}) {
  if (tipo === 'disco') { const g = criarDisco({ ...o, wMax: 0.0035 }); g.scale.setScalar(0.07); g.userData.easterEgg = tipo; return g; }
  const g = objeto('Easter egg: ' + tipo, o, (add, cor, rng) => {
    if (tipo === 'pato') {
      const am = cor('Pato', o.cor ?? 0xffd43b, { rug: 0.35 });
      add(am, 'Corpo', em(esfera(0.06, 8, 6), V(0, 0.05, 0), null, V(1, 0.75, 1.3)), em(ico(0.035, 0), V(0, 0.07, -0.075), qE(0.5, 0, 0)));
      add(am, 'Cabeça', em(esfera(0.04, 8, 6), V(0, 0.115, 0.04)));
      add(cor('Bico', 0xff8a1f), 'Bico', em(caixaC(0.04, 0.014, 0.035, 0.005), V(0, 0.108, 0.085)));
      for (const s of [-1, 1]) add(cor('Olho do pato', 0x1a1a1a, { semContorno: true }), 'Olhos', em(esfera(0.007, 6, 4), V(s * 0.022, 0.125, 0.072)));
    } else if (tipo === 'robo') {
      const lata = cor('Lata', o.cor ?? 0xd8452f, { metal: 0.5, rug: 0.35 }), cromo = cor('Cromo', 0xd3d9df, { metal: 0.7, rug: 0.3 });
      add(lata, 'Tronco', em(caixaC(0.09, 0.1, 0.07, 0.012), V(0, 0.11, 0))); add(cromo, 'Cabeça', em(caixaC(0.07, 0.06, 0.06, 0.01), V(0, 0.186, 0))); // apoiada no tronco (topo em 0,16)
      add(cor('Olho do robô', 0xffe14d, brilho(0xffe14d, 1.5)), 'Olhos', em(cilindro(0.01, 0.01, 0.01, 8), V(-0.016, 0.19, 0.028), qE(PI / 2, 0, 0)), em(cilindro(0.01, 0.01, 0.01, 8), V(0.016, 0.19, 0.028), qE(PI / 2, 0, 0)));
      add(cromo, 'Antena', haste(V(0, 0.212, 0), V(0, 0.26, 0), 0.003, 0.003, 4), em(esfera(0.009, 6, 4), V(0, 0.262, 0)));
      for (const s of [-1, 1]) { add(cromo, 'Pernas', em(caixaC(0.028, 0.06, 0.035, 0.006), V(s * 0.025, 0.03, 0))); add(lata, 'Braços', em(caixaC(0.022, 0.07, 0.025, 0.006), V(s * 0.058, 0.115, 0), qE(0, 0, s * 0.25))); }
      add(cor('Painel do robô', 0x3fb8af), 'Painel', em(caixaC(0.05, 0.035, 0.008, 0.003), V(0, 0.12, 0.036)));
    } else if (tipo === 'planeta') {
      add(cor('Planeta', o.cor ?? 0x7b5cff, { rug: 0.6 }), 'Planeta', em(ico(0.07, 1), V(0, 0.11, 0)));
      add(cor('Anel', 0xffb020, { rug: 0.4 }), 'Anel', em(toro(0.11, 0.008, 18, 3), V(0, 0.11, 0), qE(PI / 2 - 0.4, 0.3, 0)));
      add(cor('Suporte', 0x2e3440, { metal: 0.4 }), 'Suporte', em(cilindro(0.04, 0.05, 0.015, 8), V()), haste(V(0, 0.01, 0), V(0, 0.045, 0), 0.006, 0.006, 5));
    } else if (tipo === 'cristal') {
      const c = o.cor ?? 0x18e0ff; const cr = cor('Cristal', c, { emissivo: c, emInt: 0.8, rug: 0.15, metal: 0.1 });
      for (let i = 0; i < 4; i++) { const a = rng() * 2 * PI, t = 0.25 + rng() * 0.35; const h = i ? lerp(0.07, 0.13, rng()) : 0.2; add(cr, 'Cristais', aplicarM(cilindro(0.025 * (i ? 0.8 : 1.3), 0.004, h, 5), new THREE.Matrix4().makeTranslation(i ? Math.sin(a) * 0.035 : 0, 0, i ? Math.cos(a) * 0.035 : 0).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(i ? Math.cos(a) * t : 0, 0, i ? -Math.sin(a) * t : 0))))); }
      add(cor('Rocha do cristal', 0x4a4e5c), 'Base', em(ico(0.05, 0), V(0, 0.005, 0), null, V(1.2, 0.45, 1.1)));
    } else if (tipo === 'gato') {
      const g2 = cor('Gato', o.cor ?? 0xf27b35, { rug: 0.6 });
      add(g2, 'Corpo', em(octa(0.07), V(0, 0.07, 0), null, V(0.8, 1.0, 0.9)));
      add(g2, 'Cabeça', em(octa(0.05), V(0, 0.16, 0.015), null, V(1.1, 0.85, 0.9)));
      for (const s of [-1, 1]) add(g2, 'Orelhas', em(cone(0.018, 0.035, 4), V(s * 0.03, 0.185, 0.01), qE(0, 0, -s * 0.3)));
      add(g2, 'Rabo', tubo([V(0, 0.02, -0.05), V(0.05, 0.03, -0.08), V(0.07, 0.09, -0.07)], [0.012, 0.01, 0.006], { n: 4 }));
      for (const s of [-1, 1]) add(cor('Olho do gato', 0x2bd46a, { emissivo: 0x2bd46a, emInt: 0.6, semContorno: true }), 'Olhos', em(esfera(0.007, 6, 4), V(s * 0.018, 0.172, 0.03))); // assentado na face do octaedro
    }
  });
  g.userData.easterEgg = tipo; return g;
}

// ======================================================================== ambiente tecnológico (sala-diorama com duas paredes)
// Compõe os objetos acima numa sala L × P com piso em placas, paredes com painéis, faixas de luz, rack, console,
// mesa com computador e um easter egg escondido. Opções: tema, largura (8), profundidade (6), pessoas (array de Object3D).
export function criarAmbienteTech(o = {}) {
  const P = tema(o); const fut = o.tema === 'futurista' || o.tema === 'neon'; const L = o.largura ?? 8, D = o.profundidade ?? 6, Hp = 3;
  const mat = o.mat || criarMateriais(); const op = { ...o, mat };
  const sala = objeto('Sala', op, (add, cor) => {
    const piso = cor('Piso', fut ? P.gelo ?? 0xc9d6df : P.creme, { rug: 0.7 }), junta = cor('Junta do piso', fut ? P.cinza : P.turquesaEsc, { rug: 0.7, semContorno: true });
    add(piso, 'Piso', em(caixa(L, 0.12, D), V(0, -0.06, 0)));
    for (let i = 1; i < L; i++) add(junta, 'Juntas', em(caixa(0.025, 0.01, D), V(-L / 2 + i, 0.004, 0)));
    for (let k = 1; k < D; k++) add(junta, 'Juntas', em(caixa(L, 0.01, 0.025), V(0, 0.004, -D / 2 + k)));
    const par = cor('Parede', fut ? P.branco : P.menta, { rug: 0.8 }), rod = cor('Rodapé', fut ? P.grafite : P.turquesaEsc, { rug: 0.6 });
    add(par, 'Paredes', em(caixa(L, Hp, 0.2), V(0, Hp / 2, -D / 2 - 0.1)), em(caixa(0.2, Hp, D + 0.2), V(-L / 2 - 0.1, Hp / 2, -0.1)));
    add(rod, 'Rodapé', em(caixa(L, 0.12, 0.04), V(0, 0.06, -D / 2 + 0.02)), em(caixa(0.04, 0.12, D), V(-L / 2 + 0.02, 0.06, 0)));
    const luz = fut ? P.ciano : P.mostarda; add(cor('Faixa de luz', luz, brilho(luz, 1.6)), 'Faixas de luz', em(caixa(L, 0.05, 0.04), V(0, Hp - 0.25, -D / 2 + 0.02)), em(caixa(0.04, 0.05, D), V(-L / 2 + 0.02, Hp - 0.25, 0)));
    // telão na parede do fundo
    add(rod, 'Telão', em(caixaC(2.4, 1.2, 0.08, 0.03), V(0.8, 1.75, -D / 2 + 0.04)));
    const tc = fut ? P.ciano : P.menta; add(cor('Tela do telão', tc, brilho(tc, 0.9)), 'Telão', em(caixa(2.24, 1.04, 0.02), V(0.8, 1.75, -D / 2 + 0.085)));
    add(cor('Gráfico do telão', fut ? P.magenta : P.laranja, brilho(fut ? P.magenta : P.laranja, 1.4)), 'Telão', ...[0, 1, 2, 3, 4, 5].map((i) => { const h = 0.15 + 0.12 * ((i * 37) % 5); return em(caixa(0.18, h, 0.01), V(0.05 + i * 0.3, 1.33 + h / 2, -D / 2 + 0.1)); }));
  });
  const g = new THREE.Group(); g.name = 'Ambiente tecnológico'; g.add(sala);
  const pos = (obj, x, z, ry = 0) => { obj.position.set(x, 0, z); obj.rotation.y = ry; g.add(obj); return obj; };
  const painel = criarPainel(op); painel.position.set(-L / 2 + 0.01, 1.0, -0.6); painel.rotation.y = PI / 2; g.add(painel);
  const painel2 = criarPainel({ ...op, semente: 5 }); painel2.position.set(-1.9, 1.0, -D / 2 + 0.01); g.add(painel2);
  for (let i = 0; i < 3; i++) pos(criarRack({ ...op, semente: 10 + i }), -L / 2 + 0.45, 0.9 + i * 0.75, PI / 2);
  pos(criarConsole(op), 0.8, -1.7, 0);
  pos(criarConsole({ ...op, largura: 1.2, semente: 3 }), 2.9, 0.6, -PI / 2 - 0.4);
  const mesa = pos(criarMesa(op), -1.8, 1.6, 0.3); const pc = criarComputadorRetro(op); pc.position.set(0, 0.75, -0.08); mesa.add(pc);
  const egg = criarEasterEgg(o.easterEgg ?? 'pato', op); egg.position.set(-L / 2 + 0.45, 1.9, 2.4); g.add(egg); // escondido em cima do último rack
  for (const p of o.pessoas || []) g.add(p);
  g.userData = { tipo: 'ambiente', tema: fut ? 'futurista' : 'atompunk', easterEgg: egg.userData.easterEgg };
  return g;
}

// Catálogo (nome → fábrica) para o seletor, as amostras e os testes.
export const CATALOGO = {
  foguete: criarFoguete, disco: criarDisco, nave: criarNave, ilha: criarIlha, palmeira: criarPalmeira,
  computador: criarComputadorRetro, console: criarConsole, painel: criarPainel, rack: criarRack, mesa: criarMesa,
  ambiente: criarAmbienteTech, easterEgg: (o) => criarEasterEgg(o?.tipo ?? 'pato', o)
};
export { fundir };
