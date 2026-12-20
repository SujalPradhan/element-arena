# Current state and handoff

Updated 19 December 2026. Current direction: Android-first Godot native game, iOS secondary. Target phone: Poco X5 Pro. User laptop: Apple M4 MacBook Air, 16 GB. Godot 4.8, GDScript and Mobile renderer were selected after the user explicitly approved an engine change and delegated the decision.

Read [GODOT.md](GODOT.md) for controls, build commands, evidence and limitations. The native project is `godot/project.godot`; the existing browser client and authoritative Node server remain in place. Both clients use the public Cloud Run room server. Do not duplicate multiplayer simulation in GDScript.

## Element model merge, 20 December 2026

The user requested a summary of the character work, merging everything and pushing the combined source. Commit cfe2dfc adds four distinct generated models and outfits. The integration rebakes each model with its own current movement style, retaining the reversed-controls fix and sensory effects. Read MERGED-ELEMENTS-0.8.md for captures, verification and limits. The source push is explicitly authorized for this request; GitHub issue comments remain drafts. Public installers still correspond to runtime 7a7e1e3 and do not yet include these distinct models. No new deployment was performed in this merge pass.

## Combined 0.8 integration

The user explicitly requested integrating Claude's animations, completing all four video-inspired movement styles, fixing reversed left/right controls, adding skill feel and deploying a playable combined build. Claude's a826fa3 branch is merged. Read COMBINED-0.8.md for the additional styles, input correction, limb trails, camera/audio/haptics, foot-placement corrections and download streaming. The earlier division-of-work and pending-download-approval notes below describe historical checkpoints, not current blockers. 0.8 is deployed to `element-arena-00008-472` from runtime `7a7e1e3dbd7054ae9517865b65377a58a52b70d6`. Complete public installer hashes, browser APK download/video playback, 91 native checks, 62 integration checks and the public full-match journey pass. RELEASE.md links the evidence. The final Mac app is open from /tmp/element-arena-mac08. Physical Poco performance remains unverified; iOS remains unbuilt. Publishing at this checkpoint was manual; the 20 December source-push exception is recorded above.

## Previous local effects work for 0.8

The main agent's effects/lighting pass is implemented and verified locally, ready for integration. Read VFX-WORK-0.8.md and its 16-second native clip. Trails follow actual projectile paths, retire cosmetically after the core disappears, reset on teleports and stay within the existing object limit. Sky sun direction now matches the directional light. Existing 91 native assertions and 11 focused geometry/lifecycle checks pass; actual Metal captures cover all four elements. The new four character styles and hand/foot release timing are not integrated. Claude's worktree is ../element-arena-character on character/motion-0.8; do not edit those character files independently. Public build remains 0.7, with no new installer export or deployment from this local pass.
## Character motion 0.8 (branch character/motion-0.8, local only)

Read [CHARACTER-MOTION-0.8.md](CHARACTER-MOTION-0.8.md). Runtime foot planting and leg IK (`godot/scripts/foot_planter.gd`), cross-faded full-body transitions, reworked casts, guard, flinch and hands. Foot slip drops from 0.83 to 0.02 m per metre travelled in the same scripted Mac render. Known: brief leg crossing on full-speed strafe reversals, arm-wrap look unchanged, no Poco measurement. Not merged, pushed or deployed. The four movement personalities are still open, pending which element each one belongs to.

Element fighters on the same branch: read [CHARACTER-ELEMENTS-0.8.md](CHARACTER-ELEMENTS-0.8.md). Each element loads its own generated fighter (`godot/assets/fighter-<element>.glb`) with its own body, hair and outfit, sharing the rig, clips and foot planter. Debug APK grows from 36.4 to 65.9 MB; dropping the now-unused base `fighter.glb` from export would save about 8 MB but needs approval to touch `export_presets.cfg`. No Poco memory or load-time check yet.

## Current 0.7 graphics and motion pass

New user input: the 19 December Photo Booth recording has been reviewed and broken down in [USER-MOTION-REFERENCE-2026-12-19.md](USER-MOTION-REFERENCE-2026-12-19.md). It requests four distinct movement personalities. Those video-based changes are not implemented yet. Claude owns character/animation work in a separate worktree; the main agent owns arena lighting and VFX. Preserve that division and do not infer element assignment from character order in the recording. Raw personal media and the automatic transcript stay outside the repository/deployment.

