# Native graphics 0.6

18 December 2026. The user rejected the 0.5 figure as childish and requested graphics only. This pass replaces the entire native character. Server rules, inputs, cooldowns and browser art are unchanged. Godot and the Sculta temple remain.

![Previous figure on the left, replacement on the right](evidence/godot-character-comparison-0.6.png)

Both figures use the same Godot Mobile lighting and camera. Their original physical proportions are retained. The image is rendered from the actual models. The [15-second motion preview](evidence/godot-motion-0.6.mp4) is scripted local Explore on Mac, 1280×720 at 60 frames/second, without audio. It is not a network or phone benchmark.

## Repositories examined

| Source | Finding and use |
| --- | --- |
| [Ara 3D Gen](https://github.com/TuriaArt/3d-gen-TU) | Selected. Node/TypeScript generator exports full textured MakeHuman bodies, garments, skinning and animation without Blender. MIT generator; MakeHuman asset data is CC0. |
| [Humanizer](https://github.com/NitroxNova/humanizer) | MakeHuman workflow for Godot. AGPL-3.0 plugin, not integrated. Ara supplies the offline GLB without adding a runtime editor/plugin dependency. |
| [Godot TPS demo](https://github.com/godotengine/tps-demo) | High-quality Godot assets and lighting reference. MIT code and CC-BY-3.0 art. No assets or code copied. |
| [VitruvianGodot](https://github.com/ibrews/VitruvianGodot) | Photoreal head reference with Forward+ skin rendering. CC0 character, separately licensed code/animation. Its heavier rendering approach was not adopted for this Mobile renderer pass. No assets copied. |

## Reproducible source

- Ara revision: `3d78dcad462feeeb64db7fe667a7c34105a10a45`.
- MakeHuman repository revision: `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`.
- [Official CC0 system archive](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), SHA-256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`.
- Character parameters: `assets/animation/fighter.params.json`. Generator wrapper: `tools/build-realistic-character.mjs`.
- [Input hashes, parameters and output manifest](evidence/fighter-source.json). Output GLB SHA-256 `6169488fe4a264264b46684fc247ff18278c9308f3787f1edd4585988fb4202f`.
- Exact upstream notices: `godot/ARA-LICENSE.txt` and `godot/MAKEHUMAN-CC0.txt`. The character is derived from external licensed data, not wholly original project anatomy.

Prepare an external Ara checkout at the pinned revision, run `npm ci --ignore-scripts`, then its reviewed `npm run setup-assets`. The asset setup downloads official MakeHuman data and creates `public/assets`. Preserve the source archive and compare the hashes above; upstream URLs alone do not pin downloaded bytes.

From this repository, with the checkout at the path below:

```sh
ARA_ROOT=../../work/graphics-references/ara ../../work/graphics-references/ara/node_modules/.bin/tsx tools/build-realistic-character.mjs
"$GODOT_BIN" --headless --editor --path godot --import --quit
```

Commit the generated GLB and Godot's extracted `fighter_*` textures/import settings together. Godot import uses 60 Hz animation sampling. No new npm runtime dependencies or Blender steps are required.

## Result and budget

The character has 36,172 triangles, 69 bones, original UVs, photographic skin, fabric diffuse/normal maps and fully skinned clothing. Skin is limited to 2048 pixels; other textures to 1024, shared across the four actors. Bald scalp, fitted muted tunic, trousers, wraps and sandals replace the old primitive body and rigid costume. Facial bones exist but expressive facial animation is not implemented. Fingers articulate during casts. Cloth follows skinning, not physical cloth simulation.

Ten clips cover idle, guard, alternating palms, double-palm cast, run, jump, hit, dodge and defeat. The independent leg layer keeps gait phase through upper-body casts. Root motion remains visual; server position remains authoritative. Remote facing eases every rendered frame. A closer shoulder camera, lower ambient fill, 2x MSAA in Balanced and textured distant rocks complete the graphics changes.

## Verification and limits

Twenty Node tests and 81 Godot assertions pass. Actual texture dimensions, normalized weights, full-body skin, moving arms/fingers and rotation continuity are checked. A frozen-track negative control is rejected. Node animation sampling omits image/material loading; actual PBR rendering is checked in native Godot screenshots. Actual Metal Mobile screenshots cover every element and the comparison. The exported Mac app launches; Android code 5 / 0.6.0-preview exports and signature verification rejects a deliberately modified APK.

A short four-client M4 render recorded 16.658 ms median, 17.377 ms p95, 156 draw calls at 1280×720, scale 1, capped at 60 FPS. This measures one Mac viewport with automated WSS clients. It does not establish Poco performance. No Android device is connected; installation, sustained FPS, heat and touch comfort remain unverified. iOS remains unbuilt.

This is a substantial character replacement, not a claim of final photorealism or exact reel parity. Instagram was inaccessible during this pass, so fresh timing/choreography comparison was unavailable. The user's assessment of the new art is still required. Real Poco measurements should precede increasing texture, shadow or effect budgets.
