// Contrato visual-geométrico: cada fábrica do polytoon gera um modelo dentro das regras do estilo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASOS, verificar } from './contrato.js';

for (const caso of CASOS) {
  test(`contrato: ${caso[0]}`, () => {
    const { problemas } = verificar(caso);
    assert.deepEqual(problemas, [], problemas.join('; '));
  });
}
