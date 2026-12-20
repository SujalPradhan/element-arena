# Element fighters 0.8

Original branch checkpoint at cfe2dfc. Its models are now integrated with the current style animations on main. See MERGED-ELEMENTS-0.8.md. Clip counts, file sizes and the open movement mapping below describe the original branch, not the merged source. The public installers still contain the earlier shared model.

Each element now has its own generated fighter instead of one shared body with a tinted tunic and sash. All four share the 69-bone rig, the 13 clips and the foot planter, so gameplay, interfaces and animation code are unchanged.

| Element | Body | Look |
| --- | --- | --- |
| Fire | Heavily muscled man | Red mohawk, goatee, arm tattoos, torn sleeveless red tunic, crossed leather straps, brass arm cuffs, ember sash with a faint glow, black tattered trousers, combat boots |
| Air | Tall, lean woman | Silver ponytail, ice eyes, blue face marks, feathered headband, pale blue long tunic and trousers, white arm wraps, sandals |
| Water | Lean man | Short hair, stubble, teal woven long tunic, navy trousers, aqua arm wraps and sash with a faint glow, sandals |
| Earth | Broad, heavy, older man | Buzz cut, full beard, armband tattoo, olive tunic, leather armour with fur trim, arm guards, belt, khaki fatigue trousers, combat boots |

## Changes

- `assets/animation/fighter-<element>.params.json`: the four designs as Ara parameters.
- `tools/build-realistic-character.mjs` builds every variant in one run (`--only=` builds a subset). Three per-model params: `thinCards` drops a share of beard hair cards to stay under budget, `textureLimit` caps texture size, `hairModulate` regrades the hair texture (air's silver ponytail; `hairTint` can only darken). The base `fighter.glb` output is byte-identical to before.
- `godot/scripts/bender.gd` loads `res://assets/fighter-<element>.glb` and falls back to `fighter.glb` when no element model exists. The legacy tunic and sash tints apply only to the fallback. Fire and water sashes get a small emissive tint. Each model loads when the first actor of that element is created. The fallback is loaded on demand instead of preloaded.
- Tests: `test/element-fighters.test.js` (rig, clips, budget, hash, frame-to-frame rotation and distinct looks per element), `godot/tests/render_element_lineup.gd`, and an `--element=` flag on `record_character.gd`, `record_actor.gd` and `render_character_poses.gd`.

## Budget

| | Triangles | Textures | GLB |
| --- | --- | --- | --- |
| Base fighter (unchanged) | 36,172 | 14, skin 2048 | 6.8 MB |
| Fire | 48,232 | 19, skin 1024, others 512 | 7.5 MB |
| Air | 42,328 | 19 | 8.1 MB |
| Water | 44,258 | 16 | 6.6 MB |
| Earth | 49,284 | 24 | 10.4 MB |

- Debug APK built locally from the final tree: 65,937,348 bytes, against 36,353,095 for 0.7.0-preview. That is +29.6 MB, about 10 MB over the +20 MB estimate. The unused base `fighter.glb` still ships (about 8.2 MB in the APK), because `export_presets.cfg` was out of scope. Excluding it would bring the total to about +21 MB.
- Textures are imported lossless like every other fighter texture, so they are uncompressed in GPU memory. Estimated about 30 MB per element model, about 120 MB with all four loaded, against about 92 MB for the old single model. Estimate only, not measured on a device.
- The first actor of each element loads its model on the main thread: 60 to 125 ms on the M4, likely several times longer on the Poco. Before, the single model was preloaded at startup. This shows up when a match starts or when an element is picked for the first time. Background loading would hide it but keeps all four models resident even in solo play, so it was left out.

## Evidence

Mac M4, Mobile renderer on Metal, scripted runs. Not physical Android.

- `docs/evidence/character-elements-0.8/before-after-lineup.jpg`: the same lineup rendered from commit a826fa3 (one body, tinted tunics) and from this tree.
- `lineup-idle.jpg`, `lineup-guard.jpg`, `lineup-cast.jpg` and `portraits.jpg`: the four fighters in the arena.
- `docs/evidence/character-elements-0.8/poses.jpg`: cast, left cast, guard, hit and run per element.
- `docs/evidence/character-elements-0.8/elements.mp4`: the same scripted 22.7 s movement, cast and hit sequence for each element, 2×2.
- Headless actor metrics per element, server speeds: foot slip 0.020 to 0.022 m per metre (base 0.018), 0 cm below ground, minimum hand-to-body clearance 5.7 to 8.4 cm, largest frame step 32.4 to 32.7 degrees (the moving-cast blend, as on the base fighter).
- `npm test` 25/25, `check.gd` 91/91 including four live clients against the preview server, both on the final tree.
- Exported macOS debug pack contains all four imported models through the same import entries as the base fighter. The exported binary would not run an external test script, so loading inside an export was not observed directly.

## Known problems

- Earth was shortened and made heavier at first, which made its right forearm jump 46 degrees in one frame of the cast release. Earth is now a little taller (height 0.62, weight 0.62), which brings it to 36 degrees (base fighter 34).
- Bead necklaces, cowrie shells, cornrows and the water beard cost 20,000 to 30,000 triangles each in Ara, so they were left out.
- The metrics are skeleton-based. Garment clipping was checked only by eye in stills and footage. Long tunics on air and water still have no secondary motion.
- Close-ups show lower texture resolution than the base fighter. In the gameplay footage the difference is not noticeable.
- Water's face reads very dark with little detail under the backlit arena lighting. All MakeHuman dark skin textures are similar, so this needs a lighting or skin shading change; lighting belongs to the arena work.
- Fire's sash is still a fairly flat orange band.
- Faces are generic Ara faces with modifier tweaks; there is no sculpted likeness work.

## Licenses

Generator: Ara 3D Gen, MIT, revision 3d78dcad462feeeb64db7fe667a7c34105a10a45. Inputs, recorded with hashes in `docs/evidence/fighter-<element>-source.json`, are MakeHuman system assets (base mesh, targets, skins, eyes, eyebrows, eyelashes, ponytail01 and short01 hair, shoes03), CC0 1.0. Garments, beard cards, mohawk spikes, tattoos, face marks and their textures are generated by Ara code. No third-party motion. New code and parameters are MIT, Copyright (c) 2026 Sujal Raj Pradhan.

## Rebuild

```
ARA_ROOT=<ara> <ara>/node_modules/.bin/tsx tools/build-realistic-character.mjs
"$GODOT_BIN" --headless --editor --path godot --import --quit
```

A new model's `.glb.import` needs `animation/fps=60` to match the base fighter.

## Verification still missing

Poco X5 Pro install, GPU memory, load times and frame time with four different models. Loading inside an exported build. The element to movement personality mapping is still open.
