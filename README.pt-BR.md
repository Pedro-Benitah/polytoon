# polytoon

Modelos low-poly cartunescos gerados por código em [three.js](https://threejs.org). O kit gera pessoas,
naves espaciais, ilhas e objetos de tecnologia retrofuturista em tempo de execução. O contorno escuro
continua funcionando depois de exportar para GLB e abrir no Blender, no Godot ou no Unity.

[English](README.md) · **Português (Brasil)**

**[Abrir a demo](https://pedro-benitah.github.io/polytoon/)**: todos os modelos são gerados no navegador a
partir de uma semente, sem baixar nenhum arquivo 3D.

![Pessoas geradas pelo polytoon, renderizadas no Blender Cycles](docs/img/people.jpg)

## O que resolve

Projetos 3D pequenos (cenas web, painéis com sala 3D, protótipos, game jams) precisam de muitos
personagens e objetos com o mesmo estilo. Pacotes prontos trazem o estilo de outra pessoa e arquivos
pesados. Formas primitivas ficam com cara de rascunho.

No polytoon, uma pessoa é uma chamada de função com semente, roupa, cabelo, tom de pele e pose. O
resultado é um `THREE.Group` comum, que você anima, funde ou exporta.

## Como usar

```bash
npm install three github:Pedro-Benitah/polytoon
```

```js
import { criarPessoa, criarIlha, criarMateriais } from 'polytoon';

const mat = criarMateriais();
const astronauta = criarPessoa({ sexo: 'f', roupa: 'astronauta', cabelo: 'coque', pele: 2, semente: 7, mat });
astronauta.posar('aceno');
cena.add(criarIlha({ semente: 2, palmeiras: 3, mat }), astronauta.raiz);
```

GLB no Node: `import { exportarGLB } from 'polytoon/node'`.

Para outros motores, o comando `npx polytoon-engine --projeto <pasta>` examina o projeto e indica o
caminho. As integrações com o Godot e o Unity foram escritas mas **não testadas**; a do Blender foi testada
no 5.2.5.

## Qualidade

`npm run check` roda lint, verificação de tipos em modo estrito e 48 testes:

- contrato geométrico de 32 modelos, incluindo detecção de peças soltas;
- estrutura do GLB;
- determinismo por semente;
- seletor de motor.

`npm run e2e` testa a demo num Chrome real. O CI roda tudo no Node 22 e 24, com three r170 e r187.

A documentação completa (arquitetura, motores, lições aprendidas) está em inglês, em [`docs/`](docs).

## Licença

[MIT](LICENSE) © Pedro Benitah
