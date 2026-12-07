---
name: polytoon
description: Generate low-poly toon 3D models with the polytoon library (three.js) - parametric people (astronauts, swimmers, casual, jumpsuit; feminine/masculine; poses), spaceships, tropical islands, retro-futuristic tech props, easter eggs - and export them to GLB for Blender, Godot or Unity. Use when the user wants stylised low-poly characters or props in a three.js / React Three Fiber project, asks for "low poly people", "a toon astronaut", "an island scene", or asks which engine route to use for these models.
---

# polytoon

## 1. Pick the route

Run `npx polytoon-engine --projeto <project folder>` (add `--objetivo web|app|jogo|mobile|render|converter`
when there is no project yet). Follow the steps it prints. In a three.js or React Three Fiber project the
answer is to use the library directly.

## 2. Generate

```js
import { criarPessoa, criarIlha, criarAmbienteTech, criarEasterEgg, criarMateriais } from 'polytoon';
const mat = criarMateriais();                         // share it across every call in a scene
const p = criarPessoa({ sexo: 'm', roupa: 'banho', estilo: 'bermuda', cabelo: 'afro', pele: 5, semente: 4, pose: 'aceno', mat });
scene.add(p.raiz);                                    // animate with p.posar('andar', seconds)
```

- Options and valid values are in `src/*.d.ts`. Read them instead of guessing: names are Portuguese
  (`roupa` outfit, `cabelo` hair, `pele` skin 0–6, `semente` seed, `contorno` outline).
- Crowds: `corNoVertice: true` (about half the draw calls) or `fundido: true` (one mesh per material, no
  bones). Distant LOD: `contorno: false`.
- Themes for props: `tema: 'atompunk' | 'futurista' | 'neon'`.

## 3. Check before delivering

- New or changed factory: add a row in `test/contrato.js` and run `npm run contract`. It catches floating
  parts that look fine in a render.
- Look at the result: render the GLB (`npm run samples -- out/`) and view it. Numbers don't show a wrong
  silhouette.
- Exported to another engine: hull materials are named `Contorno*`. Turn their shadows off and keep
  back-face culling on. In Blender Cycles use `adapters/blender/poligonal.py`'s `preparar_cycles()`.
