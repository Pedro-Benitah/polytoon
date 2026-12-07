// Gera GLBs de amostra do kit (pessoas e objetos) numa pasta de saída.
//   npm run samples -- <saída> [filtro]
import * as THREE from 'three';
import { criarPessoa } from '../src/pessoa.js';
import { exportarGLB } from '../src/exportar.mjs';
import { aoChao, criarMateriais } from '../src/nucleo.js';
import * as OBJ from '../src/objetos.js';
const saida = process.argv[2] || 'amostras'; const filtro = process.argv[3] || '';
const lista = {
  'pessoa-f-astronauta': () => criarPessoa({ sexo: 'f', roupa: 'astronauta', pele: 2, cabelo: 'coque', corCabelo: 'castanhoEsc', semente: 3, pose: 'aceno' }).raiz,
  'pessoa-m-astronauta': () => criarPessoa({ sexo: 'm', roupa: 'astronauta', pele: 5, cabelo: 'curto', corCabelo: 'preto', semente: 4, pose: 'A', visor: 'dourado' }).raiz,
  'pessoa-f-banho': () => criarPessoa({ sexo: 'f', roupa: 'banho', pele: 3, cabelo: 'longo', corCabelo: 'loiro', semente: 5, pose: 'maosNaCintura' }).raiz,
  'pessoa-f-biquini': () => criarPessoa({ sexo: 'f', roupa: 'banho', estilo: 'biquini', cor1: 0x3fb8af, pele: 1, cabelo: 'rabo', corCabelo: 'ruivo', semente: 6, pose: 'A' }).raiz,
  'pessoa-m-banho': () => criarPessoa({ sexo: 'm', roupa: 'banho', pele: 1, cabelo: 'topete', corCabelo: 'castanho', semente: 7, pose: 'A' }).raiz,
  'pessoa-m-casual': () => criarPessoa({ sexo: 'm', roupa: 'casual', pele: 4, cabelo: 'afro', corCabelo: 'preto', semente: 8, pose: 'apontar' }).raiz,
  'pessoa-f-macacao': () => criarPessoa({ sexo: 'f', roupa: 'macacao', cor1: 0xeef2f5, cor2: 0xff3ea5, brilho: true, pele: 0, cabelo: 'chanel', corCabelo: 'platinado', semente: 9, pose: 'repouso' }).raiz,
};
// Rostos: só o osso da cabeça (para revisar olhos, boca e cabelo de perto).
const rosto = (o) => () => { const p = criarPessoa({ ...o, pose: 'repouso' }); const g = new THREE.Group(); g.add(p.ossos.cabeca); return g; };
Object.assign(lista, {
  'rosto-f-longo': rosto({ sexo: 'f', roupa: 'banho', pele: 3, cabelo: 'longo', corCabelo: 'loiro', semente: 5 }),
  'rosto-f-rabo': rosto({ sexo: 'f', roupa: 'banho', pele: 1, cabelo: 'rabo', corCabelo: 'ruivo', semente: 6 }),
  'rosto-m-afro': rosto({ sexo: 'm', roupa: 'casual', pele: 4, cabelo: 'afro', corCabelo: 'preto', semente: 8 }),
  'rosto-m-topete': rosto({ sexo: 'm', roupa: 'banho', pele: 1, cabelo: 'topete', corCabelo: 'castanho', semente: 7 }),
  'rosto-f-astronauta': rosto({ sexo: 'f', roupa: 'astronauta', pele: 2, cabelo: 'coque', corCabelo: 'castanhoEsc', semente: 3 }),
  'rosto-f-coque': rosto({ sexo: 'f', roupa: 'casual', pele: 6, cabelo: 'coque', corCabelo: 'preto', semente: 11 }),
});
const mat = criarMateriais(); // compartilhados: mesma cor → mesmo material em todos os objetos
Object.assign(lista, {
  'nave-foguete-atompunk': () => OBJ.criarFoguete({ mat }),
  'nave-foguete-chama': () => OBJ.criarFoguete({ mat, chama: true, corDestaque: 0x3fb8af }),
  'nave-disco': () => OBJ.criarDisco({ mat }),
  'nave-futurista': () => OBJ.criarNave({ mat }),
  'ilha': () => OBJ.criarIlha({ mat, semente: 2 }),
  'tec-computador-atompunk': () => OBJ.criarComputadorRetro({ mat }),
  'tec-computador-futurista': () => OBJ.criarComputadorRetro({ mat, tema: 'futurista' }),
  'tec-console-atompunk': () => OBJ.criarConsole({ mat }),
  'tec-console-futurista': () => OBJ.criarConsole({ mat, tema: 'futurista' }),
  'tec-painel-atompunk': () => OBJ.criarPainel({ mat }),
  'tec-painel-futurista': () => OBJ.criarPainel({ mat, tema: 'futurista' }),
  'tec-rack-atompunk': () => OBJ.criarRack({ mat }),
  'tec-rack-futurista': () => OBJ.criarRack({ mat, tema: 'futurista' }),
  'egg-pato': () => OBJ.criarEasterEgg('pato', { mat }),
  'egg-robo': () => OBJ.criarEasterEgg('robo', { mat }),
  'egg-planeta': () => OBJ.criarEasterEgg('planeta', { mat }),
  'egg-cristal': () => OBJ.criarEasterEgg('cristal', { mat }),
  'egg-gato': () => OBJ.criarEasterEgg('gato', { mat }),
  'egg-disco': () => OBJ.criarEasterEgg('disco', { mat }),
  'cena-sala-atompunk': () => { const a = criarPessoa({ sexo: 'm', roupa: 'macacao', cor1: 0xf2e6c9, cor2: 0xf27b35, pele: 3, semente: 21, pose: 'digitar' }).raiz; a.position.set(0.8, 0, -1.05); a.rotation.y = PI; const b = criarPessoa({ sexo: 'f', roupa: 'casual', pele: 1, cabelo: 'rabo', semente: 22, pose: 'apontar' }).raiz; b.position.set(1.6, 0, 1.2); b.rotation.y = -2.4; return OBJ.criarAmbienteTech({ mat, pessoas: [a, b] }); },
  'cena-sala-futurista': () => { const a = criarPessoa({ sexo: 'f', roupa: 'astronauta', pele: 4, semente: 23, pose: 'aceno' }).raiz; a.position.set(1.5, 0, 0.8); a.rotation.y = -0.6; return OBJ.criarAmbienteTech({ mat, tema: 'futurista', easterEgg: 'robo', pessoas: [a] }); },
  'cena-ilha-banhistas': () => { const g = OBJ.criarIlha({ mat, semente: 2, palmeiras: 3 }); const ps = [criarPessoa({ sexo: 'f', roupa: 'banho', estilo: 'biquini', cor1: 0xffd43b, pele: 2, semente: 31, pose: 'aceno' }), criarPessoa({ sexo: 'm', roupa: 'banho', pele: 5, semente: 32, pose: 'maosNaCintura' }), criarPessoa({ sexo: 'f', roupa: 'banho', cor1: 0x7b5cff, pele: 5, cabelo: 'afro', semente: 33, pose: 'A' })];
    ps.forEach((p, i) => { const a = 0.6 + i * 0.55; p.raiz.position.set(Math.sin(a) * 5.4, 0.2, Math.cos(a) * 5.4); p.raiz.rotation.y = a; g.add(p.raiz); }); const pato = OBJ.criarEasterEgg('pato', { mat }); pato.position.set(Math.sin(2.5) * 5.9, 0.12, Math.cos(2.5) * 5.9); g.add(pato); return g; },
});
const PI = Math.PI;
let ok = 0;
for (const [nome, fn] of Object.entries(lista)) {
  if (filtro && !nome.includes(filtro)) continue;
  const t0 = Date.now(); const obj = fn(); if (!nome.startsWith('cena') && !nome.startsWith('ilha')) aoChao(obj);
  let tri = 0, cont = 0; obj.traverse((o) => { if (o.isMesh) { const n = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; if (o.userData.contorno) cont += n; else tri += n; } });
  const b = await exportarGLB(obj, `${saida}/${nome}.glb`); ok++;
  const box = new THREE.Box3().setFromObject(obj); const s = box.getSize(new THREE.Vector3());
  console.log(nome.padEnd(22), 'tri', String(tri).padStart(6), 'contorno', String(cont).padStart(6), 'alt', s.y.toFixed(2), (b / 1024).toFixed(0) + ' KB', (Date.now() - t0) + ' ms');
}
console.log('ok', ok);
