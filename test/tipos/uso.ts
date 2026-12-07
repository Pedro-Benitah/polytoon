// Verificação de tipos (tsc --noEmit, strict): a API pública usada como num projeto TypeScript.
import * as THREE from 'three';
import { criarPessoa, criarIlha, criarAmbienteTech, criarEasterEgg, criarMateriais, PALETAS, type OpcoesPessoa } from '../../src/index.js';
import { exportarGLB } from '../../src/exportar.mjs';

const mat = criarMateriais();
const opcoes: OpcoesPessoa = { sexo: 'f', roupa: 'astronauta', cabelo: 'coque', pele: 3, pose: 'aceno', mat, corNoVertice: true };
const p = criarPessoa(opcoes);
p.posar('andar', 0.5);
const braco: THREE.Group | undefined = p.ossos?.bracoE;
const cena = new THREE.Scene();
cena.add(p.raiz, criarIlha({ mat, palmeiras: 2 }), criarAmbienteTech({ mat, tema: 'futurista', pessoas: [p.raiz] }), criarEasterEgg('pato'));
const turquesa: number = PALETAS.atompunk.turquesa;
void exportarGLB(cena, 'cena.glb').then((bytes: number) => console.log(bytes, braco?.name, turquesa, p.info.alturaOlhos));
