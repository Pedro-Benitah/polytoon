// Demo do polytoon no navegador: tudo é gerado por código na hora (nenhum arquivo 3D é baixado).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  criarPessoa, criarMateriais, aoChao, criarFoguete, criarDisco, criarNave, criarIlha, criarComputadorRetro,
  criarConsole, criarPainel, criarRack, criarEasterEgg, criarAmbienteTech
} from '../src/index.js';

const $ = (id) => document.getElementById(id);
const palco = $('palco');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
palco.appendChild(renderer.domElement);

const cena = new THREE.Scene();
cena.background = new THREE.Color(0xdfe6ea);
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
const controles = new OrbitControls(camera, renderer.domElement);
controles.enableDamping = true;
cena.add(new THREE.HemisphereLight(0xffffff, 0x8a9aa6, 1.6));
const sol = new THREE.DirectionalLight(0xffffff, 2.2);
sol.position.set(4, 8, 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
cena.add(sol);
const chao = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShadowMaterial({ opacity: 0.18 }));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);

let atual = null; let animada = null; let multidaoAtual = []; const relogio = new THREE.Clock();
const valor = (id) => $(id).value;

function pessoa(extra = {}) {
  const estilo = valor('estilo');
  return criarPessoa({
    sexo: valor('sexo'), roupa: valor('roupa'), cabelo: valor('cabelo'), pele: Number(valor('pele')), visor: valor('visor'),
    semente: Number(valor('semente')), contorno: $('contorno').checked, pose: valor('pose'), ...(estilo ? { estilo } : {}), ...extra
  });
}

function objeto() {
  const o = { mat: criarMateriais(), tema: valor('tema'), semente: Number(valor('semente')), contorno: $('contorno').checked };
  const v = valor('objeto');
  if (v.startsWith('egg:')) return criarEasterEgg(v.slice(4), o);
  return { foguete: () => criarFoguete({ ...o, chama: true }), disco: () => criarDisco(o), nave: () => criarNave(o), ilha: () => criarIlha(o),
    computador: () => criarComputadorRetro(o), console: () => criarConsole(o), painel: () => criarPainel(o), rack: () => criarRack(o) }[v]();
}

function cenaPronta() {
  const mat = criarMateriais(); const contorno = $('contorno').checked; const s = Number(valor('semente'));
  const v = valor('cena');
  if (v === 'ilha') {
    const g = criarIlha({ mat, semente: s, palmeiras: 3, contorno });
    const ps = [
      criarPessoa({ sexo: 'f', roupa: 'banho', estilo: 'biquini', cor1: 0xffd43b, pele: 2, semente: s + 1, pose: 'aceno', contorno, mat }),
      criarPessoa({ sexo: 'm', roupa: 'banho', estilo: 'bermuda', pele: 5, cabelo: 'afro', semente: s + 2, pose: 'maosNaCintura', contorno, mat }),
      criarPessoa({ sexo: 'f', roupa: 'banho', pele: 4, cabelo: 'longo', semente: s + 3, pose: 'A', contorno, mat })
    ];
    ps.forEach((p, i) => { const a = 0.6 + i * 0.55; p.raiz.position.set(Math.sin(a) * 5.4, 0.2, Math.cos(a) * 5.4); p.raiz.rotation.y = a; g.add(p.raiz); });
    return g;
  }
  const tema = v === 'sala-futurista' ? 'futurista' : 'atompunk';
  const a = criarPessoa({ sexo: 'm', roupa: 'macacao', pele: 3, semente: s, pose: 'digitar', contorno, mat });
  a.raiz.position.set(0.8, 0, -1.05); a.raiz.rotation.y = Math.PI;
  const b = criarPessoa({ sexo: 'f', roupa: tema === 'futurista' ? 'astronauta' : 'casual', pele: 5, semente: s + 1, pose: 'aceno', contorno, mat });
  b.raiz.position.set(-1.2, 0, 0.9); b.raiz.rotation.y = 0.5;
  return criarAmbienteTech({ mat, tema, easterEgg: tema === 'futurista' ? 'robo' : 'pato', pessoas: [a.raiz, b.raiz], contorno });
}

