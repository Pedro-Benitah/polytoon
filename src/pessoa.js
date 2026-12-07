// Kit 3D poligonal — pessoas paramétricas (estilo "brinquedo"/cartoon low-poly, ~5,2 cabeças).
//   const p = criarPessoa({ sexo: 'f', roupa: 'astronauta', cabelo: 'rabo', pele: 2, semente: 7 });
//   cena.add(p.raiz); p.posar('aceno', t);          // modo articulado (anima girando os ossos)
//   const estatico = criarPessoa({ ..., fundido: true }).raiz;   // multidão: 1 malha por material
// Ossos (Group, girar = animar): quadril, tronco, cabeca, bracoE/D, anteE/D, maoE/D, pernaE/D, canelaE/D, peE/D.
// E = esquerda do personagem = +X; ele olha para +Z. Medidas de referência para 1,75 m; "altura" escala tudo.
import * as THREE from 'three';
import { V, PI, clamp, lerp, criarRng, aplicarM, orientarFora, em, qE, anelPts, costurar, tubo, placa, faixaLaco, prisma, caixaC, cilindro, ico, toro, haste, decalPoligono, criarMateriais, criarMontador, osso, fundir } from './nucleo.js';
import { PALETAS, escolher } from './paletas.js';

// ======================================================================== proporções
// Tronco: [y, cz, rx, rzFrente, rzCostas, k?] (anéis de 8 lados; k = multiplicador por vértice, 0 = meio da frente).
const TRONCO = {
  m: [[0.795, 0, 0.07, 0.05, 0.05], [0.845, 0, 0.146, 0.095, 0.106], [0.92, 0, 0.15, 0.098, 0.108], [0.99, 0, 0.132, 0.09, 0.093], [1.07, 0, 0.15, 0.1, 0.097], [1.16, -0.005, 0.172, 0.118, 0.106, [0.98, 1.08, 1, 0.98, 1, 0.98, 1, 1.08]], [1.24, -0.01, 0.181, 0.108, 0.103], [1.3, -0.015, 0.14, 0.08, 0.086], [1.345, -0.015, 0.064, 0.052, 0.055]],
  f: [[0.795, 0, 0.072, 0.05, 0.052], [0.845, 0, 0.158, 0.098, 0.116], [0.92, 0, 0.162, 0.1, 0.118], [0.99, 0, 0.118, 0.084, 0.088], [1.07, 0, 0.13, 0.092, 0.092], [1.16, -0.005, 0.15, 0.124, 0.098, [1.0, 1.14, 1.0, 0.98, 1, 0.98, 1.0, 1.14]], [1.235, -0.01, 0.158, 0.104, 0.098], [1.295, -0.015, 0.124, 0.076, 0.082], [1.345, -0.015, 0.056, 0.047, 0.05]]
};
const CORPO = {
  m: { ombro: 0.19, qx: 0.092, braco: [0.05, 0.044, 0.038], ante: [0.04, 0.034, 0.029], coxa: [0.082, 0.07, 0.055], canela: [0.054, 0.058, 0.034], pescoco: 0.042, mao: 1, queixo: 1 },
  f: { ombro: 0.168, qx: 0.098, braco: [0.043, 0.037, 0.032], ante: [0.034, 0.029, 0.025], coxa: [0.088, 0.072, 0.051], canela: [0.05, 0.054, 0.031], pescoco: 0.036, mao: 0.9, queixo: 0.92 }
};
// Cabeça (10 lados): [y acima do queixo, cz, rx, rzF, rzB]; desenhada com 0,31 m e escalada (padrão 1,1×).
const CAB = [[0.0, 0.066, 0.03, 0.022, 0.03], [0.034, 0.036, 0.07, 0.06, 0.082], [0.075, 0.012, 0.1, 0.098, 0.11], [0.12, 0.0, 0.118, 0.11, 0.124], [0.165, -0.005, 0.122, 0.112, 0.13], [0.215, -0.01, 0.118, 0.105, 0.132], [0.265, -0.016, 0.098, 0.086, 0.112], [0.298, -0.02, 0.055, 0.046, 0.062]];
const Y0 = 1.41, TOPO = 0.31;

const interp = (tab, y, i0) => { let i = 0; while (i < tab.length - 2 && y > tab[i + 1][0]) i++; const A = tab[i], B = tab[i + 1]; const t = clamp((y - A[0]) / (B[0] - A[0])); return { A, B, t, i0 }; };
function secaoTronco(T, y, esc = 1) {
  const { A, B, t } = interp(T, y); const pa = anelPts(V(0, A[0], A[1]), V(1, 0, 0), V(0, 0, 1), 8, A[2], A[3], A[4], A[5]), pb = anelPts(V(0, B[0], B[1]), V(1, 0, 0), V(0, 0, 1), 8, B[2], B[3], B[4], B[5]);
  const c = V(0, y, lerp(A[1], B[1], t)); return pa.map((p, j) => c.clone().addScaledVector(p.clone().lerp(pb[j], t).sub(c), esc));
}
function perfilCab(yr) { const { A, B, t } = interp(CAB, yr); return { cz: lerp(A[1], B[1], t), rx: lerp(A[2], B[2], t), rzF: lerp(A[3], B[3], t), rzB: lerp(A[4], B[4], t) }; }
// Ponto na superfície da cabeça (coordenadas sem escala): azimute az (0 = frente, +π/2 = esquerda), altura yr acima do queixo.
function pontoCab(az, yr, sai = 0, esc = 1) { const p = perfilCab(clamp(yr, 0, 0.298)); const co = Math.cos(az); return V(Math.sin(az) * (p.rx * esc + sai), Y0 + yr, p.cz + co * ((co >= 0 ? p.rzF : p.rzB) * esc + sai)); }
function malhaCabeca(queixo) {
  const aneis = CAB.map((r, i) => anelPts(V(0, Y0 + r[0], r[1]), V(1, 0, 0), V(0, 0, 1), 10, r[2] * (i <= 2 ? queixo : 1), r[3], r[4]));
  const m = costurar(aneis, { tampaFim: false, fechada: false }); const topo = m.P.length; m.P.push(V(0, Y0 + TOPO, -0.022)); const b = (CAB.length - 1) * 10;
  for (let j = 0; j < 10; j++) m.T.push([topo, b + j, b + (j + 1) % 10]); return orientarFora(m);
}

