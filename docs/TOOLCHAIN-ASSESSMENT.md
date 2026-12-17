# Tools and engine assessment

Checked on 17 December 2026. This iteration inventories and verifies tools before further game implementation. It preserves the earlier prototype as a checkpoint.

## Finding

Sculta is available and suitable for procedural arena geometry, props, and solid effect meshes. Foundry already uses Sculta WASM with Three.js. The missing work is a high-quality character/animation pipeline, a measured rendering and VFX pipeline, and deployed multiplayer verification.

Recommend retaining Three.js for the next isolated visual experiment, with Sculta producing GLB assets during authoring/build. Compare its WebGPU path against Babylon.js before committing to a renderer migration. Both the runtime decision and production architecture remain proposals. Installing the tool lists from the reels does not establish graphics quality or make the components interoperable.

Proposed starting stack:

| Role | Candidate | Readiness |
| --- | --- | --- |
| Geometry authoring | Sculta 0.4.7 | Connected MCP; npm/WASM export and Three.js GLB import verified locally |
| Runtime rendering | Three.js; evaluate WebGPU and its WebGL2 fallback | Existing prototype renders in browser; advanced pipeline not built or benchmarked |
| Engine alternative | Babylon.js | Official specs document WebGPU/WebGL, scene graph, animation and GPU particles; not run here |
| Animation authoring | BoneDry release/source; runtime glTF clips | Releases and docs exist; npm package lookup returns 404; not installed or verified |
| Materials and lighting assets | Poly Haven; Material Maker for authored maps | Primary documentation checked; no production assets selected or downloaded |
| VFX | EffekseerForWeb or custom Three.js shaders/particles | New WebGPU/WebGL runtime and integration sample documented; not integrated |
| Physics | Rapier WASM, or retain a measured custom combat controller | npm package available; no Rapier integration performed |
| Mesh preparation | meshoptimizer; Hullyeah when colliders/LODs require it | Source/package availability checked; no production meshes conditioned |
| Multiplayer | Authoritative room server over WebSockets | Four browser tabs joined and combat health propagated in the earlier prototype; remote-device and adversarial checks pending |
| First hosting candidate | GCP Cloud Run, bounded single-instance preview | Authentication, enabled APIs, billing state and existing service listing verified; no deployment performed |
| Alternative hosting | Cloudflare Workers + per-room Durable Objects | Product supports WebSocket coordination; new cf CLI is not logged in here |
| QA | Node checks, browser automation, GPU frame capture/profiling | Node and browser tools available; game test suite and physical-device checks pending |

## What Foundry establishes

