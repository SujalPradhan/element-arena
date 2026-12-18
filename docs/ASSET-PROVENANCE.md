# Preview asset provenance

Current native 0.6 replaces the historical character pipelines below with a complete Ara/MakeHuman fighter. See [pinned sources, licenses, exact hashes and reproducible build](GRAPHICS-RESEARCH-0.6.md). The browser retains its earlier character. Sculta remains the temple authoring tool.

The temple architecture, costume attachments, earth wall and ice lance are original parametric assets authored in `assets/sculta/`. `npm run assets` evaluates them with Sculta 0.4.7 in strict isolated sessions, creates UVs and exports Y-up GLBs. `public/models/manifest.json` records source files, part names, exact sizes and SHA-256 hashes. The game serves the exported models; Sculta WASM is not part of the browser bundle.

The bender body, skinning, cloth mesh and eight animation clips were exported from BoneDry v0.2.0 using `assets/animation/bender.bd`. The release archive was downloaded from the official repository and its SHA-256 matched the release's published SHA256SUMS:

- Source: https://github.com/wrong-nebula/bonedry/releases/tag/v0.2.0
- Archive: `bonedry-macos-arm64.tar.gz`
- SHA-256: `a64a8d33d5f58f57ccd9494118a68a4513de6dca96f087d3a5d81e0e9380d2fc`
- Rebuild: set `BONEDRY_BIN` to the checksum-verified executable, then run `npm run character`.

BoneDry's native tool resolves relative output paths beside the input script. The build wrapper supplies absolute output paths. Its ragdoll operator rejected the attempted defeat pipeline; the preview deliberately uses a hit-react clip plus a runtime fall pose for defeat. It is not represented as a physically simulated ragdoll.

The character has an actual exported skin with normalized weights and eight glTF clips: idle, run, cast, cast_left, hit, jump, dodge and defeat. Sculta-authored hood, ceramic mask, glowing eyes, shoulder armor, bracers, belt, tabard and greaves attach downstream to named bones. Guard is a runtime upper-body pose. Cloth playback uses the exported mesh; real-time XPBD garment simulation and articulated fingers are not implemented.

Stone albedo/normal/roughness, woven cloth and embroidered flags are original procedural textures in `src/assets.js` and `src/scene.js`. Poly Haven's API returned HTTP 403 during asset acquisition; no Poly Haven image, model or texture is included. Three.js RoomEnvironment supplies the small generated reflection environment.

Air, fire/smoke/embers and lightning use original shaders, ribbons and GPU point particles. Water uses Three.js Water with an original generated normal texture. Ice and earth effect meshes come from Sculta. Effekseer is not integrated in this preview.

Third-party tools/libraries retain their own licenses. Original game source and authored project assets are MIT licensed as stated in LICENSE. The tool binaries and third-party engine sources are not vendored into this repository.


## Native 0.3 additions

`assets/sculta/boulder.sculta` is original project geometry authored with Sculta 0.4.7. It exports to `public/models/boulder.glb` and is hash-checked when copied to `godot/assets`. Native sky, stone, water, cloth, wind and flame shaders are original project source. Six short sound effects in `godot/assets/audio` are generated reproducibly by `tools/build-sfx.py` using seeded noise/synthesis, not external recordings. These additions use the project MIT license.


## Native 0.4 additions

`assets/sculta/native-outfit.sculta` is original human face, hair, fingers and tunic/wraps/sash/boots geometry. It is exported strictly with UVs, recorded in the manifest and hash-checked on the Godot copy. The native body source is `assets/animation/native-bender.bd`, derived from the original project biped with higher radial resolution. `assets/animation/native-combat.json` contains original hand/stance trajectories. `tools/build-native-character.mjs` preserves BoneDry skinning and bakes four custom clips using a two-bone solve, quaternion continuity and smooth waypoint interpolation; the resulting native GLB has nine clips. The browser's original character is unchanged. The native runtime hides the rigid exported mantle.

A strict successful export alone was insufficient: an IK/actuate probe produced no forearm motion and was discarded. The shipped asset is sampled by independent Three.js and Godot animation tests; a frozen-track negative control must fail. There are no external character assets, copied reel models, scanned textures or Blender dependencies. Face/fingers are geometry attached to existing bones, not a facial/finger animation rig. Cloth is shaded geometry, not live garment simulation. The motion MP4 is an actual scripted Godot capture, not generated footage.


## Native 0.5 human anatomy

The head and hands now adapt the MakeHuman core base mesh, explicitly released as CC0. This is a licensed external anatomy source, replacing the native 0.4 primitive face/palms. It does not replace the Godot engine or the Sculta authoring workflow. No Blender or MakeHuman application code is used.

- Pinned source: https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj
- Original local file: `assets/sculta/makehuman-base.obj`.
- SHA-256: `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`.
- Asset license: `assets/sculta/MAKEHUMAN-CC0.txt`; [upstream asset-license explanation](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md). MakeHuman application code uses a separate license and is not included.

`tools/human-reference.mjs` retains the body surface, excludes helper geometry and derives the hand coordinate frame from the source joint markers. `native-anatomy.sculta` crops/caps the head and hand, mirrors the other hand, authors eyes/hair, smooths and applies materials. Strict Sculta evaluation checks manifold topology; UV and final smoothing failures stop the build. The manifest records the pinned reference as well as exported asset hashes. The original authoring mesh is not in the APK. Only the prepared head/hands are used.

Sculta clothing now has fitted sleeves, a smaller sash/tabard, smoother shading and subtle fabric detail. Hidden duplicate head/torso triangles are removed from the native BoneDry body to avoid intersections. Face/fingers are still attached geometry without individual facial/finger animation. Garment sway is a bounded visual response, not cloth simulation. Skin is procedural PBR shading, not scanned skin textures.

The native rig has ten clips. Alternating casts and an authored gait use analytic two-bone limb solves. Stable lateral arm frames replace a shortest-arc orientation that produced an abrupt wrist twist. Rotation-step tests reject a deliberately discontinuous sample; motion checks reject frozen joints. Source character meshes total below 45,000 triangles; runtime attachments duplicate some garment parts. This is a complexity guard, not a Poco benchmark.
