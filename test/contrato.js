// Contrato do kit: roda todas as fábricas e confere, por modelo:
//  1. geometria válida (sem NaN, sem malha vazia);  2. base no chão (min y ≈ 0) e altura dentro da faixa esperada;
//  3. estilo: toda malha opaca tem cor por vértice e normal por face, e toda peça com contorno tem casco "Contorno";
//  4. orçamento de triângulos;  5. peças soltas: componentes conectados (vértices soldados) cujas caixas não encostam
//     em nada ligado ao chão (BFS a partir das peças que tocam y ≈ 0). Pega peça flutuando, não pega interpenetração.
//   Usado por test/contrato.test.mjs (node --test) e por scripts/testar.mjs (tabela no terminal).
import * as THREE from 'three';
import { criarPessoa } from '../src/pessoa.js';
import * as OBJ from '../src/objetos.js';
import { aoChao, criarMateriais } from '../src/nucleo.js';

const mat = criarMateriais();
const P = (o) => () => aoChao(criarPessoa({ mat, ...o }).raiz);
const O = (f, o = {}) => () => aoChao(f({ mat, ...o }));
// [nome, fábrica, altura mín, altura máx, triângulos máx (sem contorno)]
export const CASOS = [
  ['pessoa f astronauta', P({ sexo: 'f', roupa: 'astronauta', pose: 'aceno' }), 1.6, 1.95, 6000],
  ['pessoa m astronauta', P({ sexo: 'm', roupa: 'astronauta' }), 1.7, 2.0, 6000],
  ['pessoa f banho', P({ sexo: 'f', roupa: 'banho', cabelo: 'longo' }), 1.55, 1.8, 5000],
  ['pessoa f biquíni', P({ sexo: 'f', roupa: 'banho', estilo: 'biquini', cabelo: 'rabo' }), 1.55, 1.8, 5000],
  ['pessoa m banho', P({ sexo: 'm', roupa: 'banho', estilo: 'sunga', cabelo: 'careca' }), 1.65, 1.9, 5000],
  ['pessoa m casual', P({ sexo: 'm', roupa: 'casual', cabelo: 'afro', pose: 'apontar' }), 1.65, 1.95, 5000],
  ['pessoa f macacão', P({ sexo: 'f', roupa: 'macacao', cabelo: 'chanel', brilho: true }), 1.55, 1.8, 5000],
  ['pessoa m sentado', P({ sexo: 'm', roupa: 'casual', pose: 'sentado' }), 0.9, 1.5, 5000],
  ['pessoa cor no vértice', P({ sexo: 'f', roupa: 'astronauta', corNoVertice: true }), 1.6, 1.95, 6000],
  ['pessoa fundida', P({ sexo: 'm', roupa: 'banho', corNoVertice: true, fundido: true }), 1.65, 1.9, 5000],
  ['foguete', O(OBJ.criarFoguete), 3.0, 3.6, 3000], ['foguete futurista', O(OBJ.criarFoguete, { tema: 'futurista' }), 3.0, 3.6, 3000],
  ['disco', O(OBJ.criarDisco), 1.2, 1.7, 3000], ['nave', O(OBJ.criarNave), 1.5, 2.2, 3000],
  ['ilha', O(OBJ.criarIlha, { mar: false }), 2.5, 7, 12000], ['palmeira', O(OBJ.criarPalmeira), 2.4, 4.2, 2000],
  ['computador atompunk', O(OBJ.criarComputadorRetro), 0.55, 0.8, 3000], ['computador neon', O(OBJ.criarComputadorRetro, { tema: 'neon' }), 0.55, 0.8, 3000],
  ['console', O(OBJ.criarConsole), 1.5, 1.7, 3000], ['console futurista', O(OBJ.criarConsole, { tema: 'futurista' }), 1.5, 1.7, 3000],
  ['painel', O(OBJ.criarPainel), 0.85, 0.95, 3000], ['painel futurista', O(OBJ.criarPainel, { tema: 'futurista' }), 0.85, 0.95, 3000],
  ['rack', O(OBJ.criarRack), 1.85, 1.95, 2000], ['rack futurista', O(OBJ.criarRack, { tema: 'futurista' }), 1.85, 1.95, 2000],
  ['mesa', O(OBJ.criarMesa), 0.7, 0.8, 500],
  ['console cor no vértice', O(OBJ.criarConsole, { corNoVertice: true }), 1.5, 1.7, 3000],
  ...['pato', 'robo', 'planeta', 'cristal', 'gato', 'disco'].map((t) => ['easter egg ' + t, () => aoChao(OBJ.criarEasterEgg(t, { mat })), 0.05, 0.35, 1500])
];

