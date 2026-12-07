// GLB exportado: o contorno precisa chegar aos outros motores sem código extra (unlit, um lado só, triângulos invertidos).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarPessoa, criarFoguete, aoChao } from '../src/index.js';
import { exportarGLB } from '../src/exportar.mjs';

function lerGLB(arq) {
  const b = fs.readFileSync(arq); assert.equal(b.toString('ascii', 0, 4), 'glTF');
  const n = b.readUInt32LE(12); const json = JSON.parse(b.subarray(20, 20 + n).toString()); const bin = b.subarray(20 + n + 8);
  const acc = (i) => { const a = json.accessors[i]; const v = json.bufferViews[a.bufferView]; const k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]; return new Float32Array(bin.buffer.slice(bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * k * 4)); };
  return { json, acc };
}
const volume = (P) => { let v = 0; for (let i = 0; i < P.length; i += 9) v += (P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6])) / 6; return v; };

for (const [nome, fab] of [['pessoa', () => criarPessoa({ sexo: 'f', roupa: 'astronauta', semente: 2 }).raiz], ['foguete', () => criarFoguete()]]) {
  test(`GLB ${nome}: contorno unlit, de um lado só e invertido; corpo com COLOR_0`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'polytoon-')); const arq = path.join(dir, nome + '.glb');
    try {
      const bytes = await exportarGLB(aoChao(fab()), arq); assert.ok(bytes > 1000);
      const { json, acc } = lerGLB(arq);
      assert.ok(json.extensionsUsed.includes('KHR_materials_unlit'));
      let cascos = 0, corpos = 0;
      for (const m of json.meshes) for (const p of m.primitives) {
        const mat = json.materials[p.material]; const P = acc(p.attributes.POSITION);
        if (mat.name.startsWith('Contorno')) {
          cascos++; assert.ok(mat.extensions?.KHR_materials_unlit, mat.name + ' sem unlit'); assert.notEqual(mat.doubleSided, true, mat.name + ' com dois lados');
          assert.ok(Array.isArray(mat.extras?.corContorno), 'cor do contorno nos extras'); assert.ok(volume(P) < 0, 'casco deveria ter volume negativo');
        } else if (!mat.alphaMode) { corpos++; assert.ok(p.attributes.COLOR_0 != null, mat.name + ' sem COLOR_0'); }
      }
      assert.ok(cascos > 0 && corpos > 0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}
