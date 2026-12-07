// Mesma semente → mesmo modelo (multidões reproduzíveis); semente diferente → variação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { criarPessoa, criarIlha, criarMateriais } from '../src/index.js';

const impressao = (obj) => { const h = createHash('sha256'); obj.updateMatrixWorld(true); obj.traverse((o) => { if (o.isMesh) { h.update(o.name); h.update(Buffer.from(o.geometry.attributes.position.array.buffer)); } }); return h.digest('hex'); };

test('pessoa: mesma semente gera geometria idêntica', () => {
  const a = impressao(criarPessoa({ semente: 42, mat: criarMateriais() }).raiz), b = impressao(criarPessoa({ semente: 42, mat: criarMateriais() }).raiz);
  assert.equal(a, b);
});
test('pessoa: sementes diferentes variam', () => {
  assert.notEqual(impressao(criarPessoa({ semente: 1 }).raiz), impressao(criarPessoa({ semente: 2 }).raiz));
});
test('ilha: mesma semente gera geometria idêntica', () => {
  assert.equal(impressao(criarIlha({ semente: 7 })), impressao(criarIlha({ semente: 7 })));
});
test('pose não altera a geometria, só a rotação dos ossos', () => {
  const p = criarPessoa({ semente: 5 }); const g0 = impressao(p.raiz); p.posar('aceno'); assert.ok(p.ossos.bracoD.rotation.z < -1); assert.equal(impressao(p.raiz), g0);
});
test('corNoVertice reduz chamadas de desenho sem mudar a contagem de triângulos', () => {
  const conta = (o) => { let n = 0, t = 0; o.traverse((x) => { if (x.isMesh) { n++; t += x.geometry.attributes.position.count / 3; } }); return { n, t }; };
  const a = conta(criarPessoa({ roupa: 'astronauta', semente: 3 }).raiz), b = conta(criarPessoa({ roupa: 'astronauta', semente: 3, corNoVertice: true }).raiz);
  assert.ok(b.n < a.n * 0.6, `${b.n} vs ${a.n}`); assert.equal(b.t, a.t);
});
