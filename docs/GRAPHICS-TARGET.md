# Graphics target

The user explicitly wants a graphic-intensive game that is easy to join in the browser. Visual fidelity is a core acceptance criterion. The earlier procedural prototype is a networking/control checkpoint, not the approved art direction or visual target.

## Required visible result

| Area | Acceptance evidence |
| --- | --- |
| Arena | Detailed stone architecture, readable wear and surface relief, coherent scale, distant environment, vegetation and atmospheric depth. No reliance on the current flat primitive arena as the final result. |
| Characters | Art-directed humanoids with real silhouettes, garments, articulated hands/feet and verified skinning. Idle, run, strafe, jump, dodge, guard, elemental cast, hit reaction and defeat transitions must be shown. |
| Lighting | PBR materials, plausible environment lighting, contact shadows, stable directional shadows, controlled highlights and color grading. Compare lit captures with the original combat reference. |
| Air | Curved wind trails, readable motion, distortion/particles, a convincing vortex/updraft and contact responses. |
| Water/ice | Flowing shapes, depth/refraction where supported, impact spray, ice surface detail and coherent emergence/melting or dissolution. |
| Earth | Textured stone projectiles, staged wall emergence, cracks, dust, debris and clear collision. |
| Fire/lightning | Layered flame/smoke/embers, impact lighting, branching lightning and controlled bloom. Bright effects must not obscure every opponent. |
| Combat readability | Silhouette, opponent health, aim and incoming attacks remain legible with all four players casting. VFX timing, animation and authoritative impact should agree. |
| Presentation | Third-person camera matching the reference's combat framing, restrained HUD, spatial sound where possible, clear hit feedback and no unexplained camera snapping. |

## Proposed performance targets to validate

These are goals, not measured capabilities or hardware guarantees. Choose and record target hardware before treating them as release gates.

- Desktop High: target 60 FPS at 1080p, with a separate 1440p measurement. Record median, p95/p99 frame time, warm-up, render scale and GPU/browser details during a representative four-player fight.
- Ultra: allow higher resolution/shadows/effects on capable GPUs. Measure the cost and prevent unlimited particle counts, VRAM or unstable frame times.
- Medium/Low: preserve game rules, attack timing, damage and clear silhouettes while reducing render scale, shadows, post effects, particles and texture resolution. No competitive differences between quality levels.
- Mobile: test actual phone hardware. Landscape/portrait layout simulation alone does not establish usable performance, thermal behavior or touch controls.
- Easy start: show load progress, cache immutable assets, compress GLBs/textures, load the selected arena/characters first and avoid shipping authoring models or giant AI weights in the initial client.

## Next experiment

Render the same Sculta-authored architectural sample plus one properly rigged character, a water surface and representative fire/air effects in Three.js and, only if useful, Babylon.js. Compare image quality, implementation complexity, actual frame time, loading and fallback behavior. Include a no-WebGPU path and intentionally missing/invalid asset to establish that the diagnostics catch failures.

The decision is between concrete rendered results. A feature list, a marketing reel or a syntactically valid shader is insufficient evidence. Any renderer replacement remains a structural decision to agree with the user before rebuilding the game around it.
