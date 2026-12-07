// Paletas do kit (sRGB hex). Cada tema tem poucas cores de valor bem separado: o estilo depende de blocos de cor legíveis.
// Regra: 1 cor dominante (60%), 1 secundária (30%), 1 de destaque (10%, foco do olhar), mais neutros e um metal.
export const PALETAS = {
  // Atompunk: anos 50–60, era atômica — creme, turquesa, laranja-foguete, cromo, curvas e aletas.
  atompunk: { creme: 0xf2e6c9, turquesa: 0x3fb8af, turquesaEsc: 0x1f6f6a, laranja: 0xf27b35, vermelho: 0xd8452f, mostarda: 0xe0b33a, cromo: 0xd3d9df, grafite: 0x2e3440, menta: 0x9ed9b8, baquelite: 0x5a2e1e },
  // Futurista: branco limpo, cinza, grafite e luz (ciano / magenta / âmbar).
  futurista: { branco: 0xeef2f5, gelo: 0xc9d6df, cinza: 0x8e9aa6, grafite: 0x1f2933, preto: 0x11161c, ciano: 0x2ad4ff, magenta: 0xff3ea5, violeta: 0x7b5cff, ambar: 0xffb020, verde: 0x3ef08a },
  // Praia / ilha tropical.
  praia: { areia: 0xf1d7a1, areiaMolhada: 0xd8b67a, mar: 0x2bb3c0, marRaso: 0x6fd6d1, marFundo: 0x167a8f, folha: 0x58b04a, folhaEsc: 0x2e7d32, tronco: 0x8d6e4b, pedra: 0x8a8f98, coral: 0xff7f6e, espuma: 0xf4fbfb },
  // Espaço / astronautas.
  espaco: { branco: 0xf1f3f5, laranja: 0xf26b1d, azulNoite: 0x1b2a4a, azul: 0x2f6fd8, prata: 0xc0c7cf, ouro: 0xd9a441, vermelho: 0xd23c3c, grafite: 0x2b3038, vidro: 0xbfe6ff },
  // Neon / cyber.
  neon: { noite: 0x14121f, roxo: 0x3a2361, rosa: 0xff2e88, ciano: 0x18e0ff, amarelo: 0xffe14d, cinza: 0x4a4e5c },
  // Tons de pele (claro → escuro) e de cabelo.
  pele: [0xf7dcc8, 0xf0c7a6, 0xdca580, 0xc0855c, 0x936043, 0x6a412b, 0x4a2c1d],
  cabelo: { preto: 0x1e1a18, castanhoEsc: 0x3d2a1f, castanho: 0x6b4428, ruivo: 0xb5472a, loiro: 0xe2c27a, platinado: 0xece9f0, grisalho: 0xb9b9be, azul: 0x3b6fd8, rosa: 0xf07ab8, verde: 0x3bb37a }
};
// Variação determinística dentro de uma lista (multidões: mesma semente → mesma pessoa).
export const escolher = (lista, rng) => lista[Math.floor(rng() * lista.length) % lista.length];
