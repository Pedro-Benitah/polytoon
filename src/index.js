// polytoon — ponto de entrada: núcleo (construtores low-poly, facetas, contorno, montador), pessoas, objetos e paletas.
// A exportação GLB no Node fica em 'polytoon/node' (precisa de node:fs).
export * from './nucleo.js';
export * from './pessoa.js';
export { criarFoguete, criarDisco, criarNave, criarIlha, criarPalmeira, criarComputadorRetro, criarConsole, criarPainel, criarRack, criarMesa, criarEasterEgg, criarAmbienteTech, CATALOGO } from './objetos.js';
export * from './paletas.js';