Read GRAPHICS-MOTION-0.7.md for visible changes, captures, rebuild details and verification. Character palm casts now start/end at the same ready pose, confirmations do not skip ahead, and wind-up never rewinds. Existing animation layers add phase-preserving lateral/backward footwork. Spell visuals interpolate at render rate with a 50 ms prediction cap. Softer fire, lit water, restrained ground effects, cloth banners and revised lighting complete the graphics pass. No server, input or protocol change. The package-streaming fix remains unapplied because approval was not given.

20 Node tests and 91 native assertions pass; actual Metal Mobile captures and a fixed-step 24-second movie show the results. Runtime `0d26ea05a566f0c00a13cc39d69261dec8781250` is deployed as `element-arena-00007-d5n`. Current MP4/PNG full-file hosted hashes pass. All 91 post-deployment native assertions and the independent complete public match pass against this runtime. Public APK/Mac GETs still fail; the preview page offers working graphics links and no broken install buttons. Android code 6 and unsigned Mac exports are prepared, with signatures/negative control and Mac launch checked. Physical Poco performance remains unverified. Source and ticket drafts remain local. See RELEASE.md for deployed state.

## Previous 0.6 graphics pass

The user rejected 0.5 as childish and requested graphics only. Complete Ara/MakeHuman body, garments, photo skin, fingers and ten clips replace the native primitive figure. Godot, Sculta temple, browser art, inputs and authoritative combat remain. Read [research/provenance and before/after](GRAPHICS-RESEARCH-0.6.md) before changing assets. The earlier BoneDry/anatomy workflow below is historical and is excluded from native export.

Current checks: 20 Node tests, 81 native assertions, actual per-element/close-up/comparison Metal renders, four actual Godot WSS clients, exported Mac launch, Android code 5 signature with corrupted negative control. Four-client M4 median 16.658 ms / p95 17.377 ms at a 60 FPS cap, 1280×720. No physical Poco test or iOS build. The 15-second 0.6 MP4 uses frame-post-draw capture, not force_draw, which caused recording-only particle artifacts.

Source and ticket drafts are local only. Runtime 60344ed is deployed as element-arena-00006-8fq. The public comparison/video/close-up work; APK and Mac GETs return 500 because their larger files cross Cloud Run's non-streamed response limit. HEAD alone misleadingly succeeds. User approval is pending for the minimal server.js streaming fix in DOWNLOAD-STREAMING-PROPOSAL.md, required by the user's scope rule. Do not modify server.js until that answer arrives. All 81 post-deployment native assertions and the independent complete public match pass. Next: finish download delivery after approval, then physical Poco sustained testing. User visual acceptance and reel parity remain open.

## Files

- `godot/scripts/main.gd`: native home, lobby, HUD, camera, desktop input, quality/menu and room flow.
- `godot/scripts/arena.gd`: merged Sculta assets, temple and Mobile renderer environment.
- `godot/scripts/bender.gd`: complete textured fighter, independent upper/leg clips and actor updates.
- `godot/scripts/practice.gd`: local visual-only exploration mode.
- `godot/scripts/touch_controls.gd`: independent finger ownership for movement, aim and held abilities.
- `godot/scripts/connection.gd`: WSS transport, room identity and bounded reconnect.
- `godot/scripts/effects.gd`: native elemental visuals from authoritative snapshots or solo practice.
- `godot/tests`: headless behavior/live protocol checks and native screenshot/frame harnesses.
- `public/native.html`, `public/downloads`: shareable download page and generated APK/Mac archives. Large binaries are ignored by Git and must be rebuilt/copied before redeployment.
- `shared/explore.js`, `src/main.js`: browser solo preview with `?explore=1`; original multiplayer remains available.

## Publishing

The latest global user instructions say not to post, push or comment on GitHub/Slack. Keep changes and ticket drafts local; the user publishes them. Earlier explicit GCP preview deployment authorization still applies. Source and draft tickets must clearly distinguish built, committed, pushed and deployed stages. See RELEASE.md for the live record.

## Previous verification

Native Godot import/start, nine clips/attachments, solo/multitouch/menu checks and four native WSS clients passed. Public damage/reconnect and a rendered four-player Mac viewport were exercised. Android APK exported and signatures verified against a deliberately corrupted negative control. Mac archive exported and its generated app launched. Node suite and web production build passed. Raw checks, screenshots and build hashes are in `docs/evidence`.

## Not verified or finished