export function analisar(obj) {
  obj.updateMatrixWorld(true);
  let tri = 0, cont = 0, nan = 0; const erros = []; const comps = [];
  obj.traverse((o) => {
    if (!o.isMesh) return; const g = o.geometry; const p = g.attributes.position; const n = g.index ? g.index.count / 3 : p.count / 3;
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) { nan++; break; }
    if (o.userData.contorno) { cont += n; return; }
    tri += n; if (!n) erros.push('malha vazia: ' + o.name);
    const m = o.material; if (m.transparent) return;
    if (!g.attributes.color) erros.push('sem cor por vértice: ' + o.name);
    if (g.index) erros.push('indexada (sem facetas): ' + o.name);
    const temCasco = o.parent.children.some((c) => c.userData.contorno && c !== o);
    if (!m.userData?.semContorno && !temCasco) erros.push('sem contorno: ' + o.name + ' / ' + m.name);
    // componentes: solda por posição (mundo) e une triângulos que compartilham vértice
    const W = []; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); W.push(v.clone()); }
    const id = new Map(); const chave = (q) => Math.round(q.x * 2e3) + ',' + Math.round(q.y * 2e3) + ',' + Math.round(q.z * 2e3);
    const pai = []; const raiz = (a) => { while (pai[a] !== a) a = pai[a] = pai[pai[a]]; return a; };
    const vid = W.map((q) => { const k = chave(q); if (!id.has(k)) { id.set(k, id.size); pai.push(pai.length); } return id.get(k); });
    for (let t = 0; t < p.count; t += 3) { const a = raiz(vid[t]), b = raiz(vid[t + 1]), c = raiz(vid[t + 2]); pai[b] = a; pai[raiz(c)] = a; }
    const caixas = new Map(); for (let i = 0; i < W.length; i++) { const r = raiz(vid[i]); if (!caixas.has(r)) caixas.set(r, new THREE.Box3()); caixas.get(r).expandByPoint(W[i]); }
    for (const b of caixas.values()) comps.push({ b, nome: o.name });
  });
  const box = new THREE.Box3(); for (const c of comps) box.union(c.b); const tam = box.getSize(new THREE.Vector3());
  const tol = Math.max(0.002, 0.004 * Math.max(tam.x, tam.y, tam.z));
  const lig = comps.map((c) => c.b.min.y <= box.min.y + tol); const fila = comps.map((_, i) => i).filter((i) => lig[i]);
  while (fila.length) { const i = fila.pop(); const bi = comps[i].b.clone().expandByScalar(tol); comps.forEach((c, j) => { if (!lig[j] && bi.intersectsBox(c.b)) { lig[j] = true; fila.push(j); } }); }
  const soltas = comps.filter((_, i) => !lig[i]);
  return { tri, cont, nan, erros, soltas, box, tam };
}

// Roda um caso e devolve { r, problemas, ms }.
export function verificar([nome, f, hMin, hMax, triMax]) {
  const t0 = performance.now(); const r = analisar(f()); const ms = performance.now() - t0; const prob = [...new Set(r.erros)];
  if (r.nan) prob.push('NaN na geometria');
  if (Math.abs(r.box.min.y) > 0.01) prob.push('base fora do chão: min y = ' + r.box.min.y.toFixed(3));
  if (r.tam.y < hMin || r.tam.y > hMax) prob.push(`altura ${r.tam.y.toFixed(2)} fora de [${hMin}, ${hMax}]`);
  if (r.tri > triMax) prob.push(`triângulos ${r.tri} > ${triMax}`);
  if (!r.cont) prob.push('nenhum casco de contorno');
  if (r.soltas.length) prob.push(`${r.soltas.length} peça(s) solta(s): ` + [...new Set(r.soltas.map((s) => s.nome))].slice(0, 5).join(', '));
  return { nome, r, problemas: prob, ms };
}
