# Lessons learned

Each of these happened while building the kit. Most were caught by a test or by looking at a
render, not by reading the code.

1. **A hull in the same object darkens everything in Cycles.** A shadow ray leaving the body hits the
   inside of its own hull, which faces it, and treats the hull as opaque. The fixes: hulls go in separate
   objects, and the hull shader is transparent to every ray except camera rays.
2. **Solidify's `use_flip_normals` changed nothing** in Blender 5.2: the rim already comes out facing
   inwards. Measure orientation instead of assuming it. `scripts/orientacao-glb.cjs` prints the signed
   volume and normal·outward per primitive; a correct hull has negative volume and normal·outward ≈ −1.
3. **`GLTFExporter` in Node fails** with `FileReader is not defined`. `src/exportar.mjs` ships a small
   polyfill.
4. **A material whose name starts with the renderer's "glass" prefix became solid refractive glass**,
   and an open helmet visor rendered black. Name alpha-transparent materials differently.
5. **A palette without the requested key** gave three.js's "parameter 'color' has value of undefined"
   warning and a wrong colour. `tema()` now resolves aliases between themes; any new theme needs its
   alias map.
6. **A part almost touching another** (5 mm, the robot's head) passed visual review and failed the
   floating-part test. Seat parts 1–2 mm into each other.
7. **Big hair in front of the face**: the afro's volume belongs behind and above the head's centre.
8. **A screen inside its frame** doesn't show. An emissive part enclosed by a solid box is invisible, so
   screens bulge out of their bezel.
9. **A fixed outline width disappears on large objects**: 6 mm is invisible on a 12 m island. The
   assembler derives `wMax` from the model size when none is given.
10. **The demo's only console error was a missing `favicon.ico`**. The browser e2e test fails on any
    console error, so the page now carries an inline icon.