// ======================================================================== poses (rotações XYZ em radianos por osso)
export const POSES = {
  repouso: {},
  A: { bracoE: [0, 0, 0.55], bracoD: [0, 0, -0.55], anteE: [-0.15, 0, 0], anteD: [-0.15, 0, 0] },
  aceno: { bracoD: [0, 0, -2.5], anteD: [0, 0, -0.55], maoD: [0, 0.4, 0], bracoE: [0.05, 0, 0.12], cabeca: [0.05, -0.15, -0.06] },
  apontar: { bracoD: [-1.45, 0.15, -0.1], anteD: [-0.1, 0, 0], tronco: [0, -0.15, 0], cabeca: [0, -0.1, 0], bracoE: [0.1, 0, 0.12] },
  sentado: { pernaE: [-1.5, 0, 0.06], pernaD: [-1.5, 0, -0.06], canelaE: [1.45, 0, 0], canelaD: [1.45, 0, 0], bracoE: [-0.5, 0, 0.1], bracoD: [-0.5, 0, -0.1], anteE: [-0.7, 0, 0], anteD: [-0.7, 0, 0] },
  digitar: { bracoE: [-0.45, 0, 0.12], bracoD: [-0.45, 0, -0.12], anteE: [-1.15, 0.2, 0], anteD: [-1.15, -0.2, 0], maoE: [0.3, 0, 0], maoD: [0.3, 0, 0], cabeca: [0.12, 0, 0] },
  maosNaCintura: { bracoE: [0.15, 0, 0.75], bracoD: [0.15, 0, -0.75], anteE: [-0.2, -1.2, 0.9], anteD: [-0.2, 1.2, -0.9] },
  flutuar: { bracoE: [0.2, 0, 0.9], bracoD: [-0.3, 0, -1.1], anteE: [-0.4, 0, 0], anteD: [-0.6, 0, 0], pernaE: [-0.3, 0, 0.1], pernaD: [0.25, 0, -0.08], canelaE: [0.5, 0, 0], canelaD: [0.7, 0, 0], tronco: [0.1, 0, 0.05] }
};
// Pose animada: andar(t) e respirar(t) — t em segundos.
function poseAnimada(nome, t) {
  if (nome === 'andar') { const s = Math.sin(t * 6), c = Math.cos(t * 6); return { bracoE: [0.55 * s, 0, 0.08], bracoD: [-0.55 * s, 0, -0.08], anteE: [-0.35, 0, 0], anteD: [-0.35, 0, 0], pernaE: [-0.5 * s, 0, 0], pernaD: [0.5 * s, 0, 0], canelaE: [0.6 * Math.max(0, -c), 0, 0], canelaD: [0.6 * Math.max(0, c), 0, 0], tronco: [0.04, 0.08 * s, 0] }; }
  if (nome === 'respirar') { const s = Math.sin(t * 1.6); return { tronco: [0.015 * s, 0, 0], cabeca: [0.02 * s, 0, 0], bracoE: [0, 0, 0.06 + 0.01 * s], bracoD: [0, 0, -0.06 - 0.01 * s] }; }
  return POSES[nome] || {};
}

// ======================================================================== roupas
// Cada roupa devolve faixas por região: tronco (y absoluto, 0,795–1,345) e membros (t de 0 = junta de cima a 1 = de baixo),
// com material e "esc" (folga sobre a pele). A roupa SUBSTITUI o segmento: onde há tecido, não há pele por baixo.
function roupas(nome, sexo, Mt, op) {
  const pele = Mt.pele; const f = sexo === 'f';
  const tudo = (mat, esc) => [{ a: 0, b: 1, mat, esc }];
  const R = { tronco: [{ a: 0.795, b: 1.345, mat: pele, esc: 1 }], braco: tudo(pele, 1), ante: tudo(pele, 1), coxa: tudo(pele, 1), canela: tudo(pele, 1), mao: 'pele', pe: 'descalco', extras: [] };
  if (nome === 'casual') {
    const cam = Mt.c('Camiseta', op.cor1 ?? (f ? 0xf27b35 : 0x3fb8af)), calca = Mt.c('Calça', op.cor2 ?? 0x2f4a6b);
    R.tronco = [{ a: 0.795, b: 0.98, mat: calca, esc: 1.04 }, { a: 0.98, b: 1.345, mat: cam, esc: 1.045 }];
    R.braco = [{ a: 0, b: 0.42, mat: cam, esc: 1.18 }, { a: 0.42, b: 1, mat: pele, esc: 1 }];
    R.coxa = op.short ? [{ a: 0, b: 0.55, mat: calca, esc: 1.1 }, { a: 0.55, b: 1, mat: pele, esc: 1 }] : tudo(calca, 1.06);
    R.canela = op.short ? tudo(pele, 1) : tudo(calca, 1.08); R.pe = 'tenis'; R.extras.push('gola');
  } else if (nome === 'banho') {
    const tec = Mt.c('Roupa de banho', op.cor1 ?? (f ? 0xff5f7a : 0x2f6fd8));
    if (f && op.estilo !== 'biquini') { R.tronco = [{ a: 0.795, b: 1.205, mat: tec, esc: 1.025 }, { a: 1.205, b: 1.345, mat: pele, esc: 1 }]; R.extras.push('alcas'); }
    else if (f) { R.tronco = [{ a: 0.795, b: 0.875, mat: tec, esc: 1.025 }, { a: 0.875, b: 1.115, mat: pele, esc: 1 }, { a: 1.115, b: 1.2, mat: tec, esc: 1.03 }, { a: 1.2, b: 1.345, mat: pele, esc: 1 }]; R.extras.push('alcas'); }
    else if (op.estilo === 'sunga') R.tronco = [{ a: 0.795, b: 0.88, mat: tec, esc: 1.025 }, { a: 0.88, b: 1.345, mat: pele, esc: 1 }];
    else { R.tronco = [{ a: 0.795, b: 0.93, mat: tec, esc: 1.05 }, { a: 0.93, b: 1.345, mat: pele, esc: 1 }]; R.coxa = [{ a: 0, b: 0.5, mat: tec, esc: 1.12 }, { a: 0.5, b: 1, mat: pele, esc: 1 }]; R.extras.push('cordao'); }
    R.pe = 'chinelo';
  } else if (nome === 'astronauta') {
    const tr = Mt.c('Traje espacial', op.cor1 ?? 0xf1f3f5, { rug: 0.8 }), fx = Mt.c('Faixa do traje', op.cor2 ?? 0xf26b1d);
    R.tronco = [{ a: 0.795, b: 1.345, mat: tr, esc: 1.13 }];
    R.braco = [{ a: 0, b: 0.92, mat: tr, esc: 1.32 }, { a: 0.92, b: 1, mat: fx, esc: 1.36 }]; R.ante = [{ a: 0, b: 0.86, mat: tr, esc: 1.32 }, { a: 0.86, b: 1, mat: fx, esc: 1.42 }];
    R.coxa = [{ a: 0, b: 0.9, mat: tr, esc: 1.2 }, { a: 0.9, b: 1, mat: fx, esc: 1.25 }]; R.canela = tudo(tr, 1.28);
    R.mao = 'luva'; R.pe = 'bota'; R.extras.push('capacete', 'mochila', 'painelPeito', 'cintura', 'emblema');
  } else if (nome === 'macacao') { // futurista ou atompunk (op.cor1/cor2)
    const mc = Mt.c('Macacão', op.cor1 ?? 0xeef2f5), fx = Mt.c('Detalhe do macacão', op.cor2 ?? 0x2ad4ff, op.brilho ? { emissivo: op.cor2 ?? 0x2ad4ff, emInt: 1.2 } : {});
    R.tronco = [{ a: 0.795, b: 1.345, mat: mc, esc: 1.05 }]; R.braco = tudo(mc, 1.14); R.ante = [{ a: 0, b: 0.82, mat: mc, esc: 1.14 }, { a: 0.82, b: 1, mat: fx, esc: 1.22 }];
    R.coxa = tudo(mc, 1.07); R.canela = [{ a: 0, b: 0.7, mat: mc, esc: 1.1 }, { a: 0.7, b: 1, mat: fx, esc: 1.0 }];
    R.mao = op.luvas ? 'luva' : 'pele'; R.pe = 'bota'; R.extras.push('golaAlta', 'cinto', 'faixaPeito');
  } else if (nome === 'nu') { R.pe = 'descalco'; }
  return R;
}