Inspected [SujalPradhan/foundry](https://github.com/SujalPradhan/foundry) at commit `f42660e571aa7f2fd34fc511ee80ac901505daa8`.

- [`package.json`](https://github.com/SujalPradhan/foundry/blob/f42660e571aa7f2fd34fc511ee80ac901505daa8/package.json) declares `sculta-3d` and `three`.
- [`web/sculta-worker.js`](https://github.com/SujalPradhan/foundry/blob/f42660e571aa7f2fd34fc511ee80ac901505daa8/web/sculta-worker.js) compiles WASM in a Web Worker and exports geometry in isolated sessions.
- [`web/viewport.js`](https://github.com/SujalPradhan/foundry/blob/f42660e571aa7f2fd34fc511ee80ac901505daa8/web/viewport.js) uses Three.js for the interactive viewport and explicitly converts the STL geometry from Z-up to Y-up.
- [`build.mjs`](https://github.com/SujalPradhan/foundry/blob/f42660e571aa7f2fd34fc511ee80ac901505daa8/build.mjs) vendors Sculta and Three.js; its deployment build pins Sculta 0.4.6.

This establishes a reusable modeling/viewer pattern. It does not establish game-grade animation, combat, physics, or network synchronization. Its model-generation loop is unnecessary during an ordinary player's match.

Prefer GLB over the Foundry STL transfer for game assets so named parts and material factors survive. GLB export already converts to Y-up. Do not apply the STL axis conversion a second time. Sculta's documentation says skeletons, weights, morph targets and animation are not preserved by its GLB import/export, so rigging must happen downstream. [Format and round-trip reference](https://github.com/wrong-nebula/sculta/blob/main/docs/reference/language-and-formats.md)

## Verified Sculta probe

The reproducible command is `npm run probe:sculta`. Source: [`tools/probe-sculta.mjs`](../tools/probe-sculta.mjs). Outputs: [`scene.sculta`](evidence/sculta-probe/scene.sculta), [`scene.glb`](evidence/sculta-probe/scene.glb), [`preview.png`](evidence/sculta-probe/preview.png), and [`result.json`](evidence/sculta-probe/result.json).

It creates a beveled base, a shaft, a capital, and a separate wall with a Boolean opening. Checks include four meshes, finite vertices, PBR material factors, expected Y-up dimensions, a failed axis-swapped expectation, invalid-operation rejection, unchanged GLB after the failure, and successful Three.js GLTFLoader import. Sculta reports watertight meshes with no non-manifold edges; that report was not independently re-proven by a topology library.

The installed WASM is **1,702,671 bytes**. The generated scene is **13,096 bytes**. These are local measurements of this package and this sample, not a whole-game download budget. Timings in the JSON describe one local invocation and are not a comparative benchmark.

![Sculta capability probe](evidence/sculta-probe/preview.png)

## Runtime engine choices

| Candidate | Fit for this game | Decision |
| --- | --- | --- |
| [Three.js](https://threejs.org/docs/pages/WebGPURenderer.html) | Matches Foundry and the existing prototype. WebGPURenderer can use WebGPU with WebGL2 fallback. Game systems and effects need explicit integration. | Preferred first visual experiment; do not treat existing WebGL shaders as automatically compatible with WebGPU. |
| [Babylon.js](https://www.babylonjs.com/specifications/) | Browser-first engine with integrated scene, animation, rendering and particle systems. Good comparison if Three.js integration becomes costly. | Shortlisted; migration requires a measured comparison and user agreement. |
| [PlayCanvas](https://github.com/playcanvas/engine) | Browser engine with WebGPU/WebGL2. Viable alternative when an integrated engine/editor workflow matters. | Shortlisted, not installed. |
| [Godot](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) | Full editor and native exports; web export has its own renderer and compatibility constraints. Terrain3D and Voxel Tools belong to this ecosystem. | Alternative architecture, not a drop-in addition to Three.js. |
| [Wicked Engine](https://github.com/turanszkij/WickedEngine) | Native graphics engine using modern native graphics APIs. | A different distribution strategy; no browser deployment established. |
| Unreal/Unity | Native high-fidelity alternatives need a separate editor, asset workflow and distribution assessment. | Not verified in this iteration and not selected. |

A graphic-intensive result depends on assets, art direction, lighting, effects, animation and profiling. An engine name, star count, tiny authoring binary or demo video does not prove the final result.

## Tools named in the supplied reels

Repository existence and metadata were checked against GitHub. Full raw inventory is in [`repository-inventory.json`](evidence/repository-inventory.json). Documentation review is distinguished from installed or exercised software.

| Tool | Intended use | Fit and status |
| --- | --- | --- |
| [Jolt Physics](https://github.com/jrouwe/JoltPhysics) | Rigid-body physics | Candidate alternative to Rapier. Native C++ library needs a verified browser binding; do not add two physics engines by default. |
| [Terrain3D](https://github.com/TokisanGames/Terrain3D) | Editable landscapes | Godot 4 addon. Not a browser Three.js terrain plugin. Defer for a small arena. |
| [Effekseer](https://github.com/effekseer/Effekseer) | Authored spell and impact effects | Relevant. Use the browser runtime and verify assets, transparency, depth and render-pass integration. |
| [EffekseerForWeb](https://github.com/effekseer/EffekseerForWeb) | WebGPU/WebGL playback | Current repository documents both backends and a Three.js WebGPU sample. Not installed. The bare npm name `effekseer` returned 404. |
| [Voxel Tools](https://github.com/Zylann/godot_voxel) | Editable/destructible voxel worlds | Godot module/extension. Arbitrary synchronized terrain destruction is not part of the current arena scope. |
| [Recast Navigation](https://github.com/recastnavigation/recastnavigation) | Navmeshes and pathfinding | Optional for future AI, not needed for four human players. Browser binding would need verification. |
| [Material Maker](https://github.com/RodZill4/material-maker) | Procedural material authoring | Relevant offline tool for stone, worn surfaces and effect textures. Editor is not a browser dependency. |
| [ozz-animation](https://github.com/guillaumeblanc/ozz-animation) | Skeletal animation sampling | Native library. Compare only if a browser binding and rig import workflow justify it. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Mesh simplification/compression | Relevant build/runtime loader optimization. Availability checked; budgets and actual assets pending. |
| [FastNoiseLite](https://github.com/Auburn/FastNoiseLite) | Procedural noise | Useful optional shader/terrain input, not a world generator by itself. |
| [Rapier](https://github.com/dimforge/rapier/tree/master/typescript) | Browser physics | npm `@dimforge/rapier3d-compat` 0.21.0 available. The older `rapier.js` repository is archived and points to this location. |
| [postprocessing](https://github.com/pmndrs/postprocessing) | Three.js post effects | Relevant for a WebGL renderer. A WebGPU pipeline needs its compatible node/pass path, not an assumed drop-in migration. |
| [Transformers.js](https://github.com/huggingface/transformers.js) | Browser machine learning | No required role in four-player combat. Do not ship model weights without a concrete game feature. |
| [Vite](https://github.com/vitejs/vite) | Front-end build/dev server | Installed and build previously passed. Not a rendering or game engine. |
| [Playwright](https://github.com/microsoft/playwright) | Browser automation | Relevant for four-session journeys and regression checks. Current UI checks used the connected browser automation surface. |
| [MapAnything](https://github.com/facebookresearch/map-anything) | Reconstruct geometry from images | Optional for photo-based environment capture. Does not replace arena design, mesh cleanup or game-ready collision. |
| [Hunyuan3D 2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) | Image-to-3D assets | Optional asset path. No GPU environment, model download, usage-license review or export quality was tested here. |
| [UniRig](https://github.com/VAST-AI-Research/UniRig) | Automatic rigging | Optional organic-character route. Skeleton prediction does not supply finished martial-arts clips. Not installed. |
| [Poly Haven](https://polyhaven.com/license) | PBR textures, models and HDRIs | Relevant. Asset license states CC0; preserve individual asset source records. No Blender plugin is required to use exported assets. |
| [Wan 2.2](https://github.com/Wan-Video/Wan2.2) | Video generation | Optional trailer/reference tool. Generated video does not give us playable geometry or a verified skeletal animation clip. |
| ConceptStudio/OSM import clip | Real-city scene import | Specific plugin/API and content redistribution rights were not independently verified. Not needed for the temple arena. |

## Sculta companion tools

- [BoneDry](https://github.com/wrong-nebula/bonedry): documentation covers rigs, procedural movement, combat clips and glTF export. Release `v0.2.0` includes native binaries and WASM. The npm name `bonedry-3d` returns 404 despite a package manifest in its repository. Next step is a pinned, checksum-verified release/source smoke test and a real character import. No animation quality is claimed yet.
- [Hullyeah](https://github.com/wrong-nebula/hullyeah): mesh cleanup, LOD and convex collider tooling. npm `hullyeah-3d` 0.4.0 exists. Not installed or benchmarked.
- [Jolteon](https://github.com/wrong-nebula/jolteon): headless renderer for asset previews and reference lighting. Not established as an interactive browser game runtime here. No binary installed.
- A guessed `wrong-nebula/flareup` repository returned 404. It is not a dependency of the proposed stack.

## Access and deployment readiness

| Service | Observed result | Limit |
| --- | --- | --- |
| GitHub | `gh` authenticated; user repositories readable; new game repo/tickets can be maintained under the user's explicit authorization. | Do not modify Foundry or the upstream engine as part of this game. |
| GCP | Active authentication, an active project, enabled Cloud Run/Cloud Build/Artifact Registry APIs, service listing and billing enabled. | Existing access does not prove a new deployment will pass IAM, quotas or build checks. No settings or existing services changed. |
| Cloudflare | `cf auth whoami` reports `authenticated: false`. | The new CLI does not reuse Wrangler login. No claim about dashboard login or other profiles. No temporary-account deployment made. |
| Sculta MCP | `inspect` returned an empty scene and its scene-graph spec. | Shared scene was left untouched. Modeling probe used its own npm session. |
| Local tools | Node 22.12, npm, git/gh and gcloud available. | The current `cf` package requires a newer Node patch; its read-only check was run using a temporary Node package. No global runtime change. |

Cloud Run supports WebSockets, but connections have request timeouts and reconnect handling matters. Session affinity does not make a multi-instance, in-memory room server correct. A first preview can deliberately use one instance; scaling needs shared room routing/state or a per-room service. [Cloud Run WebSocket guidance](https://cloud.google.com/run/docs/triggering/websockets)

Durable Objects provide a natural per-room coordination model. Active simulation ticks require compute; WebSocket hibernation does not make continuously running matches free. [Cloudflare WebSocket example](https://developers.cloudflare.com/durable-objects/examples/websocket-server/)

For this milestone, publish the assessment and tickets only. No production architecture migration or game deployment has been performed.

## Remaining evidence required

1. Comparable rendered slices with the same real arena/character and simultaneous four-player elemental effects.
2. Verified skinned character, combat clips, transitions, hit timing and root-motion handling.
3. GPU/browser frame measurements, download size, peak memory, shader compilation and quality fallback on identified hardware.
4. Remote four-device room join, movement, damage, reconnect, host departure and rematch, including bad input and room-full failures.
5. A deployed HTTPS build with working secure WebSockets, health checks, logs, explicit room routing and a tested rollback.
