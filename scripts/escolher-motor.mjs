// Seletor de kit/motor: olha o projeto (se houver) e o objetivo, e diz qual kit usar, por quê e os próximos comandos.
//   node escolher-motor.mjs [--projeto <pasta>] [--objetivo web|app|jogo|mobile|vr|render|video|modelar|converter]
//                           [--multidao <n>] [--json]
// Sem --projeto e sem --objetivo, analisa a pasta atual. Só lê arquivos; não instala nem altera nada.
import fs from 'node:fs';
import path from 'node:path';

const A = {}; const av = process.argv.slice(2);
for (let i = 0; i < av.length; i++) { const k = av[i].replace(/^--/, ''); if (av[i + 1] && !av[i + 1].startsWith('--')) A[k] = av[++i]; else A[k] = true; }
const KIT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

const IGNORAR = new Set(['node_modules', '.git', 'dist', 'build', 'Library', 'Temp', '.godot', 'data', 'worktrees', '.claude']);
function varrer(raiz, prof = 3, out = []) {
  let itens; try { itens = fs.readdirSync(raiz, { withFileTypes: true }); } catch { return out; }
  for (const d of itens) { const p = path.join(raiz, d.name); if (d.isDirectory()) { if (!IGNORAR.has(d.name) && prof > 0) varrer(p, prof - 1, out); } else out.push(p); }
  return out;
}
function detectar(pasta) {
  const sinais = []; const arqs = varrer(pasta);
  const tem = (re) => arqs.filter((f) => re.test(f.replace(/\\/g, '/')));
  for (const pj of tem(/(^|\/)package\.json$/)) {
    let j; try { j = JSON.parse(fs.readFileSync(pj, 'utf8')); } catch { continue; }
    const dep = { ...j.dependencies, ...j.devDependencies }; const rel = path.relative(pasta, pj) || 'package.json';
    if (dep['@react-three/fiber']) sinais.push({ motor: 'threejs', peso: 3, onde: rel, detalhe: `React Three Fiber ${dep['@react-three/fiber']} (three ${dep.three ?? '?'})` });
    else if (dep.three) sinais.push({ motor: 'threejs', peso: 3, onde: rel, detalhe: `three ${dep.three}` + (dep.react ? ' + React' : '') });
    if (dep['@babylonjs/core'] || dep.babylonjs) sinais.push({ motor: 'babylon', peso: 3, onde: rel, detalhe: 'Babylon.js' });
    if (dep.playcanvas) sinais.push({ motor: 'playcanvas', peso: 3, onde: rel, detalhe: 'PlayCanvas' });
    if (dep.typescript) sinais.push({ motor: '_ts', peso: 0, onde: rel, detalhe: 'TypeScript' });
  }
  for (const f of tem(/(^|\/)project\.godot$/)) { const t = fs.readFileSync(f, 'utf8'); const v = (t.match(/config\/features=PackedStringArray\("([\d.]+)/) || [])[1]; sinais.push({ motor: 'godot', peso: 4, onde: path.relative(pasta, f), detalhe: 'Godot ' + (v || '4.x') }); }
  for (const f of tem(/ProjectSettings\/ProjectVersion\.txt$/)) { const t = fs.readFileSync(f, 'utf8'); const raiz = path.dirname(path.dirname(f)); let urp = false, gltf = false; try { const m = fs.readFileSync(path.join(raiz, 'Packages', 'manifest.json'), 'utf8'); urp = m.includes('render-pipelines.universal'); gltf = m.includes('gltfast'); } catch { /* manifest ilegível: segue sem os sinais de URP/glTFast */ } sinais.push({ motor: 'unity', peso: 4, onde: path.relative(pasta, f), detalhe: (t.match(/m_EditorVersion: (\S+)/) || [])[1] + (urp ? ' URP' : ' (sem URP)') + (gltf ? ' + glTFast' : ' (sem glTFast)') , urp, gltf }); }
  for (const f of tem(/\.uproject$/)) sinais.push({ motor: 'unreal', peso: 4, onde: path.relative(pasta, f), detalhe: 'Unreal Engine' });
  const blends = tem(/\.blend$/); if (blends.length) sinais.push({ motor: 'blender', peso: 1, onde: path.relative(pasta, blends[0]), detalhe: `${blends.length} arquivo(s) .blend` });
  const glbs = tem(/\.(glb|gltf)$/); if (glbs.length) sinais.push({ motor: '_glb', peso: 0, onde: path.relative(pasta, glbs[0]), detalhe: `${glbs.length} GLB/glTF` });
  return sinais;
}

const KITS = {
  threejs: { nome: 'Kit three.js (gerador procedural)', pasta: 'src', passos: ['npm install github:Pedro-Benitah/polytoon (ou copie src/*.js e os .d.ts para o projeto)', "import { criarPessoa, criarIlha } from 'polytoon'", 'Compartilhe os materiais (criarMateriais()) entre todos os objetos da cena; multidão estática: { fundido: true }', 'Teste: npm test (no repositório do polytoon)'] },
  glb: { nome: 'Rota GLB (gere no kit three.js, importe no motor)', pasta: 'src + scripts/amostras.mjs', passos: ['Gere os GLB: npm run samples -- <saída> (ou um script seu com exportarGLB)', 'Importe os .glb: o contorno já vem pronto (material unlit, um lado só)'] },
  godot: { nome: 'Kit Godot 4 (GLB do kit + shaders)', pasta: 'adapters/godot', passos: ['Gere os GLB com o kit three.js (rota GLB)', 'Copie adapters/godot para res://kit_poligonal/', 'No .glb: Import → Import Script = res://kit_poligonal/importar_kit.gd → Reimport', 'Malhas nativas: material poligonal.gdshader + next_pass contorno.gdshader'] },
  unity: { nome: 'Kit Unity URP (GLB do kit + shaders)', pasta: 'adapters/unity', passos: ['Instale o glTFast (com.unity.cloud.gltfast) pelo Package Manager, se faltar', 'Copie os .shader para Assets/KitPoligonal/ e KitPoligonal.cs para Assets/KitPoligonal/Editor/', 'Arraste os GLB do kit para Assets; selecione e use o menu Kit Poligonal → Ajustar seleção'] },
  blender: { nome: 'Kit Blender (bpy)', pasta: 'adapters/blender', passos: ['Modelar à mão: rode poligonal.py no Text Editor e chame poligonal.estilizar(bpy.context.selected_objects)', 'Converter um modelo pronto: blender -b -P poligonal.py -- --converter entrada.glb --saida saida.glb [--reduzir 0.5]', 'Render: skill render-cycles-blender (render_glb.py já trata o contorno)'] },
  babylon: { nome: 'Rota GLB no Babylon.js', pasta: '—', passos: ['Gere os GLB com o kit three.js', 'SceneLoader.ImportMeshAsync: o contorno funciona (unlit + backFaceCulling); desligue sombra das malhas "Contorno*"'] },
  unreal: { nome: 'Rota GLB no Unreal (parcial)', pasta: '—', passos: ['Importe GLB pelo glTF Importer; o casco vem como malha com material unlit', 'Confira o culling (Two Sided desligado) e tire a sombra do casco; não há kit nativo testado'] }
};

function decidir(sinais, objetivo, multidao) {
  const motores = sinais.filter((s) => !s.motor.startsWith('_'));
  const ts = sinais.some((s) => s.motor === '_ts');
  const razoes = []; const alertas = []; let kit;
  const dom = motores.sort((a, b) => b.peso - a.peso)[0];
  if (dom && !['render', 'video', 'modelar', 'converter'].includes(objetivo)) {
    kit = { threejs: 'threejs', godot: 'godot', unity: 'unity', unreal: 'unreal', babylon: 'babylon', playcanvas: 'glb', blender: 'blender' }[dom.motor];
    razoes.push(`o projeto já usa ${dom.detalhe} (${dom.onde}); trocar de motor custa mais do que adaptar o kit`);
    if (dom.motor === 'threejs') razoes.push('gera tudo em tempo de execução, sem arquivos: variações infinitas por semente, roupas e poses na hora');
    if (dom.motor === 'unity' && !dom.urp) alertas.push('o projeto não usa URP: os shaders do kit são URP; no Built-in use só o GLB (contorno funciona) e os materiais padrão');
    if (dom.motor === 'unity' && !dom.gltf) alertas.push('falta o glTFast para importar GLB (ou converta para FBX no Blender)');
    if (ts && dom.motor === 'threejs') razoes.push('projeto TypeScript: o kit traz .d.ts (testados com tsc strict), sem precisar de allowJs');
  } else {
    const t = {
      web: ['threejs', 'navegador: o kit three.js gera os modelos no próprio cliente (poucos KB de código, nenhum arquivo 3D)'],
      app: ['threejs', 'app web/React: three.js (ou React Three Fiber com <primitive object={...} />)'],
      vr: ['threejs', 'WebXR roda em three.js; para headset nativo, rota GLB no Godot/Unity'],
      jogo: ['godot', 'jogo 3D com editor, física e exportação para desktop/mobile/web, gratuito e leve; use Unity se a equipe já trabalha nele'],
      mobile: ['godot', 'mobile: GLB fundido (1 malha por material) no Godot (renderer Mobile) ou Unity URP'],
      render: ['blender', 'imagem/vídeo de alta qualidade: gere no kit three.js (GLB) e renderize no Blender Cycles (skill render-cycles-blender)'],
      video: ['blender', 'animação pré-renderizada: Blender (Cycles/EEVEE) com os GLB do kit ou modelos estilizados no próprio Blender'],
      modelar: ['blender', 'modelar à mão no estilo: kit Blender (estilizar() aplica facetas, tom por face e contorno)'],
      converter: ['blender', 'converter modelos prontos (GLB/FBX/OBJ) para o estilo: kit Blender --converter (com --reduzir para low-poly)']
    }[objetivo || 'web'];
    kit = t[0]; razoes.push(t[1]);
    if (!objetivo) alertas.push('sem projeto detectado nem --objetivo: assumi "web"');
  }
  if (multidao > 30) razoes.push(`multidão de ${multidao}: use { fundido: true } (1 malha por material por pessoa) ou instancie poucas variações; contorno dobra os triângulos — desligue ({ contorno: false }) nas pessoas distantes (LOD)`);
  return { kit, razoes, alertas };
}

const pasta = path.resolve(A.projeto || '.');
const sinais = detectar(pasta);
const { kit, razoes, alertas } = decidir(sinais, A.objetivo, Number(A.multidao || 0));
const K = KITS[kit];
const res = { pasta, detectado: sinais.filter((s) => !s.motor.startsWith('_')).map((s) => `${s.detalhe} — ${s.onde}`), kit, nome: K.nome, onde: path.join(KIT, K.pasta === '—' ? '' : K.pasta), razoes, alertas, passos: K.passos };
if (A.json) console.log(JSON.stringify(res, null, 2));
else {
  console.log(`Projeto: ${pasta}`);
  console.log('Detectado: ' + (res.detectado.length ? '\n  - ' + res.detectado.join('\n  - ') : 'nada (sem package.json/three, project.godot, Unity, .blend)'));
  console.log(`\nRecomendado: ${K.nome}\n  pasta: ${res.onde}`);
  console.log('Por quê:\n  - ' + razoes.join('\n  - '));
  if (alertas.length) console.log('Atenção:\n  - ' + alertas.join('\n  - '));
  console.log('Passos:\n  ' + K.passos.map((p, i) => `${i + 1}. ${p}`).join('\n  '));
}