// ======================================================================== mão (luva: palma, três dedos juntos, indicador, polegar)
// Mão esquerda local: origem no punho, dedos para −Y, dorso para +X, polegar para +Z.
function malhaMao(curva = 0.35, k = 1) {
  const pecas = []; const ret = [1, 1.22, 1, 1.22, 1, 1.22, 1, 1.22];
  const ring = (c, Y, X, rx, rz) => { const Z = X.clone().cross(Y).normalize(); return anelPts(c, X, Z, 8, rx * k, rz * k, rz * k, ret); };
  pecas.push(costurar([ring(V(0, 0.012, 0), V(0, -1, 0), V(1, 0, 0), 0.013, 0.03), ring(V(0.001, -0.04 * k, 0), V(0, -1, 0), V(1, 0, 0), 0.016, 0.039), ring(V(0, -0.084 * k, 0), V(0, -1, 0), V(1, 0, 0), 0.014, 0.041)]));
  const rot = (v, a) => V(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a), v.z);
  const dedo = (zc, hw, l1, l2, c1, c2) => { const K = V(0, -0.078 * k, zc * k); const d1 = rot(V(0, -1, 0), -c1), d2 = rot(V(0, -1, 0), -c1 - c2); const Mj = K.clone().addScaledVector(d1, l1 * k); const T = Mj.clone().addScaledVector(d2, l2 * k);
    const x1 = rot(V(1, 0, 0), -c1), x2 = rot(V(1, 0, 0), -c1 - c2), xm = x1.clone().add(x2).normalize(); const dm = d1.clone().add(d2).normalize();
    return costurar([ring(K, d1, x1, 0.0125, hw), ring(Mj, dm, xm, 0.012, hw * 0.97), ring(T.clone().addScaledVector(d2, -0.004), d2, x2, 0.0105, hw * 0.9)]); };
  const c = clamp(curva); const a1 = lerp(0.25, 1.45, c), a2 = lerp(0.2, 1.35, c);
  pecas.push(dedo(-0.016, 0.025, 0.04, 0.034, a1, a2), dedo(0.027, 0.0125, 0.042, 0.034, a1 * 0.85, a2 * 0.9));
  const P0 = V(-0.004, -0.022 * k, 0.03 * k); const dA = V(-0.25, -0.55, 0.8).normalize(), dF = V(-0.75, -0.55, 0.1).normalize(); const d1 = dA.clone().lerp(dF, c * 0.8).normalize(); const d2 = dA.clone().lerp(dF, Math.min(1, c * 1.1)).normalize();
  const P1 = P0.clone().addScaledVector(d1, 0.036 * k), P2 = P1.clone().addScaledVector(d2, 0.03 * k); const xt = V(1, 0, 0);
  pecas.push(costurar([ring(P0, d1, xt, 0.012, 0.014), ring(P1, d1.clone().add(d2).normalize(), xt, 0.011, 0.012), ring(P2, d2, xt, 0.0095, 0.01)]));
  return pecas;
}

