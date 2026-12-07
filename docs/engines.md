# Using polytoon in other engines

The models are generated in three.js and travel as GLB. A GLB from polytoon contains:

- unindexed triangles with per-face normals (the facets);
- `COLOR_0` with the per-face tone (or the full colour in `corNoVertice` mode);
- simple PBR materials (`metalness`, `roughness`, emissive for screens and lights);
- the outline hulls as separate meshes with materials named `Contorno #hex` (`Contorno` = outline):
  `KHR_materials_unlit`, single-sided, colour also in `extras.corContorno`.

| Engine | Outline from the GLB | Vertex colour | Hull shadow | Facets |
|---|---|---|---|---|
| three.js | yes | `vertexColors: true` (set by the library) | off (set by the library) | yes |
| Blender EEVEE | yes, with back-face culling (the importer enables it for single-sided materials) | Color Attribute × base colour | turn off: `preparar_glb_do_kit()` | yes |
| Blender Cycles | **no**: Cycles ignores culling; use `preparar_cycles()` | yes | handled by the shader | yes |
| Godot 4 | yes (unlit + cull back) | `importar_kit.gd` enables `vertex_color_use_as_albedo` | `importar_kit.gd` turns it off | yes |
| Unity URP + glTFast | yes (glTFast unlit shader) | **URP Lit ignores it**: use `KitPoligonal/Corpo` | the editor menu turns it off | yes |
| Babylon.js | yes (`backFaceCulling` on the unlit material) | `useVertexColors` | exclude `Contorno*` meshes from the shadow generator | yes |
| Unreal | check that *Two Sided* is off | Vertex Color node | turn off *Cast Shadow* on hulls | yes |

## Blender (`adapters/blender/poligonal.py`): tested on 5.2.5

- `estilizar(objs, jitter=0.05, contorno=True, reduzir=None, largura=None)` restyles any mesh:
  1. optional Decimate (`reduzir` = ratio);
  2. flat shading;
  3. a per-face tone `Color` attribute, multiplied into the base colour;
  4. a `Contorno` Solidify modifier (negative thickness, rim only, `material_offset` to outline materials
     with back-face culling).
- `exportar_glb(path)` moves the hulls into separate objects for the export and undoes the move afterwards.
  If a hull stays in the same object as its part, the part renders dark in Cycles and casts shadows in
  real-time engines.
- `preparar_cycles()` applies the outline node trick described in [architecture](architecture.md).
- Command line:

  ```bash
  blender -b --factory-startup -P adapters/blender/poligonal.py -- --demo out.glb
  blender -b --factory-startup -P adapters/blender/poligonal.py -- --converter in.fbx --saida out.glb --reduzir 0.5
  blender -b --factory-startup -P adapters/blender/poligonal.py -- --preparar in.glb --blend out.blend
  ```

## Godot 4 (`adapters/godot`): untested

1. Copy the folder to `res://kit_poligonal/`.
2. Select the `.glb` → Import tab → Import Script → `importar_kit.gd` → Reimport.
3. For meshes made inside Godot: `poligonal.gdshader` (facets from derivatives, colour × vertex colour,
   stepped light) with `next_pass` = `contorno.gdshader` (grown-vertex hull, `cull_front`, unlit).
4. Mobile: Mobile renderer with `fundido` + `corNoVertice` GLBs.

## Unity URP (`adapters/unity`): untested

1. Package Manager: glTFast (`com.unity.cloud.gltfast`).
2. Copy the `.shader` files to `Assets/KitPoligonal/` and `KitPoligonal.cs` to `Assets/KitPoligonal/Editor/`.
3. Import the GLBs, select them, and run **Kit Poligonal → Ajustar seleção** (adjust selection). It switches
   bodies to `KitPoligonal/Corpo`, keeps their colours, and turns off hull shadows.
4. Built-in render pipeline: use the GLB alone. The outline works; the shaders are URP-only.
5. FBX workflows: convert in Blender first (`--converter`), then export FBX from Blender.

## Any other engine

1. Generate: `npm run samples -- out/` or your own script with `exportarGLB(object, file)`.
2. Import, then turn off shadows on meshes whose material name starts with `Contorno`.
3. If the engine draws both sides, the hull covers the part and everything turns dark: enable back-face
   culling on the `Contorno*` materials.