function multidao() {
  const n = Number(valor('qtd')); const modo = valor('modoMontagem'); const g = new THREE.Group(); const mat = criarMateriais();
  const roupas = ['astronauta', 'banho', 'casual', 'macacao']; const lado = Math.ceil(Math.sqrt(n)); const ps = [];
  for (let i = 0; i < n; i++) {
    const p = criarPessoa({ sexo: i % 2 ? 'm' : 'f', roupa: roupas[i % 4], pele: i % 7, semente: Number(valor('semente')) + i, pose: 'andar',
      contorno: $('contorno').checked, mat, corNoVertice: modo === 'corNoVertice', fundido: modo === 'fundido' });
    p.raiz.position.set((i % lado - lado / 2) * 0.9, 0, (Math.floor(i / lado) - lado / 2) * 0.9);
    g.add(p.raiz); ps.push(p);
  }
  multidaoAtual = ps;
  return g;
}

function liberar(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); } });
}

function enquadrar(obj) {
  const caixa = new THREE.Box3().setFromObject(obj); const tam = caixa.getSize(new THREE.Vector3()); const centro = caixa.getCenter(new THREE.Vector3());
  // Encaixa a esfera envolvente nos dois campos de visão (cabe inteira, seja o modelo alto ou largo).
  const raio = tam.length() / 2; const vfov = THREE.MathUtils.degToRad(camera.fov); const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const d = Math.max(raio / Math.sin(vfov / 2), raio / Math.sin(hfov / 2));
  camera.position.copy(centro).add(new THREE.Vector3(0.55, 0.35, 1).normalize().multiplyScalar(d));
  camera.near = d / 100; camera.far = d * 20; camera.updateProjectionMatrix();
  controles.target.copy(centro); controles.update();
  sol.shadow.camera.left = sol.shadow.camera.bottom = -raio * 1.5; sol.shadow.camera.right = sol.shadow.camera.top = raio * 1.5; sol.shadow.camera.updateProjectionMatrix();
}

function gerar() {
  const modo = valor('modo');
  document.querySelectorAll('fieldset[data-modo]').forEach((f) => { f.hidden = f.dataset.modo !== modo; });
  if (atual) { cena.remove(atual); liberar(atual); }
  animada = null;
  const t0 = performance.now();
  let obj;
  if (modo === 'pessoa') { const p = pessoa(); obj = p.raiz; if (valor('pose') === 'andar') animada = [p]; }
  else if (modo === 'objeto') obj = aoChao(objeto());
  else if (modo === 'cena') obj = cenaPronta();
  else obj = multidao();
  const ms = performance.now() - t0;
  obj.traverse((o) => { if (o.isMesh && !o.userData.contorno) { o.castShadow = true; o.receiveShadow = true; } });
  if (modo === 'multidao') animada = multidaoAtual;
  cena.add(obj); atual = obj; enquadrar(obj);
  renderer.render(cena, camera);
  $('sCalls').textContent = renderer.info.render.calls.toLocaleString('en');
  $('sTri').textContent = renderer.info.render.triangles.toLocaleString('en');
  $('sMs').textContent = `${ms.toFixed(0)} ms`;
}

function redimensionar() {
  const w = palco.clientWidth, h = palco.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}

async function exportar() {
  const glb = await new GLTFExporter().parseAsync(atual, { binary: true });
  const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `polytoon-${valor('modo')}-${valor('semente')}.glb` });
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelectorAll('#painel select, #painel input').forEach((el) => el.addEventListener('change', gerar));
$('qtd').addEventListener('input', () => { $('qtdTxt').value = valor('qtd'); });
$('sortear').addEventListener('click', () => { $('semente').value = 1 + Math.floor(Math.random() * 9999); gerar(); });
$('exportar').addEventListener('click', () => { exportar().catch((e) => { console.error(e); alert(`GLB export failed: ${e.message}`); }); });
addEventListener('resize', redimensionar);

redimensionar();
gerar();
renderer.setAnimationLoop(() => {
  const t = relogio.getElapsedTime();
  if (animada) for (const p of animada) p.posar('andar', t);
  controles.update();
  renderer.render(cena, camera);
});
window.__polytoon = { pronto: true };
window.__polytoonCena = () => atual;