// ======================================================================== cabelos (sobre a cabeça sem escala)
function calota(esc = 1.075) {
  const base = (az) => { const co = Math.cos(az); return co >= 0 ? lerp(0.15, 0.228, co) : lerp(0.15, 0.06, -co); };
  const N = 6, aneis = [];
  for (let i = 0; i < N; i++) { const t = i / (N - 1) * 0.92; aneis.push(Array.from({ length: 10 }, (_, j) => { const az = (j / 10) * 2 * PI; return pontoCab(az, lerp(base(az), 0.298, t), 0, esc); })); }
  const m = costurar(aneis, { tampaIni: false, tampaFim: false, fechada: false }); const topo = m.P.length; m.P.push(V(0, Y0 + TOPO * 1.0 + 0.012, -0.022)); const b = (N - 1) * 10;
  for (let j = 0; j < 10; j++) m.T.push([topo, b + j, b + (j + 1) % 10]);
  const ini = m.P.length; m.P.push(aneis[0].reduce((s, p) => s.add(p), V()).divideScalar(10).add(V(0, 0.03, 0))); for (let j = 0; j < 10; j++) m.T.push([ini, (j + 1) % 10, j]); // fundo (dentro da cabeça)
  return orientarFora(m);
}
// Mecha: tubo de 4 lados ao longo de uma Bézier quadrática (raiz → controle → ponta), achatado contra a cabeça.
function mecha(p0, p1, p2, larg, esp = larg * 0.45) {
  const pts = [], rs = []; const N = 5; for (let i = 0; i < N; i++) { const t = i / (N - 1); const a = p0.clone().lerp(p1, t), b = p1.clone().lerp(p2, t); pts.push(a.lerp(b, t)); const k = lerp(1, 0.08, Math.pow(t, 1.4)); rs.push([larg * k, esp * Math.max(0.35, k)]); }
  const fora = p0.clone().sub(V(0, Y0 + 0.16, -0.01)).setY(0); return tubo(pts, rs, { n: 4, frente: fora.lengthSq() > 1e-6 ? fora.normalize() : V(0, 0, 1) });
}
function cabelo(estilo, rng) {
  const out = []; if (estilo === 'careca') return out;
  if (estilo === 'afro') { out.push(calota(1.06)); out.push(em(ico(0.165, 1), V(0, Y0 + 0.24, -0.07), null, V(1.1, 0.95, 0.95))); return out; } // atrás e acima: o rosto fica livre
  out.push(calota(estilo === 'rabo' || estilo === 'coque' ? 1.06 : 1.08));
  const M = (az, yr, dAz, dy, sai, larg, curva = 0.02) => { const p0 = pontoCab(az, yr, 0.004); const p2 = pontoCab(az + dAz, yr + dy, sai); const p1 = p0.clone().lerp(p2, 0.5).add(p0.clone().sub(V(0, Y0 + 0.16, -0.01)).setY(0).normalize().multiplyScalar(curva)); out.push(mecha(p0, p1, p2, larg)); };
  // franja (comum a quase todos)
  const franja = estilo === 'rabo' || estilo === 'coque' ? [[-0.5, 0.35], [-0.15, 0.28], [0.25, 0.3]] : [[-0.62, 0.3], [-0.3, 0.26], [0.02, 0.24], [0.34, 0.27], [0.64, 0.3]];
  for (const [az, dAz] of franja) M(az, 0.29, dAz * 0.25, -0.085 - rng() * 0.02, 0.012, 0.034);
  const lados = (comp, n = 3) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) M(s * (1.0 + i * 0.32), 0.27, s * 0.12, -comp - rng() * 0.02, comp < 0.1 ? 0.004 : 0.016, 0.036, comp < 0.1 ? 0.006 : 0.02); }; // curtas: rente à cabeça
  const nuca = (comp) => { for (let i = 0; i < 5; i++) M(PI - 0.9 + i * 0.45, 0.26, 0, -comp - rng() * 0.02, 0.016, 0.04); };
  if (estilo === 'curto' || estilo === 'topete') { lados(0.1); nuca(0.15); if (estilo === 'topete') for (const az of [-0.25, 0.05, 0.3]) M(az, 0.285, 0, 0.06, 0.05, 0.04, 0.03); }
  else if (estilo === 'longo' || estilo === 'chanel') { const c = estilo === 'longo' ? 0.42 : 0.24; lados(c, 4); nuca(c + 0.02); for (let i = 0; i < 4; i++) M(PI - 0.6 + i * 0.4, 0.2, 0, -c, 0.02, 0.045); }
  else if (estilo === 'rabo') { lados(0.06, 2); const t0 = pontoCab(PI, 0.215, 0.01); out.push(em(toro(0.02, 0.008, 8, 4), t0, qE(PI / 2 - 0.4, 0, 0))); for (const dx of [-0.02, 0, 0.02]) { const p0 = t0.clone().add(V(dx, 0, -0.005)); out.push(mecha(p0, p0.clone().add(V(dx * 1.5, -0.04, -0.09)), p0.clone().add(V(dx * 2, -0.27, -0.06)), 0.03)); } }
  else if (estilo === 'coque') { lados(0.05, 2); const c = pontoCab(PI, 0.27, 0.035); out.push(em(ico(0.058, 0), c, null, V(1, 0.9, 1))); out.push(em(toro(0.032, 0.008, 8, 4), pontoCab(PI, 0.255, 0.006), qE(PI / 2 - 0.9, 0, 0))); }
  return out;
}

