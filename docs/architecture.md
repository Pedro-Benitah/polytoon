# Architecture

polytoon is four ES modules plus type declarations. It has no runtime dependency other than `three`
(peer dependency, r170 or newer).

| Module | Responsibility |
|---|---|
| `src/nucleo.js` (core) | maths helpers and seeded RNG; mesh builders (`tubo` tube, `torno` lathe, `placa` plate, `faixaLaco` loop strip, `costurar` ring stitching, primitives); `decalPoligono` (projects a 2D polygon onto a mesh: eyes, emblems); `facetada` (faceting); `casco` (inverted hull); material cache; the assembler; `fundir` (merge); `aoChao` (drop to ground) |
| `src/pessoa.js` (people) | the parametric character: body proportions per sex, head, eyes, hair, outfits, bones and poses |
| `src/objetos.js` (props) | spaceships, island, tech props, easter eggs, the control-room scene, themes and palette aliases |
| `src/paletas.js` | palettes (atompunk, futuristic, neon, beach, space, skin, hair) |
| `src/exportar.mjs` | GLB export in Node (`FileReader` polyfill for `GLTFExporter`) |

## Data flow

1. **Builders** return a minimal mesh `{ P: Vector3[], T: [a, b, c][] }`. It is cheap to transform,
   join and clone, and it isn't a `BufferGeometry`.
2. **The assembler** (`criarMontador(mat, options)`) collects meshes into buckets keyed by
   *(bone, material, name)*. A character is a hierarchy of `Group` bones (`osso`), each with a world pivot.
3. On `montar()`, each bucket becomes:
   - a **faceted geometry**: unindexed triangles with flat normals and a per-face tone jitter
     (`rng() * amp`) written to the `color` attribute. Materials use `vertexColors: true`.
   - an **outline hull** per connected component. Vertices move along their averaged normal by `w` and
     the winding is reversed. `w` is clamped between `wMin` and `wMax`; by default `wMax` is 0.35 % of the
     model's largest dimension.
4. **Modes**:
   - default: one mesh per bucket, ready to animate bone by bone;
   - `corNoVertice`: material colour goes into the vertex colours and opaque parts share one material
     per (metalness, roughness) class. Emissive and transparent parts keep their own material.
   - `fundido`: `fundir()` merges everything per material and removes the bones.

## The outline and GLB

The hull material is `MeshBasicMaterial`, `side: FrontSide`. The faces are inverted, so the visible side
is the inside of the shell, behind the model. `GLTFExporter` writes `MeshBasicMaterial` as
`KHR_materials_unlit` and leaves out `doubleSided`. Any importer that honours back-face culling
reproduces the effect. `test/glb.test.mjs` checks three properties of the exported file: unlit, not
double-sided, and negative signed volume.

Cycles ignores culling, so the outline needs one shader trick there:
`Mix(max(Backfacing, 1 − IsCameraRay)): diffuse → transparent`. Camera rays then see the rim, and shadow
and bounce rays pass through the shell. Without it the shell casts a shadow on the body and the whole model
renders dark. The Blender adapter (`preparar_cycles()`) and
[glb-qa-studio](https://github.com/Pedro-Benitah/glb-qa-studio) both apply it.

## Determinism

`criarRng(seed)` is mulberry32, a small 32-bit PRNG. Every builder that varies anything takes it from the options,
so the same options always give byte-identical position buffers (`test/determinismo.test.mjs`). Poses
rotate bones and never touch geometry.

## Tests as a contract

`test/contrato.js` lists 32 models with an expected height range and a triangle budget. For each one it
checks:

- no NaN and no empty meshes;
- the lowest point at y ≈ 0;
- every opaque mesh faceted (unindexed triangles with vertex colours);
- every outlined part has a hull;
- **floating parts**: vertices are welded by position, triangles are grouped into connected components (union-find), and a breadth-first search over
  touching bounding boxes starts from the components on the ground. Anything not reached is reported.
  Interpenetration is allowed, because low-poly modelling relies on it; a gap is not.
