# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.1] - 2026-12-07

### Fixed
- `npx polytoon-engine` printed nothing when polytoon was installed as a dependency: the bin script had no
  shebang, so npm's command shim could not run it. Found by installing the package from GitHub after release.
- The engine selector built its own path from `URL.pathname`, which breaks on folders with spaces (`%20`).
- Demo: the camera now fits the bounding sphere in both fields of view, so tall models are not cropped.

## [0.1.0] - 2026-12-06

First public release.

### Added
- Core: low-poly mesh builders, faceting with seeded per-face tone, inverted-hull outlines scaled to part
  size, material cache, bone-aware assembler, `corNoVertice` and `fundido` draw-call modes.
- People: feminine and masculine bodies; astronaut, swimwear, casual and jumpsuit outfits; 8 hairstyles;
  7 skin tones; 10 poses including an animated walk.
- Props: atompunk rocket, flying saucer, futuristic ship, tropical island, retro computer, console, wall
  panel, server rack, desk, control-room scene and six easter eggs; atompunk, futuristic and neon themes.
- Node GLB export (`polytoon/node`).
- Engine selector CLI (`polytoon-engine`).
- Adapters: Blender (tested on 5.2.5), Godot 4 and Unity URP (untested).
- Tests: 32-model geometric contract, GLB structure, determinism, engine selector, strict TypeScript
  check, browser e2e of the demo.
- Live demo on GitHub Pages.

[0.1.1]: https://github.com/Pedro-Benitah/polytoon/releases/tag/v0.1.1
[0.1.0]: https://github.com/Pedro-Benitah/polytoon/releases/tag/v0.1.0