No Android device is connected. The APK has not been installed on the Poco; touch comfort, install/start behavior, thermal performance and four physical devices remain open. SDK package parsing warnings are recorded in GODOT.md. No iOS build: full Xcode/signing is absent. Native art/VFX parity and the requested final graphic fidelity are not complete. Basic spatial effects audio is now implemented, with physical speaker/headphone balance untested. Native frame data comes from short, capped M4 runs, not from a phone.

Rooms are ephemeral on one Cloud Run instance. Deployment/restart loses rooms. Do not raise instance count without shared routing/state. Scaling or backend replacement is a separate structural choice. Do not modify Foundry or upstream engines. Keep Sculta sources and model provenance. The original tool assessment is historical; its initial access/implementation gaps have since been partly resolved.

## Next action

Give the user the Android download page. Install on the Poco and verify real controls/performance before raising the fidelity budget. Compare phone and laptop enjoyment directly. Record physical evidence, then polish art/animation/VFX and add iOS once Xcode/signing are available. Ticket drafts are in `GITHUB-DRAFTS.md`.


## Latest native update

Version 0.3 adds corrected character materials, richer stone/water/clouds, a Sculta fractured boulder, distinct spell trails/flames/lightning, drag-to-aim CAST/GUARD, hit/guard feedback, animation reactions and original spatial audio with mute. Read GODOT.md for evidence and remaining physical-device checks. `tools/build-sfx.py` regenerates audio. Native tests cover duplicate event/finger release boundaries and bounded visual/audio pools. Multiplayer protocol/server rules are unchanged.

Previous 0.3 checkpoint: `element-arena-00003-z9m`, source `dd6da3b362bdc01b49ec25762b9cd5bfc0767c13`.


## 0.4 handoff

The latest local work replaces the native masked figure with a Sculta human face/hands and shaped clothing. Custom hand trajectories/two-bone arm and leg solves bake idle/cast/guard motion into a separate native GLB. Build with `BONEDRY_BIN=... npm run character:native`; sync Sculta assets and run Godot import before render/export. Do not rely on strict export success to prove animation: the rejected IK probe had frozen forearms. Both JS and Godot now sample actual motion.

`combat_camera.gd` checks the complete camera segment against pillars/walls. `render_budget.gd` caps physical pixels and adapts only on mobile with slow recovery; 30/60 FPS and diagnostics are in the scrollable menu. Camera follows the rendered actor; local online action anticipation only affects animation, never damage or spell simulation. The MP4 is scripted solo footage. The source browser body remains unchanged. Read RELEASE.md for built/deployed state and GITHUB-DRAFTS.md for the unpublished ticket update.

0.4 is deployed on `element-arena-00004-kkw`, source `bbcffb794fc8497015d0d758555a17f4724ca57f`. Hosted APK/Mac/MP4 hashes, 68 post-deployment native checks and the full public match protocol passed. Source and ticket drafts remain local, not pushed or posted. The evidence-only commit after deployment does not change the runtime.


## 0.5 handoff

Native anatomy now adapts a pinned MakeHuman CC0 asset through Sculta. See ASSET-PROVENANCE.md; retain the vendor asset/license and do not attribute that anatomy as wholly original. `tools/human-reference.mjs` prepares coordinate frames; `native-anatomy.sculta` crops/caps/materials it. `npm run assets` builds it and `sync-godot-assets.mjs` copies it. `npm run character:native` bakes ten clips and removes hidden body surfaces. Import Godot before rendering/exporting.

`bender.gd` clones animation libraries per actor and divides upper/leg tracks between two players. Never mutate the cached imported library across actors or the second player loses its leg tracks. Lower-body phase continues through casts and stops for full-body reactions. Stable arm frames fix the old wrist twist. `main.gd` has a bounded near-ready ability buffer, cleared by input reset; the authoritative server is unchanged. Native tests cover these boundaries and the independent second actor. Keep current mobile rendering/effect limits until real Poco testing. Native screenshots/video and release state are in RELEASE.md. GitHub ticket updates remain local drafts.

0.5 is now deployed on `element-arena-00005-f67`, source `6bac831f0ff8a455fca598266e5a9556ddd4c7e4`. Hosted APK/Mac/MP4 hashes, all 79 native checks and a full public match passed after deployment. The Android APK is version code 4. Physical Poco installation, sustained FPS/heat and touch comfort remain unverified. Source and ticket drafts are committed locally and have not been pushed or posted.