// ======================================================================== pessoa
export function criarPessoa(o = {}) {
  const rng = criarRng(o.semente ?? 1);
  const sexo = o.sexo === 'm' || o.sexo === 'masculino' ? 'm' : 'f';
  const C = CORPO[sexo], TR = TRONCO[sexo];
  const mat = o.mat || criarMateriais();
  const hex = (c) => '#' + new THREE.Color(c).getHexString();
  const corPele = typeof o.pele === 'number' && o.pele < 20 ? PALETAS.pele[o.pele] : o.pele ?? escolher(PALETAS.pele, rng);
  const corCabelo = typeof o.corCabelo === 'string' ? PALETAS.cabelo[o.corCabelo] : o.corCabelo ?? escolher(Object.values(PALETAS.cabelo).slice(0, 7), rng);
  const Mt = { pele: mat('Pele ' + hex(corPele), corPele, { rug: 0.72, jitter: 0.03, contorno: new THREE.Color(corPele).multiplyScalar(0.42).getHex() }), c: (n, cor, op = {}) => mat(n + ' ' + hex(cor), cor, op) };
  const cab = Mt.c('Cabelo', corCabelo, { rug: 0.6, jitter: 0.07 });
  const roupa = o.roupa || 'casual'; const R = roupas(roupa, sexo, Mt, o);
  const estiloCabelo = o.cabelo || escolher(sexo === 'f' ? ['longo', 'rabo', 'coque', 'chanel', 'afro'] : ['curto', 'topete', 'curto', 'afro', 'careca'], rng);
  const M = criarMontador(mat, { contorno: o.contorno !== false, semente: o.semente ?? 1, wMax: 0.006, corNoVertice: !!o.corNoVertice }); // em unidades de modelo (a raiz é escalada depois)

  // ---- ossos (pivôs em coordenadas de repouso)
  const raiz = new THREE.Group(); raiz.name = o.nome || 'Pessoa'; raiz.userData.pivoW = V();
  const B = {}; const s2 = (s) => (s > 0 ? 'E' : 'D');
  B.quadril = osso('quadril', raiz, V(0, 0.92, 0)); B.tronco = osso('tronco', B.quadril, V(0, 0.99, 0)); B.cabeca = osso('cabeca', B.tronco, V(0, 1.4, -0.01));
  const J = {};
  for (const s of [1, -1]) {
    const L = s2(s); J['ombro' + L] = V(s * C.ombro, 1.285, -0.015); J['cotovelo' + L] = V(s * (C.ombro + 0.012), 1.03, -0.025); J['punho' + L] = V(s * (C.ombro + 0.02), 0.8, -0.008);
    J['quadril' + L] = V(s * C.qx, 0.86, 0); J['joelho' + L] = V(s * (C.qx + 0.005), 0.47, 0.01); J['tornozelo' + L] = V(s * (C.qx + 0.01), 0.105, -0.012);
    B['braco' + L] = osso('braco' + L, B.tronco, J['ombro' + L]); B['ante' + L] = osso('ante' + L, B['braco' + L], J['cotovelo' + L]); B['mao' + L] = osso('mao' + L, B['ante' + L], J['punho' + L]);
    B['perna' + L] = osso('perna' + L, B.quadril, J['quadril' + L]); B['canela' + L] = osso('canela' + L, B['perna' + L], J['joelho' + L]); B['pe' + L] = osso('pe' + L, B['canela' + L], J['tornozelo' + L]);
  }

  // ---- tronco por faixas (quadril até 0,99; tronco de 0,975 para cima)
  const ysT = TR.map((r) => r[0]);
  const faixaTronco = (y0, y1, esc) => { const ys = [y0, ...ysT.filter((y) => y > y0 + 1e-4 && y < y1 - 1e-4), y1]; return costurar(ys.map((y) => secaoTronco(TR, y, esc))); };
  for (const f of R.tronco) {
    if (f.a < 0.99) M.add(B.quadril, f.mat, 'Corpo', faixaTronco(f.a, Math.min(f.b, 0.99), f.esc));
    if (f.b > 0.975) M.add(B.tronco, f.mat, 'Corpo', faixaTronco(Math.max(f.a, 0.975), f.b, f.esc));
  }
  // ---- membros: trilho de a (junta de cima) a b (de baixo), perfil [t, r], faixas de roupa
  const membro = (grupo, a, b, perfil, faixas, nome, frente = V(0, 0, 1)) => {
    const rAt = (t) => { let i = 0; while (i < perfil.length - 2 && t > perfil[i + 1][0]) i++; const [t0, r0] = perfil[i], [t1, r1] = perfil[i + 1]; return lerp(r0, r1, clamp((t - t0) / (t1 - t0))); };
    const ts0 = perfil.map((p) => p[0]); const tMin = ts0[0], tMax = ts0[ts0.length - 1];
    for (const f of faixas) {
      const lo = f.a <= 0 ? tMin : f.a, hi = f.b >= 1 ? tMax : f.b; const ts = [lo, ...ts0.filter((t) => t > lo + 1e-4 && t < hi - 1e-4), hi];
      M.add(grupo, f.mat, nome, tubo(ts.map((t) => a.clone().lerp(b, t)), ts.map((t) => rAt(t) * f.esc), { n: 8, frente }));
    }
  };
  for (const s of [1, -1]) {
    const L = s2(s); const [b0, b1, b2] = C.braco, [a0, a1, a2] = C.ante, [c0, c1, c2] = C.coxa, [k0, k1, k2] = C.canela;
    membro(B['braco' + L], J['ombro' + L], J['cotovelo' + L], [[-0.12, b0 * 0.55], [-0.05, b0], [0.45, b1], [1.0, b2]], R.braco, 'Braço');
    membro(B['ante' + L], J['cotovelo' + L], J['punho' + L], [[-0.07, a0 * 1.04], [0.35, a1 * 1.05], [1.0, a2]], R.ante, 'Antebraço');
    membro(B['perna' + L], J['quadril' + L], J['joelho' + L], [[-0.14, c0 * 0.7], [0.0, c0], [0.5, c1], [1.0, c2]], R.coxa, 'Coxa');
    membro(B['canela' + L], J['joelho' + L], J['tornozelo' + L], [[-0.06, k0 * 1.03], [0.3, k1], [1.0, k2]], R.canela, 'Canela');
    // mão
    const mao = R.mao === 'luva' ? Mt.c('Luva', o.corLuva ?? (roupa === 'astronauta' ? 0xe9ecef : 0x2b3038)) : Mt.pele; const kL = C.mao * (R.mao === 'luva' && roupa === 'astronauta' ? 1.25 : 1);
    const Mm = new THREE.Matrix4().makeTranslation(J['punho' + L].x, J['punho' + L].y, J['punho' + L].z).multiply(new THREE.Matrix4().makeScale(s, 1, 1));
    for (const p of malhaMao(o.dedos ?? 0.35, kL)) M.add(B['mao' + L], mao, 'Mão', aplicarM(p, Mm));
    // pé / calçado (local: origem no tornozelo, frente +Z)
    pe(B['pe' + L], J['tornozelo' + L], s);
  }
  function pe(g, T, _s) {
    const tipo = R.pe; const peT = (z, yc, rx, ryT, ryB, kz = 1) => anelPts(V(T.x, yc, T.z + z * kz), V(1, 0, 0), V(0, 1, 0), 8, rx, ryT, ryB);
    const bota = tipo === 'bota', k = bota && roupa === 'astronauta' ? 1.3 : bota ? 1.12 : 1;
    const solaMat = Mt.c('Sola', tipo === 'tenis' ? 0xf4f4f0 : 0x2b2621), calc = tipo === 'tenis' ? Mt.c('Tênis', o.corTenis ?? 0xd8452f) : bota ? Mt.c('Bota', o.corBota ?? (roupa === 'astronauta' ? 0xdfe3e7 : 0x3a3f47)) : Mt.pele;
    const desc = tipo === 'descalco' || tipo === 'chinelo';
    const solo = desc ? 0.012 : 0.022;
    const corpoPe = costurar([peT(-0.062, solo + 0.04, 0.032 * k, 0.03 * k, 0.03), peT(-0.03, solo + 0.05, 0.04 * k, 0.045 * k, 0.04), peT(0.04, solo + 0.035, 0.044 * k, 0.03 * k, 0.03), peT(0.11, solo + 0.026, 0.045 * k, 0.022 * k, 0.022), peT(0.16, solo + 0.02, 0.036 * k, 0.016 * k, 0.016)], {});
    M.add(g, calc, 'Pé', corpoPe);
    const cano = bota ? (roupa === 'astronauta' ? 0.28 : 0.24) : desc ? 0.12 : 0.14;
    M.add(g, calc, 'Pé', tubo([V(T.x, solo + 0.03, T.z - 0.012), V(T.x, cano, T.z - 0.006)], [[0.042 * k, 0.046 * k], [0.04 * k * (bota ? 1.08 : 0.95), 0.044 * k]], { n: 8 }));
    if (!desc || tipo === 'chinelo') {
      const w = 0.05 * k, zs = [-0.07, -0.03, 0.05, 0.12, 0.18].map((z) => z * (bota ? 1.05 : 1)); const pts = [...zs.map((z, i) => [w * [0.75, 0.95, 1, 0.95, 0.6][i], z]), ...[...zs].reverse().map((z, i) => [-w * [0.6, 0.95, 1, 0.95, 0.75][i], z])];
      const sola = prisma(pts.map(([x, z]) => [x, -z]), tipo === 'chinelo' ? 0.012 : 0.022); aplicarM(sola, new THREE.Matrix4().makeRotationX(-PI / 2)); M.add(g, tipo === 'chinelo' ? Mt.c('Chinelo', o.corChinelo ?? 0x3fb8af) : solaMat, 'Sola', em(sola, V(T.x, (tipo === 'chinelo' ? 0.006 : 0.011), T.z)));
      if (tipo === 'chinelo') { const c0 = V(T.x, 0.02, T.z + 0.1); for (const sx of [-1, 1]) M.add(g, Mt.c('Chinelo', o.corChinelo ?? 0x3fb8af), 'Sola', haste(c0, V(T.x + sx * 0.04, 0.012, T.z + 0.02), 0.005, 0.005, 4)); }
      if (tipo === 'tenis') M.add(g, Mt.c('Detalhe do tênis', 0xf4f4f0), 'Pé', faixaLaco(anelPts(V(T.x, 0.13, T.z - 0.008), V(1, 0, 0), V(0, 0, 1), 8, 0.039, 0.043), 0.014, 0.004));
    }
  }

  // ---- cabeça (sem escala → escala do rosto) e rosto
  const escC = o.cabeca ?? 1.1; const MC = new THREE.Matrix4().makeTranslation(0, Y0, 0).multiply(new THREE.Matrix4().makeScale(escC, escC, escC)).multiply(new THREE.Matrix4().makeTranslation(0, -Y0, 0));
  const nC = (m) => aplicarM(m, MC);
  const cabM = malhaCabeca(C.queixo); M.add(B.cabeca, Mt.pele, 'Cabeça', nC(malhaCabeca(C.queixo)));
  M.add(B.cabeca, Mt.pele, 'Pescoço', tubo([V(0, 1.3, -0.012), V(0, Y0 + 0.05, -0.012)], [C.pescoco, C.pescoco * 0.95], { n: 6 }));
  // nariz (cunha) e orelhas
  { const fz = (yr) => perfilCab(yr).cz + perfilCab(yr).rzF; const nz = orientarFora({ P: [V(0, Y0 + 0.1, fz(0.1) + 0.011), V(0, Y0 + 0.132, fz(0.132) + 0.001), V(0.0095, Y0 + 0.095, fz(0.095) + 0.0005), V(-0.0095, Y0 + 0.095, fz(0.095) + 0.0005), V(0, Y0 + 0.115, fz(0.115) - 0.02)], T: [[1, 2, 0], [1, 0, 3], [2, 3, 0], [4, 2, 1], [4, 1, 3], [4, 3, 2]] }); nz.semContorno = true; M.add(B.cabeca, Mt.pele, 'Nariz', nC(nz)); }
  for (const s of [1, -1]) { const ore = prisma([[0, 0], [0.016, 0.01], [0.02, 0.036], [0.008, 0.052], [-0.006, 0.034]], 0.011); M.add(B.cabeca, Mt.pele, 'Orelha', nC(em(ore, pontoCab(s * PI / 2, 0.1, -0.006).add(V(0, 0, -0.012)), qE(0, -s * PI / 2 + s * 0.3, 0)))); }
  // olhos geométricos (polígonos projetados no rosto): esclera, íris, pupila, brilho, traço dos cílios
  const corOlho = o.corOlho ?? escolher([0x3a6fd8, 0x4a8a3a, 0x6b4428, 0x2d2a26, 0x7b5cff, 0x2bb3c0], rng);
  const mO = { branco: Mt.c('Olho', 0xf6f5f8, { rug: 0.4, semContorno: true, jitter: 0 }), iris: Mt.c('Íris', corOlho, { semContorno: true, jitter: 0, emissivo: corOlho, emInt: 0.12 }), pupila: Mt.c('Pupila', 0x14101a, { semContorno: true, jitter: 0 }), brilho: Mt.c('Brilho do olho', 0xffffff, { semContorno: true, jitter: 0, emissivo: 0xffffff, emInt: 0.6 }), traco: Mt.c('Cílios', 0x231c26, { semContorno: true, jitter: 0 }), boca: Mt.c('Boca', sexo === 'f' ? 0xc4505a : 0x8a3e3a, { semContorno: true, jitter: 0 }), sobr: Mt.c('Sobrancelha', new THREE.Color(corCabelo).multiplyScalar(0.7).getHex(), { semContorno: true, jitter: 0 }) };
  const ey = Y0 + 0.155, ex = 0.046, ew = 0.03, eh = 0.022 * (sexo === 'f' ? 1.08 : 1);
  const amendoa = (n = 14) => { const pts = []; for (let i = 0; i <= n; i++) { const X = -0.95 + 1.9 * (i / n); const q = Math.max(0, 1 - X * X); pts.push([X, 0.64 * Math.pow(q, 0.55) + 0.1 * X * q]); } for (let i = n - 1; i > 0; i--) { const X = -0.95 + 1.9 * (i / n); const q = Math.max(0, 1 - X * X); pts.push([X, -0.56 * Math.pow(q, 0.75) + 0.04 * X * q]); } return pts; };
  const oval = (cx, cy, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const tracoSup = () => { const pts = [], n = 10, esp = sexo === 'f' ? 0.24 : 0.15; for (let i = 0; i <= n; i++) { const X = -0.95 + 1.95 * (i / n); const q = Math.max(0, 1 - X * X); pts.push([X, 0.64 * Math.pow(q, 0.55) + 0.1 * X * q - 0.04]); } const top = []; for (let i = n; i >= 0; i--) { const X = -0.95 + 1.95 * (i / n); const q = Math.max(0, 1 - X * X); top.push([X + (sexo === 'f' && i === n ? 0.18 : 0), 0.64 * Math.pow(q, 0.55) + 0.1 * X * q + esp * Math.pow(q, 0.3) + (sexo === 'f' && i === n ? 0.16 : 0)]); } return [...pts, ...top]; };
  for (const s of [1, -1]) {
    const mapa = (u, v) => V(s * ex + s * u * ew, ey + v * eh, 0.3); const espelho = (pts) => (s > 0 ? pts : pts.map(([u, v]) => [u, v]).reverse());
    const D = (pts, m, sai, nome) => { const d = decalPoligono(cabM, espelho(pts), mapa, { sai }); d.semContorno = true; M.add(B.cabeca, m, nome, nC(d)); };
    D(amendoa(), mO.branco, 0.0006, 'Olho'); D(oval(0.02, -0.04, 0.5, 0.6, 10), mO.iris, 0.0011, 'Íris'); D(oval(0.02, -0.06, 0.22, 0.3, 8), mO.pupila, 0.0015, 'Pupila');
    D(oval(-0.22, 0.2, 0.14, 0.14, 6), mO.brilho, 0.0019, 'Brilho do olho'); D(tracoSup(), mO.traco, 0.0013, 'Cílios');
    D([[-0.85, 1.55], [0.9, 1.72 + (sexo === 'm' ? -0.06 : 0)], [0.85, 1.92], [-0.8, 1.78]], mO.sobr, 0.0008, 'Sobrancelha');
  }
  { const pts = []; for (let i = 0; i <= 8; i++) { const u = -1 + 2 * (i / 8); pts.push([u, 0.35 * u * u]); } for (let i = 8; i >= 0; i--) { const u = -1 + 2 * (i / 8); pts.push([u * 0.9, 0.35 * u * u - (sexo === 'f' ? 0.55 : 0.4) * (1 - u * u)]); }
    const d = decalPoligono(cabM, pts, (u, v) => V(u * 0.017, Y0 + 0.07 + v * 0.008, 0.3), { sai: 0.0008 }); d.semContorno = true; M.add(B.cabeca, mO.boca, 'Boca', nC(d)); }
  // cabelo (no astronauta, só estilos que cabem no capacete)
  const estiloFinal = roupa === 'astronauta' && ['longo', 'afro', 'topete'].includes(estiloCabelo) ? (sexo === 'f' ? 'coque' : 'curto') : estiloCabelo;
  for (const m of cabelo(estiloFinal, rng)) M.add(B.cabeca, cab, 'Cabelo', nC(m));

  // ---- extras de roupa
  const zF = (y, esc = 1) => { const sc = secaoTronco(TR, y, esc); return sc[0].z; }, zB = (y, esc = 1) => secaoTronco(TR, y, esc)[4].z;
  const ex2 = new Set(R.extras);
  if (ex2.has('gola')) M.add(B.tronco, Mt.c('Camiseta', o.cor1 ?? (sexo === 'f' ? 0xf27b35 : 0x3fb8af)), 'Gola', faixaLaco(secaoTronco(TR, 1.335, 1.05).map((p) => p.clone()), 0.016, 0.006));
  if (ex2.has('alcas')) { const tec = Mt.c('Roupa de banho', o.cor1 ?? 0xff5f7a); for (const s of [1, -1]) { const pf = secaoTronco(TR, 1.2, 1.03)[s > 0 ? 1 : 7], pb = secaoTronco(TR, 1.2, 1.03)[s > 0 ? 3 : 5]; const topo = V(s * 0.085, 1.338, -0.012); M.add(B.tronco, tec, 'Alça', haste(pf, topo, 0.005, 0.005, 4), haste(topo, pb, 0.005, 0.005, 4)); } }
  if (ex2.has('cordao')) M.add(B.quadril, Mt.c('Cordão', 0xf4f4f0), 'Cordão', haste(V(-0.012, 0.925, zF(0.925, 1.05)), V(-0.006, 0.87, zF(0.925, 1.05) + 0.006), 0.003, 0.003, 4), haste(V(0.012, 0.925, zF(0.925, 1.05)), V(0.008, 0.875, zF(0.925, 1.05) + 0.006), 0.003, 0.003, 4));
  if (ex2.has('golaAlta')) M.add(B.tronco, Mt.c('Detalhe do macacão', o.cor2 ?? 0x2ad4ff), 'Gola', faixaLaco(secaoTronco(TR, 1.33, 1.12), 0.04, 0.008));
  if (ex2.has('cinto')) { const ci = Mt.c('Cinto', o.corCinto ?? 0x2b3038); M.add(B.quadril, ci, 'Cinto', faixaLaco(secaoTronco(TR, 0.94, 1.07), 0.035, 0.008)); M.add(B.quadril, Mt.c('Fivela', 0xd3d9df, { metal: 0.6, rug: 0.35 }), 'Fivela', em(caixaC(0.05, 0.036, 0.012), V(0, 0.94, zF(0.94, 1.07) + 0.008))); }
  if (ex2.has('faixaPeito')) M.add(B.tronco, Mt.c('Detalhe do macacão', o.cor2 ?? 0x2ad4ff), 'Faixa', faixaLaco(secaoTronco(TR, 1.18, 1.07), 0.03, 0.005));
  if (ex2.has('cintura')) M.add(B.quadril, Mt.c('Faixa do traje', o.cor2 ?? 0xf26b1d), 'Cintura', faixaLaco(secaoTronco(TR, 0.97, 1.14), 0.05, 0.012));
  if (ex2.has('painelPeito')) { const pz = zF(1.12, 1.13); M.add(B.tronco, Mt.c('Painel do traje', 0x8e9aa6, { metal: 0.3 }), 'Painel', em(caixaC(0.13, 0.085, 0.045), V(0, 1.12, pz + 0.012)));
    [[0xd23c3c, -0.035], [0xf2c94c, 0], [0x3ef08a, 0.035]].forEach(([c, x], i) => M.add(B.tronco, Mt.c('Botão ' + i, c, { emissivo: c, emInt: 0.5 }), 'Botão', em(cilindro(0.01, 0.01, 0.012, 8), V(x, 1.12, pz + 0.033), qE(PI / 2, 0, 0)))); }
  if (ex2.has('mochila')) { const bz = zB(1.12, 1.13); const mo = Mt.c('Mochila do traje', o.corMochila ?? 0xe3e7eb); M.add(B.tronco, mo, 'Mochila', em(caixaC(0.3, 0.4, 0.14, 0.035), V(0, 1.11, bz - 0.06)));
    M.add(B.tronco, Mt.c('Faixa do traje', o.cor2 ?? 0xf26b1d), 'Mochila', em(caixaC(0.24, 0.05, 0.02), V(0, 1.24, bz - 0.135))); for (const s of [1, -1]) M.add(B.tronco, Mt.c('Mangueira', 0x8e9aa6), 'Mangueira', tubo([V(s * 0.12, 1.2, bz - 0.04), V(s * 0.16, 1.3, bz + 0.02), V(s * 0.12, 1.37, 0.03)], [0.012, 0.012, 0.012], { n: 6 })); }
  if (ex2.has('emblema')) { const corE = o.corDestaque ?? 0x2f6fd8; const p = J.ombroE.clone().lerp(J.cotoveloE, 0.22).add(V(C.braco[0] * 1.32 + 0.002, 0, 0)); const m = em(placa([[V(0, -0.025, -0.03), V(0, -0.025, 0.03)], [V(0, 0.025, -0.03), V(0, 0.025, 0.03)]], 0.004), p.clone().sub(J.ombroE).add(J.ombroE)); M.add(B.bracoE, Mt.c('Emblema', corE), 'Emblema', m); }
  if (ex2.has('capacete')) {
    const cc = V(0, Y0 + 0.17 * escC, -0.005); const r = 0.205 * escC / 1.1;
    const vid = o.visor === 'dourado' ? Mt.c('Visor dourado', 0xd9a441, { metal: 0.8, rug: 0.2, semContorno: true }) : mat('Visor do capacete', 0xbfe6ff, { transparente: true, opacidade: 0.22, rug: 0.05 });
    const dom = new THREE.SphereGeometry(r, 14, 10, 0, 2 * PI, 0, PI * 0.8); const dm = { P: [], T: [] }; { const p = dom.attributes.position, ix = dom.index.array; for (let i = 0; i < p.count; i++) dm.P.push(V().fromBufferAttribute(p, i).add(cc)); for (let i = 0; i < ix.length; i += 3) dm.T.push([ix[i], ix[i + 1], ix[i + 2]]); }
    M.add(B.cabeca, vid, 'Capacete', dm);
    const yAro = cc.y - r * Math.cos(PI * 0.2); M.add(B.cabeca, Mt.c('Aro do capacete', 0xc0c7cf, { metal: 0.6, rug: 0.35 }), 'Aro do capacete', em(toro(r * Math.sin(PI * 0.8) + 0.004, 0.016, 16, 5), V(0, yAro, -0.005), qE(PI / 2, 0, 0)));
    M.add(B.tronco, Mt.c('Gola do traje', o.cor2 ?? 0xf26b1d), 'Gola do traje', faixaLaco(anelPts(V(0, 1.335, -0.012), V(1, 0, 0), V(0, 0, 1), 10, 0.15, 0.13), 0.04, 0.02));
    M.add(B.cabeca, Mt.c('Lâmpada do capacete', 0xfff3c4, { emissivo: 0xfff3c4, emInt: 1.4 }), 'Lâmpada', em(cilindro(0.012, 0.014, 0.02, 8), cc.clone().add(V(r * 0.72, r * 0.45, r * 0.4)), qE(0.6, 0, -0.9)));
  }
  M.montar();

  const ossos = B; const alt = o.altura ?? (sexo === 'f' ? 1.68 : 1.76); raiz.scale.setScalar(alt / 1.75);
  const posar = (nome = 'repouso', t = 0) => { for (const k of Object.keys(B)) B[k].rotation.set(0, 0, 0); const P = typeof nome === 'string' ? poseAnimada(nome, t) : nome; for (const [k, r] of Object.entries(P)) if (B[k]) B[k].rotation.set(r[0], r[1], r[2], 'XYZ'); };
  posar(o.pose || 'repouso');
  raiz.userData = { ...raiz.userData, tipo: 'pessoa', sexo, roupa, cabelo: estiloFinal, altura: alt, alturaOlhos: (ey + 0.0) * alt / 1.75 };
  if (o.fundido) { const f = fundir(raiz); f.scale.copy(raiz.scale); return { raiz: f, ossos: null, posar: () => {}, info: raiz.userData }; }
  return { raiz, ossos, posar, info: raiz.userData };
}
