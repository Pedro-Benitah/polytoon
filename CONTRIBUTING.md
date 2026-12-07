# Contributing

Issues and pull requests are welcome.

## Setup

```bash
npm ci
npm run check     # lint, strict typecheck and the node:test suites
npm run e2e       # demo in headless Chrome (set CHROME_PATH if Chrome is not in the default location)
```

Node 22 or newer is required.

## Adding a model

1. Write the factory in `src/objetos.js` (or an outfit or hairstyle in `src/pessoa.js`), using the builders
   from `src/nucleo.js` and the assembler. Take every random choice from the seeded RNG.
2. Declare it in the matching `.d.ts` file.
3. Add a row to `CASOS` in `test/contrato.js` with a height range and a triangle budget.
4. Run `npm run contract`. A floating part shows up there before it shows up in a render.
5. Look at it: `npm run samples -- out/ <name>` and open the GLB (or render it with
   [glb-qa-studio](https://github.com/Pedro-Benitah/glb-qa-studio)).

## Style

- ES modules, no build step, no runtime dependency other than `three`.
- `npm run lint` must pass. Keep public types in sync with the code: `npm run typecheck` compiles a
  usage file under `strict`.
- Identifiers and comments are in Portuguese, the project's original language. English is fine in new
  comments.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`).
