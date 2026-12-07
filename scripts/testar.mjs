// Contrato do polytoon em tabela: alturas, chão, estilo (facetas + contorno), orçamento de triângulos e peças soltas.
//   node scripts/testar.mjs        → código de saída 1 se algum modelo falhar
import { CASOS, verificar } from '../test/contrato.js';

let falhas = 0;
for (const caso of CASOS) {
  const { nome, r, problemas, ms } = verificar(caso);
  if (problemas.length) falhas++;
  const linha = `${problemas.length ? 'FALHA ' : 'ok    '}${nome.padEnd(24)} alt ${r.tam.y.toFixed(2)}  tri ${String(r.tri).padStart(5)}  contorno ${String(r.cont).padStart(5)}  ${ms.toFixed(0)} ms`;
  console.log(problemas.length ? `${linha}\n        - ${problemas.join('\n        - ')}` : linha);
}
console.log(`\n${CASOS.length - falhas}/${CASOS.length} modelos dentro do contrato`);
process.exit(falhas ? 1 : 0);
