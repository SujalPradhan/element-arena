# Current state and handoff

Updated 17 December 2026. Current stage: Sculta-authored visual multiplayer preview implemented; GCP deployment/live verification in progress. See RELEASE.md for the latest public status.

## User direction

Build a game resembling the original elemental-combat reel. Friends should join easily in the browser and play together, with a target of four players. Use Sculta instead of Blender; inspect Foundry for existing work. The first iteration is a tools/engine assessment before further implementation. Graphics should be intensive and visually rich. The user explicitly authorized GitHub updates, tickets, pushes and deployments for continuity.

## What exists

The root now contains an upgraded Three.js + Node/WebSocket preview. The source has moved beyond the assessment checkpoint: Sculta modules, downstream BoneDry skin/clips, procedural materials, water and post effects are integrated. It has room creation/joining, up to four human players, element selection, authoritative movement/projectiles/health, a floating stone arena, simple procedural humanoids/effects, rounds and touch controls. It retains Three.js WebGL2 and the existing room architecture; no unapproved renderer replacement was made.

Files:

- `server.js`: HTTP/Vite/static serving, WebSocket rooms, reconnect tokens, phase/round management.
- `shared/game.js`: combat configuration, simulation, hit/guard/projectile/zone/wall behavior and public player serialization.
- `src/main.js`: joining/lobby/HUD, network client, input and camera targeting.
- `src/scene.js`: the existing primitive art, animated actors, scene and effect rendering.
- `src/style.css`, `index.html`: home/lobby/HUD and touch layouts.
- `tools/probe-sculta.mjs`: isolated authoring/export/import check, not a game asset pipeline.
- `docs/evidence/`: real probe outputs and repository metadata.

The original prototype health, cooldowns, ability names, free-for-all and first-to-three format were implementation choices. They are not verified values or rules from the original game.

## Checks actually performed

On 16 December, before the tools assessment:

- Opened and visually checked the rendered home and lobby in the connected desktop browser.
- Joined one room through the UI in four separate tabs, with air, water, earth and fire selections. Confirmed all four appeared in the host's lobby.
- Started the match from the host. Checked synchronized round HUDs in multiple tabs.
- Held the air primary attack and read the water player's own health drop to 30. Triggered the earth wall and fire lightning through ability buttons and observed their chi/cooldown changes. These establish some networked interactions, not full combat correctness.
- Production Vite build passed.
- Dependency audit initially found vulnerable Vite/ws versions. They were updated to Vite 6.4.6 and ws 8.23.3; the subsequent install audit reported zero vulnerabilities.

On 17 December:

- Inspected Foundry source and the additional tool-reference captions/representative frames.
- Verified Sculta MCP availability without mutating its empty shared scene.
- Installed Sculta 0.4.7 as a development authoring dependency and exercised the isolated strict-session GLB/PNG probe.
- Independently parsed the GLB container and positions, checked expected bounds, challenged bounds checking with an intentionally swapped axis, rejected a bad operation, verified rollback, and imported all four meshes via Three.js GLTFLoader.
- Verified GitHub and GCP read access. Cloudflare's new CLI reports not logged in.

## Limits and known concerns

- No exact match to the reel's gameplay or requested final graphics is claimed. The current visuals are placeholders for the high-fidelity slice.
- No remote four-person/device test, physical-phone test, browser compatibility matrix, GPU benchmark, stress test or deployed-game check has been performed.
- `npm test` now runs twelve meaningful asset, simulation and protocol checks. The separate Sculta probe checks its own stated properties.
- The renderer no longer uses the deprecated Clock or PCFSoftShadowMap. A particle shader reserved-name error was found in the browser and corrected; subsequent checks showed no new shader errors.
- HUD gradients and labels now have stronger contrast. Recheck all quality/mobile surfaces after further lighting changes.
- The two-player reconnect grace-period bug is fixed and tested. Invalid inherited action names are rejected instead of corrupting energy. Ultimates cannot charge themselves from their own damage. Result-modal timing and expired-room recovery were corrected; deployed journeys still need their recorded checks.
- The current simulation has simple collision approximations; visual walls, terrain, vertical aiming and high-speed effects need acceptance tests.
- The prototype is an in-memory single-server app. Naively increasing Cloud Run instance count will split rooms. No persistent room state, cross-instance routing or production scaling is implemented.
- Node's global installation is 22.12.0. The current Cloudflare CLI needs a newer patch and has a separate login. GCP is the verified deployment access route.
- Sculta GLB round trips do not preserve skeleton/animation data. Build assets before rigging; do not run finished animated characters back through its mesh importer.
- BoneDry npm availability is unresolved. GitHub release binaries exist; pin/check the release and validate character output rather than assuming an npm install works.

## Next action

The rendering and character proofs are integrated. Deploy and verify the public four-player journey, then use measured gaps in the graphics target to plan the next visual iteration. Keep the experiment isolated from multiplayer behavior. Present concrete screenshots and frame data before deciding on a renderer migration. Then build one complete visual/combat slice and run four-device internet play after deployment.

Start with [#2: rendering proof](https://github.com/SujalPradhan/element-arena/issues/2) and [#3: rigging proof](https://github.com/SujalPradhan/element-arena/issues/3). [All tickets](TICKETS.md) have acceptance criteria.

The final assessment checkpoint also passed the production build, Node syntax checks for server/simulation/client/scene, and dependency audit with zero reported vulnerabilities. The build reports a bundle-size warning; this is not a tested loading or GPU budget.

Track work in the repository's GitHub issues. Keep the assessment separate from completed implementation and update this file when verification or deployment status changes.
