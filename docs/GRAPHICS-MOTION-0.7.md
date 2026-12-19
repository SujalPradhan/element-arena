# Graphics and motion 0.7

19 December 2026. Scope: graphics, character animation and elemental presentation only. No server rules, input behavior, cooldowns, networking protocol or browser gameplay changes. The earlier package-streaming proposal remains unapplied; the latest request did not approve that separate server change.

![Current native fire and lightning](evidence/godot-fire-0.7.png)

[Current motion preview](evidence/godot-motion-0.7.mp4). This is actual Godot Mobile rendering on Mac, captured with a fixed 60 Hz simulation into a 24-second silent video. It shows ready pose, alternating palm casts, guard, lateral movement, retreat, jump, fire/water/earth actions, dodge and scripted hit/defeat reactions. The front-view introduction cuts to the gameplay camera. It is not a physical-device or network performance recording.

## Changes

- Replaced punch-derived casts with authored chest-space palm trajectories. Each cast begins and ends at the same ready hands, including fingers. Extension keeps a bent elbow; an initial overextended version failed the quaternion continuity check and was discarded.
- Confirmation advances the current wind-up instead of seeking past hand poses. Wind-up slows toward a hold without rewinding. A bounded visual action timer prevents snapshots from cutting a cast off early; confirmed hits/death still interrupt it. Damage, cooldowns and server positions remain authoritative.
- Initial facing now matches the first snapshot, avoiding an unintended half-turn when changing element or respawning.
- Added backward and lateral clips to the existing independent leg layer. Movement relative to facing selects footwork; changes preserve normalized gait phase and cross-fade over 180 ms. Playback speed follows measured movement with a cap. This reduces sliding, but is not a foot-locking or full motion-capture system.
- Spell visuals interpolate every rendered frame and predict at most 50 ms from the last projectile sample. Stale snapshots cannot extrapolate indefinitely. Wall emergence and effect growth use continuous easing.
- Fixed particle billboards losing their scale and producing oversized bright blobs. Native before/after captures and a targeted pixel check reject the known bad candidate: 3,093 bright pixels before versus 132 after in the same under-foot region. This is a local visibility check, not a general realism metric. See evidence/godot-particle-scale.json and the [Godot scale flag](https://docs.godotengine.org/en/stable/classes/class_basematerial3d.html#class-basematerial3d-property-billboard-keep-scale).
- Softer tapered fire replaces additive bright silhouettes. Water projectiles have a lit, reflective fluid core. Thin pale air trails, restrained ground ripples and dimmer water caustics improve readability. Lightning segments are combined into one mesh per branch, reducing their draw submissions.
- Warmer side light, lower ambient fill and a softer fill light give the character more shape. Subdivided cloth banners flutter in a vertex shader instead of rotating as rigid boards. No extra real-time shadow lights or increased resolution/effect caps were added.

The Ara/MakeHuman geometry, photo skin and source licenses remain from 0.6. The generated fighter still has 36,172 triangles and 69 bones, now with 13 clips. Current asset hash/inputs are in evidence/fighter-source.json. Rebuild through tools/build-realistic-character.mjs using the pinned Ara checkout described in GRAPHICS-RESEARCH-0.6.md. No Blender, new runtime dependency, physical cloth or facial-expression system is introduced.

## Verification

Twenty Node tests and 91 native assertions pass. They sample actual arm/finger animation, normalized skin, quaternion steps and agreement of cast start/end hand poses with idle. Frozen-track negative controls remain in place. Native assertions check confirmation without a time seek, continuous release, lateral/backward footwork, gait phase, projectile interpolation and a stale-prediction bound, alongside the existing controls and four real Godot WSS clients.

Actual Metal Mobile captures cover all four elements, character close-up, home/menu, and a four-client public match viewport. The final scripted video is inspected separately from frame-time measurements. A short capped M4 four-client render recorded 16.661 ms median, 17.209 ms p95, 159 draw calls at 1280×720, scale 1. Solo phone-layout rendering recorded 16.659 ms median / 17.168 ms p95, 1600×720, scale 0.889, 119 draw calls. These are Mac frame-pacing samples, not proof of Poco FPS or GPU headroom.

Android code 6 / 0.7.0-preview exports and passes signature verification; a deliberately modified copy fails. The unsigned Apple Silicon Mac app exports and launches. See evidence/godot-build.json and evidence/godot-apk-integrity.json for exact hashes. No physical Poco installation, sustained FPS/heat test, touch-comfort assessment or iOS build has been performed. Final visual acceptance and exact reel fidelity remain open.

The source and ticket drafts stay local. RELEASE.md records the actual GCP preview state. Public installer delivery remains blocked pending the separate server-streaming approval; graphics media can be reviewed independently.
